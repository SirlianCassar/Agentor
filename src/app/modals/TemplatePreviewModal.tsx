// Template preview: pick the language, the mail lines and the task sections to load.
import type { Dispatch, SetStateAction } from 'react'
import { getTaskSectionLabel, getTemplateTaskSections, getTemplateTaskTitle, TASK_SECTION_IDS } from '../../lib/taskDraft'
import { getTemplateVersion, getTemplateVersions, templateLanguageLabel } from '../../lib/templateLanguages'
import type { AppData, MailTemplate, TroubleshootgunFolder } from '../../lib/types'
import { highlightText } from '../../lib/utils'
import { resolvePreviewTemplate, type TemplatePreviewState, writeStoredTemplateLanguage } from '../appShared'

export interface TemplatePreviewModalProps {
  data: AppData
  importTemplatePreview: (mode?: 'replace' | 'insert') => void
  setTemplatePreview: Dispatch<SetStateAction<TemplatePreviewState | null>>
  taskSectionNames: string[]
  templatePreview: TemplatePreviewState
  troubleshootgunFolders: TroubleshootgunFolder[]
  // A mail already started gets the template at the cursor.
  mailHasContent?: boolean
  // The merged CRM template, when that is what is being previewed.
  crmTemplate?: MailTemplate | null
  // Writes it in the Dynamics mail form. Absent outside the installed app.
  onComposeInCrm?: () => void
}

export function TemplatePreviewModal({
  data,
  importTemplatePreview,
  setTemplatePreview,
  taskSectionNames,
  templatePreview,
  troubleshootgunFolders,
  mailHasContent = false,
  crmTemplate = null,
  onComposeInCrm,
}: TemplatePreviewModalProps) {
  const template = resolvePreviewTemplate(templatePreview, {
    templates: data.templates,
    troubleshootgunFolders,
    crmTemplate,
  })
  if (!template) return null
  const isCrmTemplate = template === crmTemplate
  const versions = getTemplateVersions(template)
  const emailLines = getTemplateVersion(template, templatePreview.language).content.split(/\r?\n/)
  const taskSections = getTemplateTaskSections(template, data.taskTemplates)
  const taskTitle = getTemplateTaskTitle(template, data.taskTemplates, taskSectionNames)
  const templateUsesCustomTask =
    template.taskImportMode === 'custom' ||
    template.taskImportMode === 'sections' ||
    (template.taskCustom ?? (!!template.taskText && !template.taskTemplateId))
  const setLine = (index: number, checked: boolean) =>
    setTemplatePreview((prev) =>
      prev ? { ...prev, selectedEmailLines: prev.selectedEmailLines.map((value, line) => (line === index ? checked : value)) } : prev,
    )
  const setSection = (index: number, checked: boolean) =>
    setTemplatePreview((prev) =>
      prev ? { ...prev, selectedTaskSections: prev.selectedTaskSections.map((value, section) => (section === index ? checked : value)) } : prev,
    )

  return (
    <div className="preview">
      <section className="preview__part" aria-label="Mail">
        <header>
          <h3>Mail</h3>
          {versions.length > 1 ? (
            <div className="tool-switch" role="group" aria-label="Langue du mail">
              {versions.map((version) => (
                <button
                  key={version.language}
                  type="button"
                  aria-pressed={templatePreview.language === version.language}
                  title={templateLanguageLabel(version.language)}
                  onClick={() => {
                    writeStoredTemplateLanguage(version.language)
                    setTemplatePreview((prev) =>
                      prev
                        ? {
                            ...prev,
                            language: version.language,
                            selectedEmailLines: version.content.split(/\r?\n/).map((line) => Boolean(line.trim())),
                          }
                        : prev,
                    )
                  }}
                >
                  {version.language.toUpperCase()}
                </button>
              ))}
            </div>
          ) : null}
        </header>
        {isCrmTemplate ? <p className="preview__note">Déjà rempli par le CRM. Les emplacements restants sont à compléter.</p> : null}
        {/* Blank lines are kept on import: shown as a gap between paragraphs. */}
        {emailLines.map((line, index) =>
          line.trim() ? (
            <label className="preview__line" key={`${line}-${index}`}>
              <input type="checkbox" checked={Boolean(templatePreview.selectedEmailLines[index])} onChange={(event) => setLine(index, event.target.checked)} />
              <span dangerouslySetInnerHTML={{ __html: highlightText(line.trim()) }} />
            </label>
          ) : index > 0 && emailLines[index - 1].trim() ? (
            <span className="preview__gap" key={`gap-${index}`} aria-hidden="true" />
          ) : null,
        )}
      </section>

      <section className={`preview__part${templatePreview.importTask ? '' : ' is-off'}`} aria-label="Tâche">
        <header>
          <label className="preview__toggle" title={templateUsesCustomTask ? 'Ajoute le contenu aux sections cochées' : 'Importe la tâche complète'}>
            <input
              type="checkbox"
              checked={templatePreview.importTask}
              onChange={(event) => setTemplatePreview((prev) => (prev ? { ...prev, importTask: event.target.checked } : prev))}
            />
            <h3>Tâche</h3>
          </label>
        </header>
        {taskTitle ? (
          <p className="preview__line preview__title" dangerouslySetInnerHTML={{ __html: highlightText(taskTitle) }} />
        ) : null}
        {TASK_SECTION_IDS.map((sectionId, index) => {
          const text = taskSections[index]?.trim()
          return (
            <label className={`preview__line${text ? '' : ' is-empty'}`} key={sectionId}>
              <input
                type="checkbox"
                checked={templatePreview.importTask && Boolean(templatePreview.selectedTaskSections[index])}
                disabled={!templatePreview.importTask || !text}
                onChange={(event) => setSection(index, event.target.checked)}
              />
              <span>
                <strong>{getTaskSectionLabel(sectionId, taskSectionNames)}</strong>
                {text ? <span dangerouslySetInnerHTML={{ __html: highlightText(text) }} /> : null}
              </span>
            </label>
          )
        })}
      </section>

      <footer className="popup__actions">
        {isCrmTemplate && onComposeInCrm ? (
          <button className="tool-btn" type="button" title="Écrit l’objet et le corps dans le formulaire de mail du CRM, sans l’envoyer" onClick={onComposeInCrm}>
            Poser dans le CRM
          </button>
        ) : null}
        {mailHasContent ? (
          <button className="tool-btn" type="button" onClick={() => importTemplatePreview('replace')}>
            Remplacer le mail
          </button>
        ) : null}
        <button
          className="tool-btn tool-btn--main"
          type="button"
          title={mailHasContent ? 'Insère le modèle à la place du curseur dans le mail' : undefined}
          onClick={() => importTemplatePreview(mailHasContent ? 'insert' : 'replace')}
        >
          {mailHasContent ? 'Insérer' : 'Importer'}
        </button>
      </footer>
    </div>
  )
}
