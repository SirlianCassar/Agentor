// Settings › Troubleshotgun products and their mail templates.
import type { Dispatch, SetStateAction } from 'react'
import { AddIcon, DeleteIcon } from '../../components/AppIcons'
import { assetUrl } from '../../lib/constants'
import { normalizeTaskTemplateKind } from '../../lib/taskDraft'
import { getTemplateVersions, templateLanguageLabel } from '../../lib/templateLanguages'
import type { AppData, AppSettings, Language, MailTemplate, TroubleshootgunFolder } from '../../lib/types'
import { createId } from '../../lib/utils'
import { ColumnResizer } from './ColumnResizer'
import { useLanguageTab } from '../../hooks/useLanguageTab'
import { EditorForm, EditorHeader, LanguageTabs } from './EditorParts'

export interface TroubleshootgunSettingsProps {
  data: AppData
  selectedTroubleshootgunFolderId: string | null
  selectedTroubleshootgunTemplateId: string | null
  setSelectedTroubleshootgunFolderId: Dispatch<SetStateAction<string | null>>
  setSelectedTroubleshootgunTemplateId: Dispatch<SetStateAction<string | null>>
  setTroubleshootgunFolderNameDraft: Dispatch<SetStateAction<string>>
  troubleshootgunFolderNameDraft: string
  troubleshootgunFolders: TroubleshootgunFolder[]
  updateSettings: (patch: Partial<AppSettings>) => void
}

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`

export function TroubleshootgunSettings({
  data,
  selectedTroubleshootgunFolderId,
  selectedTroubleshootgunTemplateId,
  setSelectedTroubleshootgunFolderId,
  setSelectedTroubleshootgunTemplateId,
  setTroubleshootgunFolderNameDraft,
  troubleshootgunFolderNameDraft,
  troubleshootgunFolders,
  updateSettings,
}: TroubleshootgunSettingsProps) {
  const folder =
    troubleshootgunFolders.find((item) => item.id === selectedTroubleshootgunFolderId) ?? troubleshootgunFolders[0]
  const template =
    folder?.templates.find((item) => item.id === selectedTroubleshootgunTemplateId) ?? folder?.templates[0]
  const translations = template?.translations ?? []
  const otherLanguages = translations
    .map((item) => item.language)
    .filter((language) => language !== template?.language)
  const [activeLanguage, setActiveLanguage] = useLanguageTab(
    template?.id ?? '',
    template?.language ?? 'fr',
    otherLanguages,
  )
  const activeIsMain = activeLanguage === template?.language

  const patchFolder = (patch: Partial<TroubleshootgunFolder>) => {
    if (!folder) return
    updateSettings({
      troubleshootgunFolders: troubleshootgunFolders.map((item) =>
        item.id === folder.id ? { ...item, ...patch } : item,
      ),
    })
  }
  const patchTemplate = (patch: Partial<MailTemplate>) => {
    if (!folder || !template) return
    patchFolder({
      templates: folder.templates.map((item) => (item.id === template.id ? { ...item, ...patch } : item)),
    })
  }
  const createProduct = () => {
    const name = troubleshootgunFolderNameDraft.trim()
    if (!name) return
    const nextFolder: TroubleshootgunFolder = { id: createId('troubleshootgun-folder'), name, templates: [] }
    updateSettings({ troubleshootgunFolders: [...troubleshootgunFolders, nextFolder] })
    setSelectedTroubleshootgunFolderId(nextFolder.id)
    setSelectedTroubleshootgunTemplateId(null)
    setTroubleshootgunFolderNameDraft('')
  }
  const deleteProduct = (item: TroubleshootgunFolder) => {
    const count = item.templates.length
    if (count && !window.confirm(`Supprimer « ${item.name} » et ses ${plural(count, 'modèle')} ?`)) return
    const nextFolders = troubleshootgunFolders.filter((entry) => entry.id !== item.id)
    updateSettings({ troubleshootgunFolders: nextFolders })
    if (folder?.id === item.id) {
      setSelectedTroubleshootgunFolderId(nextFolders[0]?.id ?? null)
      setSelectedTroubleshootgunTemplateId(nextFolders[0]?.templates[0]?.id ?? null)
    }
  }
  const createTemplate = () => {
    if (!folder) return
    const nextTemplate: MailTemplate = {
      id: createId('troubleshootgun-template'),
      name: 'Nouveau modèle',
      description: '',
      content: '',
      language: 'fr',
      taskImportMode: 'none',
    }
    patchFolder({ templates: [...folder.templates, nextTemplate] })
    setSelectedTroubleshootgunTemplateId(nextTemplate.id)
  }
  const deleteTemplate = (item: MailTemplate) => {
    if (!folder) return
    if (item.content.trim() && !window.confirm(`Supprimer le modèle « ${item.name} » ?`)) return
    const nextTemplates = folder.templates.filter((entry) => entry.id !== item.id)
    patchFolder({ templates: nextTemplates })
    if (template?.id === item.id) setSelectedTroubleshootgunTemplateId(nextTemplates[0]?.id ?? null)
  }

  return (
    <div className="modal__grid troubleshootgun-settings">
      <div className="list-card">
        <div className="list-card__header">
          <div className="list-card__title">Produits</div>
        </div>
        <div className="list-card__body">
          <form
            className="tsg-add"
            onSubmit={(event) => {
              event.preventDefault()
              createProduct()
            }}
          >
            <input
              className="input"
              value={troubleshootgunFolderNameDraft}
              onChange={(event) => setTroubleshootgunFolderNameDraft(event.target.value)}
              placeholder="Nouveau produit"
              aria-label="Nom du nouveau produit"
            />
            <button
              className="icon-btn-sm"
              type="submit"
              title="Ajouter le produit"
              aria-label="Ajouter le produit"
              disabled={!troubleshootgunFolderNameDraft.trim()}
            >
              <AddIcon />
            </button>
          </form>
          {troubleshootgunFolders.length ? (
            troubleshootgunFolders.map((item) => (
              <div
                className={`list-item list-item--compact${folder?.id === item.id ? ' is-selected' : ''}`}
                key={item.id}
                onClick={() => {
                  setSelectedTroubleshootgunFolderId(item.id)
                  setSelectedTroubleshootgunTemplateId(item.templates[0]?.id ?? null)
                }}
              >
                <div className="list-item__content">
                  <div className="list-item__title">{item.name}</div>
                </div>
                <div className="list-item__actions">
                  <span className="list-item__languages">{item.templates.length}</span>
                  <button
                    className="icon-btn-sm danger"
                    type="button"
                    title="Supprimer le produit et ses modèles"
                    aria-label={`Supprimer ${item.name}`}
                    onClick={(event) => {
                      event.stopPropagation()
                      deleteProduct(item)
                    }}
                  >
                    <DeleteIcon />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">Aucun produit.</div>
          )}
        </div>
        <ColumnResizer column="rail" label="Largeur des produits" />
      </div>

      <div className="list-card">
        <div className="list-card__header">
          <div className="list-card__title">{folder ? folder.name : 'Modèles'}</div>
          <button
            className="icon-btn-sm"
            type="button"
            title="Nouveau modèle"
            aria-label="Nouveau modèle"
            onClick={createTemplate}
            disabled={!folder}
          >
            <AddIcon />
          </button>
        </div>
        <div className="list-card__body">
          {folder?.templates.length ? (
            folder.templates.map((item) => {
              const versions = getTemplateVersions(item)
              return (
                <div
                  className={`list-item list-item--compact${template?.id === item.id ? ' is-selected' : ''}`}
                  key={item.id}
                  onClick={() => setSelectedTroubleshootgunTemplateId(item.id)}
                >
                  <div className="list-item__content">
                    <div className="list-item__title">{item.name || 'Modèle sans nom'}</div>
                    <div className="list-item__meta">
                      {item.description?.trim() ||
                        item.content.split(/\r?\n/).find((line) => line.trim())?.trim() ||
                        'Texte manquant'}
                    </div>
                  </div>
                  <div className="list-item__actions">
                    <img
                      className="list-item__flag"
                      src={item.language === 'fr' ? assetUrl('/agentor/assets/fr.svg') : assetUrl('/agentor/assets/gb.svg')}
                      alt={item.language === 'fr' ? 'FR' : 'EN'}
                    />
                    {versions.length > 1 ? (
                      <span
                        className="list-item__languages"
                        title={versions.map((version) => templateLanguageLabel(version.language)).join(', ')}
                      >
                        +{versions.length - 1}
                      </span>
                    ) : null}
                    <button
                      className="icon-btn-sm danger"
                      type="button"
                      title="Supprimer le modèle"
                      aria-label={`Supprimer ${item.name}`}
                      onClick={(event) => {
                        event.stopPropagation()
                        deleteTemplate(item)
                      }}
                    >
                      <DeleteIcon />
                    </button>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="empty-state">{folder ? 'Aucun modèle.' : 'Choisis un produit.'}</div>
          )}
        </div>
        <ColumnResizer column="list" label="Largeur de la liste" />
      </div>

      <div className="list-card list-card--form">
        <EditorHeader tokens={Boolean(template)}>{null}</EditorHeader>
        <div className="list-card__body">
          {folder && template ? (
            <EditorForm
              className="form--mail"
              main={
                <>
                  <input
                    className="input input--title"
                    aria-label="Nom du modèle"
                    value={template.name}
                    onChange={(event) => patchTemplate({ name: event.target.value })}
                    placeholder="Nom du modèle"
                  />
                  <div className="form__meta">
                    <label className="form__field">
                      <span className="form__label">Description</span>
                      <input
                        className="input"
                        value={template.description ?? ''}
                        onChange={(event) => patchTemplate({ description: event.target.value })}
                        placeholder="Sous le nom, dans la liste"
                      />
                    </label>
                    <label className="form__field form__field--short">
                      <span className="form__label">Langue</span>
                      <select
                        className="select"
                        value={template.language}
                        onChange={(event) => patchTemplate({ language: event.target.value as Language })}
                      >
                        <option value="fr">Français</option>
                        <option value="en">Anglais</option>
                      </select>
                    </label>
                  </div>
                  <div className="mail-editor__text">
                    <LanguageTabs
                      main={template.language}
                      others={otherLanguages}
                      active={activeLanguage}
                      onSelect={setActiveLanguage}
                      onAdd={(language) => {
                        patchTemplate({ translations: [...translations, { language, content: '' }] })
                        setActiveLanguage(language)
                      }}
                      onRemove={(language) => {
                        const translation = translations.find((item) => item.language === language)
                        if (
                          translation?.content.trim() &&
                          !window.confirm(`Retirer la version ${templateLanguageLabel(language).toLowerCase()} ?`)
                        )
                          return
                        patchTemplate({ translations: translations.filter((item) => item.language !== language) })
                      }}
                    />
                    <div className="form__field mail-editor__body">
                      <textarea
                        className="textarea textarea--main"
                        data-token-field
                        aria-label={`Texte du mail, ${templateLanguageLabel(activeLanguage).toLowerCase()}`}
                        placeholder={activeIsMain ? 'Texte du mail' : `Texte en ${templateLanguageLabel(activeLanguage).toLowerCase()}`}
                        value={
                          activeIsMain
                            ? template.content
                            : translations.find((item) => item.language === activeLanguage)?.content ?? ''
                        }
                        onChange={(event) => {
                          const content = event.target.value
                          if (activeIsMain) patchTemplate({ content })
                          else
                            patchTemplate({
                              translations: translations.map((item) =>
                                item.language === activeLanguage ? { ...item, content } : item,
                              ),
                            })
                        }}
                      />
                    </div>
                  </div>
                </>
              }
              side={
                <>
                  <section className="form__section">
                    <h3>Tâche associée</h3>
                    <select
                      className="select"
                      aria-label="Tâche chargée avec le mail"
                      value={template.taskTemplateId ?? ''}
                      onChange={(event) =>
                        patchTemplate({
                          taskTemplateId: event.target.value,
                          taskCustom: false,
                          taskImportMode: event.target.value ? 'template' : 'none',
                        })
                      }
                    >
                      <option value="">Aucune</option>
                      {data.taskTemplates.map((task) => (
                        <option key={task.id} value={task.id}>
                          [{normalizeTaskTemplateKind(task) === 's-task' ? 'S-Task' : 'F-Task'}] {task.name}
                        </option>
                      ))}
                    </select>
                  </section>
                  <section className="form__section">
                    <h3>Produit</h3>
                    <input
                      className="input"
                      aria-label="Nom du produit"
                      title="Renomme le produit pour tous ses modèles"
                      value={folder.name}
                      onChange={(event) => patchFolder({ name: event.target.value })}
                      placeholder="Nom du produit"
                    />
                  </section>
                </>
              }
            />
          ) : (
            <div className="empty-state">{folder ? 'Choisis un modèle, ou crée-en un.' : 'Ajoute un produit.'}</div>
          )}
        </div>
      </div>
    </div>
  )
}
