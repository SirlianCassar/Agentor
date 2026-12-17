// Settings › Mail templates, their translations and linked task.
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { DeleteIcon, MoveIcon } from '../../components/AppIcons'
import { LibraryCategoryRail, LibrarySearch } from '../../components/SettingsLibrary'
import { SortableList } from '../../components/SortableList'
import { assetUrl } from '../../lib/constants'
import { countByCategory, type LibraryFilter, mergeSubsetOrder } from '../../lib/library'
import type { SettingsTab } from '../../lib/settingsNavigation'
import { getMailTemplateIssues, type SettingsValidationScope } from '../../lib/settingsValidation'
import { getTaskSectionLabel, normalizeTaskTemplateKind, TASK_SECTION_IDS } from '../../lib/taskDraft'
import { getTemplateVersions, TEMPLATE_LANGUAGES, templateLanguageLabel } from '../../lib/templateLanguages'
import type { AppData, Language, MailTemplate, MailTemplateCategory, TaskSectionId } from '../../lib/types'
import { ColumnResizer } from './ColumnResizer'
import { EditorForm, EditorHeader, FavoriteToggle } from './EditorParts'
import { TokenField, type TagFieldHandlers } from './TokenFields'

export interface MailTemplatesSettingsProps {
  beginNewTemplateDraft: (focusField?: boolean) => void
  clearSettingsValidationTouched: (scope: SettingsValidationScope) => void
  data: AppData
  deleteTemplate: (template: MailTemplate) => boolean
  handleTemplateSave: () => void
  isTemplateSelectionEmpty: boolean
  libraryTemplates: MailTemplate[]
  mailTemplateCategories: MailTemplateCategory[]
  openSettingsTab: (tab: SettingsTab) => void
  renderIssueBadge: (issues: string[]) => JSX.Element | null
  renderValidationIssues: (scope: SettingsValidationScope, issues: string[]) => JSX.Element | null
  selectedTemplateId: string | null
  setData: Dispatch<SetStateAction<AppData>>
  setLibraryFilter: (tab: string, patch: Partial<LibraryFilter>) => void
  setSelectedTemplateId: Dispatch<SetStateAction<string | null>>
  setTemplateDraft: Dispatch<SetStateAction<MailTemplate>>
  taskSectionNames: string[]
  tagFields: TagFieldHandlers
  taskTemplateIdSet: Set<string>
  templateDraft: MailTemplate
  templateDraftIssues: string[]
  templateFilter: LibraryFilter
  templateNameRef: RefObject<HTMLInputElement>
  templateTaskMode: 'template' | 'none' | 'custom' | 'sections'
}

export function MailTemplatesSettings({
  beginNewTemplateDraft,
  clearSettingsValidationTouched,
  data,
  deleteTemplate,
  handleTemplateSave,
  isTemplateSelectionEmpty,
  libraryTemplates,
  mailTemplateCategories,
  openSettingsTab,
  renderIssueBadge,
  renderValidationIssues,
  selectedTemplateId,
  setData,
  setLibraryFilter,
  setSelectedTemplateId,
  setTemplateDraft,
  taskSectionNames,
  tagFields,
  taskTemplateIdSet,
  templateDraft,
  templateDraftIssues,
  templateFilter,
  templateNameRef,
  templateTaskMode,
}: MailTemplatesSettingsProps) {
  const translations = templateDraft.translations ?? []
  const usedLanguages = new Set([templateDraft.language, ...translations.map((item) => item.language)])
  const nextLanguage = TEMPLATE_LANGUAGES.find((option) => !usedLanguages.has(option.code))
  const changeTranslation = (index: number, patch: { language?: string; content?: string }) =>
    setTemplateDraft((prev) => ({
      ...prev,
      translations: (prev.translations ?? []).map((item, at) => (at === index ? { ...item, ...patch } : item)),
    }))

  return (
    <div className="modal__grid modal__grid--library">
      {(() => {
        const counts = countByCategory(data.templates, (template) => template.categoryId)
        return (
          <LibraryCategoryRail
            title="Catégories"
            total={data.templates.length}
            favorites={data.templates.filter((template) => template.favorite).length}
            entries={mailTemplateCategories.map((category) => ({
              id: category.id,
              label: category.name,
              count: counts.get(category.id) ?? 0,
            }))}
            active={templateFilter.category}
            onSelect={(category) => setLibraryFilter('templates', { category })}
            onManage={() => openSettingsTab('templateCategories')}
          />
        )
      })()}
      <div className="list-card library-list">
        <LibrarySearch
          value={templateFilter.query}
          onChange={(query) => setLibraryFilter('templates', { query })}
          shown={libraryTemplates.length}
          total={data.templates.length}
          placeholder="Chercher un mail (nom, texte)"
        />
        <div className="list-card__body">
          <SortableList
            items={libraryTemplates}
            getId={(item) => item.id}
            onReorder={(next) =>
              setData((prev) => ({ ...prev, templates: mergeSubsetOrder(prev.templates, next) }))
            }
            renderItem={(template, handleProps) => {
              const issues = getMailTemplateIssues(template, taskTemplateIdSet)
              return (
                <div
                  className={`list-item list-item--compact${
                    selectedTemplateId === template.id ? ' is-selected' : ''
                  }${issues.length ? ' is-incomplete' : ''}`}
                  onClick={() => {
                    clearSettingsValidationTouched('template')
                    setTemplateDraft(template)
                    setSelectedTemplateId(template.id)
                  }}
                >
                  <button title="Déplacer"
                    className="drag-handle"
                    type="button"
                    {...handleProps.attributes}
                    {...handleProps.listeners}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <MoveIcon />
                  </button>
                  <div className="list-item__content">
                    <div className="list-item__title">
                      {template.name || 'Template sans titre'}
                    </div>
                    <div className="list-item__meta">
                      {template.content.split('\n')[0] || 'Contenu manquant'}
                    </div>
                    {renderIssueBadge(issues)}
                  </div>
                  <div className="list-item__actions">
                    <img
                      className="list-item__flag"
                      src={
                        template.language === 'fr'
                          ? assetUrl('/agentor/assets/fr.svg')
                          : assetUrl('/agentor/assets/gb.svg')
                      }
                      alt={template.language === 'fr' ? 'FR' : 'EN'}
                    />
                    {getTemplateVersions(template).length > 1 ? (
                      <span
                        className="list-item__languages"
                        title={getTemplateVersions(template)
                          .map((version) => templateLanguageLabel(version.language))
                          .join(', ')}
                      >
                        +{getTemplateVersions(template).length - 1}
                      </span>
                    ) : null}
                    <button
                      className="icon-btn-sm danger"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        const deleted = deleteTemplate(template)
                        if (!deleted) return
                        if (selectedTemplateId === template.id) {
                          beginNewTemplateDraft()
                        }
                      }}
                      title="Supprimer"
                    >
                  <DeleteIcon />
                    </button>
                  </div>
                </div>
              )
            }}
          />
        </div>
        <ColumnResizer column="list" label="Largeur de la liste" />
      </div>
      <div className="list-card list-card--form">
        <EditorHeader tokens={!isTemplateSelectionEmpty}>
          <button type="button" className="btn btn--small" onClick={() => beginNewTemplateDraft()}>Nouveau</button>
          <button type="button" className="btn btn--primary btn--small" onClick={handleTemplateSave}>Sauver</button>
        </EditorHeader>
        <div className="list-card__body">
          {isTemplateSelectionEmpty ? (
            <div className="empty-state">Choisis un mail, ou crée-en un.</div>
          ) : (
            <EditorForm
              main={
                <>
                  {renderValidationIssues('template', templateDraftIssues)}
                  <TokenField
                    tagFields={tagFields}
                    fieldId="template-name"
                    label="Nom"
                    className="input--title"
                    placeholder="Nom du mail"
                    value={templateDraft.name}
                    inputRef={templateNameRef}
                    onChange={(name) => setTemplateDraft((prev) => ({ ...prev, name }))}
                  />
                  <div className="form__meta">
                    <label className="form__field">
                      <span className="form__label">Catégorie</span>
                      <select
                        className="select"
                        value={templateDraft.categoryId ?? mailTemplateCategories[0]?.id ?? ''}
                        onChange={(event) => setTemplateDraft((prev) => ({ ...prev, categoryId: event.target.value }))}
                      >
                        {!mailTemplateCategories.length ? <option value="">Aucune catégorie</option> : null}
                        {mailTemplateCategories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="form__field form__field--short">
                      <span className="form__label">Langue</span>
                      <select
                        className="select"
                        value={templateDraft.language}
                        onChange={(event) => setTemplateDraft((prev) => ({ ...prev, language: event.target.value as Language }))}
                      >
                        <option value="fr">Français</option>
                        <option value="en">Anglais</option>
                      </select>
                    </label>
                    <FavoriteToggle
                      active={Boolean(templateDraft.favorite)}
                      onToggle={() => setTemplateDraft((prev) => ({ ...prev, favorite: !prev.favorite }))}
                    />
                  </div>
                  <TokenField
                    tagFields={tagFields}
                    fieldId="template-content"
                    label="Texte du mail"
                    multiline
                    className="textarea--main"
                    value={templateDraft.content}
                    onChange={(content) => setTemplateDraft((prev) => ({ ...prev, content }))}
                  />
                </>
              }
              side={
                <>
                  <section className="form__section">
                    <h3>Tâche associée</h3>
                    <p>Ce que ce mail ajoute à la tâche.</p>
                    <select
                      className="select"
                      aria-label="Ce que le mail ajoute à la tâche"
                      value={templateTaskMode}
                      onChange={(event) => {
                        const mode = event.target.value as typeof templateTaskMode
                        setTemplateDraft((prev) => ({
                          ...prev,
                          taskImportMode: mode,
                          taskOptional: mode === 'none',
                          taskCustom: mode === 'custom',
                        }))
                      }}
                    >
                      <option value="none">Rien</option>
                      <option value="custom">Un texte dans une section</option>
                      <option value="sections">Un texte dans chaque section</option>
                      <option value="template">Une tâche complète</option>
                    </select>
                    {templateTaskMode === 'custom' ? (
                      <>
                        <select
                          className="select"
                          aria-label="Section de la tâche"
                          value={templateDraft.taskSectionId ?? 'section-2'}
                          onChange={(event) =>
                            setTemplateDraft((prev) => ({ ...prev, taskSectionId: event.target.value as TaskSectionId }))
                          }
                        >
                          {TASK_SECTION_IDS.map((sectionId) => (
                            <option key={sectionId} value={sectionId}>
                              {getTaskSectionLabel(sectionId, taskSectionNames)}
                            </option>
                          ))}
                        </select>
                        <TokenField
                          tagFields={tagFields}
                          fieldId="template-task"
                          ariaLabel="Texte ajouté à cette section"
                          multiline
                          placeholder="Texte ajouté à cette section"
                          value={templateDraft.taskText ?? ''}
                          onChange={(taskText) => setTemplateDraft((prev) => ({ ...prev, taskText }))}
                        />
                      </>
                    ) : null}
                    {templateTaskMode === 'sections'
                      ? TASK_SECTION_IDS.map((sectionId, index) => (
                          <label className="form__field" key={sectionId}>
                            <span className="form__label">{getTaskSectionLabel(sectionId, taskSectionNames)}</span>
                            <textarea
                              className="textarea textarea--short"
                              data-token-field
                              placeholder="Vide : rien n’est ajouté"
                              value={templateDraft.taskSections?.[index] ?? ''}
                              onChange={(event) => {
                                const { value } = event.target
                                setTemplateDraft((prev) => ({
                                  ...prev,
                                  taskSections: TASK_SECTION_IDS.map((_, at) => (at === index ? value : prev.taskSections?.[at] ?? '')),
                                }))
                              }}
                            />
                          </label>
                        ))
                      : null}
                    {templateTaskMode === 'template' ? (
                      <select
                        className="select"
                        aria-label="Tâche complète"
                        value={templateDraft.taskTemplateId ?? ''}
                        onChange={(event) => setTemplateDraft((prev) => ({ ...prev, taskTemplateId: event.target.value }))}
                      >
                        <option value="">Choisir une tâche</option>
                        {data.taskTemplates
                          .filter((task) => !task.hiddenFromLists)
                          .map((task) => (
                            <option key={task.id} value={task.id}>
                              [{normalizeTaskTemplateKind(task) === 's-task' ? 'S-Task' : 'F-Task'}] {task.name}
                            </option>
                          ))}
                      </select>
                    ) : null}
                  </section>
                  <section className="form__section">
                    <h3>Autres langues</h3>
                    <p>La langue du pays du dossier est proposée en premier.</p>
                    {translations.map((translation, index) => (
                      <div className="template-translation" key={`${translation.language}-${index}`}>
                        <div className="template-translation__bar">
                          <select
                            className="select"
                            aria-label="Langue de la traduction"
                            value={translation.language}
                            onChange={(event) => changeTranslation(index, { language: event.target.value })}
                          >
                            {TEMPLATE_LANGUAGES.filter(
                              (option) => option.code === translation.language || !usedLanguages.has(option.code),
                            ).map((option) => (
                              <option key={option.code} value={option.code}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="icon-btn-sm danger"
                            title="Retirer cette langue"
                            onClick={() =>
                              setTemplateDraft((prev) => ({
                                ...prev,
                                translations: (prev.translations ?? []).filter((_, at) => at !== index),
                              }))
                            }
                          >
                            <DeleteIcon />
                          </button>
                        </div>
                        <textarea
                          className="textarea"
                          data-token-field
                          aria-label={`Texte en ${templateLanguageLabel(translation.language)}`}
                          placeholder={`Texte en ${templateLanguageLabel(translation.language).toLowerCase()}`}
                          value={translation.content}
                          onChange={(event) => changeTranslation(index, { content: event.target.value })}
                        />
                      </div>
                    ))}
                    {nextLanguage ? (
                      <button
                        type="button"
                        className="btn btn--small"
                        onClick={() =>
                          setTemplateDraft((prev) => ({
                            ...prev,
                            translations: [...(prev.translations ?? []), { language: nextLanguage.code, content: '' }],
                          }))
                        }
                      >
                        Ajouter une langue
                      </button>
                    ) : null}
                  </section>
                </>
              }
            />
          )}
        </div>
      </div>
    </div>
  )
}
