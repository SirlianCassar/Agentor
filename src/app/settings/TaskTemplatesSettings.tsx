// Settings › S-Task and F-Task templates.
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { DeleteIcon, MoveIcon } from '../../components/AppIcons'
import { LibraryCategoryRail, LibrarySearch } from '../../components/SettingsLibrary'
import { SortableList } from '../../components/SortableList'
import { countByCategory, type LibraryFilter, mergeSubsetOrder } from '../../lib/library'
import type { SettingsTab } from '../../lib/settingsNavigation'
import { getTaskTemplateIssues, type SettingsValidationScope } from '../../lib/settingsValidation'
import {
  buildStructuredTaskDraftWithTitle,
  buildTaskTemplateContent,
  getTaskTemplatePreviewText,
  normalizeTaskTemplateKind,
  normalizeTaskTemplateSections,
  TASK_SECTION_IDS,
} from '../../lib/taskDraft'
import type { AppData, TaskTemplate, TaskTemplateCategory, TaskTemplateKind } from '../../lib/types'
import { highlightText } from '../../lib/utils'
import { ColumnResizer } from './ColumnResizer'
import { EditorForm, EditorHeader, FavoriteToggle } from './EditorParts'
import { TokenField, type TagFieldHandlers } from './TokenFields'

export interface TaskTemplatesSettingsProps {
  beginNewTaskDraft: (focusField?: boolean, kind?: TaskTemplateKind) => void
  clearSettingsValidationTouched: (scope: SettingsValidationScope) => void
  deleteTaskTemplate: (task: TaskTemplate) => boolean
  handleTaskTemplateSave: () => void
  isTaskSelectionEmpty: boolean
  libraryTaskTemplates: TaskTemplate[]
  openSettingsTab: (tab: SettingsTab) => void
  renderIssueBadge: (issues: string[]) => JSX.Element | null
  renderValidationIssues: (scope: SettingsValidationScope, issues: string[]) => JSX.Element | null
  selectedTaskId: string | null
  setData: Dispatch<SetStateAction<AppData>>
  setLibraryFilter: (tab: string, patch: Partial<LibraryFilter>) => void
  setSelectedTaskId: Dispatch<SetStateAction<string | null>>
  setTaskDraft: Dispatch<SetStateAction<TaskTemplate>>
  settingsTaskTemplateCategories: TaskTemplateCategory[]
  settingsTaskTemplateKind: TaskTemplateKind
  settingsTaskTemplates: TaskTemplate[]
  taskDraft: TaskTemplate
  taskDraftIssues: string[]
  taskFilter: LibraryFilter
  taskSectionNames: string[]
  tagFields: TagFieldHandlers
  taskTemplateKind: TaskTemplateKind
  taskTemplateNameRef: RefObject<HTMLInputElement>
  taskTemplateSections: string[]
  toggleTaskTemplateFavorite: (taskId: string) => void
}

export function TaskTemplatesSettings({
  beginNewTaskDraft,
  clearSettingsValidationTouched,
  deleteTaskTemplate,
  handleTaskTemplateSave,
  isTaskSelectionEmpty,
  libraryTaskTemplates,
  openSettingsTab,
  renderIssueBadge,
  renderValidationIssues,
  selectedTaskId,
  setData,
  setLibraryFilter,
  setSelectedTaskId,
  setTaskDraft,
  settingsTaskTemplateCategories,
  settingsTaskTemplateKind,
  settingsTaskTemplates,
  taskDraft,
  taskDraftIssues,
  taskFilter,
  taskSectionNames,
  tagFields,
  taskTemplateKind,
  taskTemplateNameRef,
  taskTemplateSections,
  toggleTaskTemplateFavorite,
}: TaskTemplatesSettingsProps) {
  const isStructured = taskTemplateKind === 's-task'

  return (
    <div className="modal__grid modal__grid--library">
      {(() => {
        const counts = countByCategory(settingsTaskTemplates, (task) => task.categoryId)
        return (
          <LibraryCategoryRail
            title="Catégories"
            total={settingsTaskTemplates.length}
            favorites={settingsTaskTemplates.filter((task) => task.favorite).length}
            entries={settingsTaskTemplateCategories.map((category) => ({
              id: category.id,
              label: category.name,
              count: counts.get(category.id) ?? 0,
            }))}
            active={taskFilter.category}
            onSelect={(category) => setLibraryFilter(settingsTaskTemplateKind, { category })}
            onManage={() =>
              openSettingsTab(settingsTaskTemplateKind === 's-task' ? 'sTaskCategories' : 'fTaskCategories')
            }
          />
        )
      })()}
      <div className="list-card library-list">
        <LibrarySearch
          value={taskFilter.query}
          onChange={(query) => setLibraryFilter(settingsTaskTemplateKind, { query })}
          shown={libraryTaskTemplates.length}
          total={settingsTaskTemplates.length}
          placeholder={`Chercher une ${settingsTaskTemplateKind === 's-task' ? 'S-Task' : 'F-Task'}`}
        />
        <div className="list-card__body">
          <SortableList
            items={libraryTaskTemplates}
            getId={(item) => item.id}
            onReorder={(next) =>
              setData((prev) => ({ ...prev, taskTemplates: mergeSubsetOrder(prev.taskTemplates, next) }))
            }
            renderItem={(task, handleProps) => {
              const issues = getTaskTemplateIssues(task)
              return (
                <div
                  className={`list-item list-item--compact${
                    selectedTaskId === task.id ? ' is-selected' : ''
                  }${issues.length ? ' is-incomplete' : ''}`}
                  onClick={() => {
                    clearSettingsValidationTouched('task')
                    setTaskDraft({
                      ...task,
                      kind: normalizeTaskTemplateKind(task),
                      content: buildTaskTemplateContent(task),
                      taskSections: normalizeTaskTemplateSections(task),
                      categoryId:
                        task.categoryId ??
                        settingsTaskTemplateCategories[0]?.id ??
                        '',
                    })
                    setSelectedTaskId(task.id)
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
                      {task.name || 'Template sans titre'}
                    </div>
                    <div className="list-item__meta">
                      {getTaskTemplatePreviewText(task)}
                    </div>
                    {task.hiddenFromLists ? (
                      <div className="list-item__meta">Masqué des listes</div>
                    ) : null}
                    {renderIssueBadge(issues)}
                  </div>
                  <div className="list-item__actions">
                    <button
                      className={`template-favorite-btn${
                        task.favorite ? ' is-active' : ''
                      }`}
                      type="button"
                      title={
                        task.favorite
                          ? 'Retirer des favoris'
                          : 'Ajouter aux favoris'
                      }
                      aria-label={
                        task.favorite
                          ? 'Retirer des favoris'
                          : 'Ajouter aux favoris'
                      }
                      onClick={(event) => {
                        event.stopPropagation()
                        toggleTaskTemplateFavorite(task.id)
                      }}
                    >
                      ★
                    </button>
                    <button
                      className="icon-btn-sm danger"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        const deleted = deleteTaskTemplate(task)
                        if (!deleted) return
                        if (selectedTaskId === task.id) {
                          beginNewTaskDraft()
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
        <EditorHeader tokens={!isTaskSelectionEmpty}>
          <button type="button" className="btn btn--small" onClick={() => beginNewTaskDraft()}>Nouveau</button>
          <button type="button" className="btn btn--primary btn--small" onClick={handleTaskTemplateSave}>Sauver</button>
        </EditorHeader>
        <div className="list-card__body">
          {isTaskSelectionEmpty ? (
            <div className="empty-state">Choisis une tâche, ou crée-en une.</div>
          ) : (
            <EditorForm
              main={
                <>
                  {renderValidationIssues('task', taskDraftIssues)}
                  <TokenField
                    tagFields={tagFields}
                    fieldId="task-name"
                    label="Nom"
                    className="input--title"
                    placeholder={isStructured ? 'Nom de la S-Task' : 'Nom de la F-Task'}
                    value={taskDraft.name}
                    inputRef={taskTemplateNameRef}
                    onChange={(name) => setTaskDraft((prev) => ({ ...prev, name }))}
                  />
                  <div className="form__meta">
                    <label className="form__field">
                      <span className="form__label">Catégorie</span>
                      <select
                        className="select"
                        value={taskDraft.categoryId ?? settingsTaskTemplateCategories[0]?.id ?? ''}
                        onChange={(event) => setTaskDraft((prev) => ({ ...prev, categoryId: event.target.value }))}
                      >
                        {!settingsTaskTemplateCategories.length ? <option value="">Aucune catégorie</option> : null}
                        {settingsTaskTemplateCategories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <FavoriteToggle
                      active={Boolean(taskDraft.favorite)}
                      onToggle={() => setTaskDraft((prev) => ({ ...prev, favorite: !prev.favorite }))}
                    />
                  </div>
                  {isStructured ? (
                    <>
                      <TokenField
                        tagFields={tagFields}
                        fieldId="task-title"
                        label="Titre de la S-Task"
                        placeholder="Affiché au-dessus des sections"
                        value={taskDraft.taskTitle ?? ''}
                        onChange={(taskTitle) => setTaskDraft((prev) => ({ ...prev, taskTitle }))}
                      />
                      {TASK_SECTION_IDS.map((sectionId, index) => (
                        <label className="form__field" key={sectionId}>
                          <span className="form__label">{taskSectionNames[index]}</span>
                          <textarea
                            className="textarea textarea--short"
                            data-token-field
                            value={taskTemplateSections[index] ?? ''}
                            onChange={(event) => {
                              const { value } = event.target
                              setTaskDraft((prev) => {
                                const sections = normalizeTaskTemplateSections(prev)
                                sections[index] = value
                                return { ...prev, taskSections: sections }
                              })
                            }}
                          />
                        </label>
                      ))}
                    </>
                  ) : (
                    <TokenField
                      tagFields={tagFields}
                      fieldId="task-content"
                      label="Texte de la F-Task"
                      multiline
                      className="textarea--main"
                      value={taskDraft.content}
                      onChange={(content) => setTaskDraft((prev) => ({ ...prev, content }))}
                    />
                  )}
                </>
              }
              side={
                <>
                  <section className="form__section">
                    <h3>Aperçu</h3>
                    <div
                      className="form__preview settings-token-preview"
                      dangerouslySetInnerHTML={{
                        __html: highlightText(
                          (isStructured
                            ? buildStructuredTaskDraftWithTitle(
                                taskDraft.taskTitle?.trim() ?? '',
                                taskTemplateSections,
                                taskSectionNames,
                              ).trim()
                            : taskDraft.content.trim()) || 'La tâche apparaîtra ici.',
                        ),
                      }}
                    />
                  </section>
                  <section className="form__section">
                    <h3>Visibilité</h3>
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={Boolean(taskDraft.hiddenFromLists)}
                        onChange={(event) => setTaskDraft((prev) => ({ ...prev, hiddenFromLists: event.target.checked }))}
                      />
                      Masquer des listes de tâches
                    </label>
                    <p>Elle reste disponible pour Troubleshotgun.</p>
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
