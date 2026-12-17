// Settings › Snippets.
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { DeleteIcon, MoveIcon } from '../../components/AppIcons'
import { LibraryCategoryRail, LibrarySearch } from '../../components/SettingsLibrary'
import { SortableList } from '../../components/SortableList'
import { countByCategory, type LibraryFilter } from '../../lib/library'
import type { SettingsTab } from '../../lib/settingsNavigation'
import { getSnippetIssues, type SettingsValidationScope } from '../../lib/settingsValidation'
import { getTaskSectionLabel, normalizeTaskSectionId, TASK_SECTION_IDS } from '../../lib/taskDraft'
import type { AppData, Snippet, TaskSectionId } from '../../lib/types'
import { categoryColorMap } from '../appShared'
import { ColumnResizer } from './ColumnResizer'
import { EditorForm, EditorHeader } from './EditorParts'
import { TokenField, type TagFieldHandlers } from './TokenFields'

export interface SnippetsSettingsProps {
  beginNewSnippetDraft: (focusField?: boolean) => void
  categoryIdSet: Set<string>
  clearSettingsValidationTouched: (scope: SettingsValidationScope) => void
  data: AppData
  deleteSnippet: (snippet: Snippet) => boolean
  editSnippetCategoryId: string
  editSnippets: Snippet[]
  handleSnippetReorder: (next: Snippet[]) => void
  handleSnippetSave: () => void
  isSnippetSelectionEmpty: boolean
  openSettingsTab: (tab: SettingsTab) => void
  renderIssueBadge: (issues: string[]) => JSX.Element | null
  renderValidationIssues: (scope: SettingsValidationScope, issues: string[]) => JSX.Element | null
  selectedSnippetId: string | null
  setEditSnippetCategoryId: Dispatch<SetStateAction<string>>
  setLibraryFilter: (tab: string, patch: Partial<LibraryFilter>) => void
  setSelectedSnippetId: Dispatch<SetStateAction<string | null>>
  setSnippetDraft: Dispatch<SetStateAction<Snippet>>
  snippetDraft: Snippet
  snippetDraftIssues: string[]
  snippetQuery: string
  snippetTitleRef: RefObject<HTMLInputElement>
  taskSectionNames: string[]
  tagFields: TagFieldHandlers
}

export function SnippetsSettings({
  beginNewSnippetDraft,
  categoryIdSet,
  clearSettingsValidationTouched,
  data,
  deleteSnippet,
  editSnippetCategoryId,
  editSnippets,
  handleSnippetReorder,
  handleSnippetSave,
  isSnippetSelectionEmpty,
  openSettingsTab,
  renderIssueBadge,
  renderValidationIssues,
  selectedSnippetId,
  setEditSnippetCategoryId,
  setLibraryFilter,
  setSelectedSnippetId,
  setSnippetDraft,
  snippetDraft,
  snippetDraftIssues,
  snippetQuery,
  snippetTitleRef,
  taskSectionNames,
  tagFields,
}: SnippetsSettingsProps) {
  return (
    <div className="modal__grid modal__grid--library">
      {(() => {
        const counts = countByCategory(data.snippets, (snippet) => snippet.categoryId)
        return (
          <LibraryCategoryRail
            title="Catégories"
            total={data.snippets.length}
            entries={data.categories.map((category) => ({
              id: category.id,
              label: category.name,
              count: counts.get(category.id) ?? 0,
              color: categoryColorMap.get(category.color),
            }))}
            active={editSnippetCategoryId}
            onSelect={setEditSnippetCategoryId}
            onManage={() => openSettingsTab('categories')}
          />
        )
      })()}
      <div className="list-card library-list">
        <LibrarySearch
          value={snippetQuery}
          onChange={(query) => setLibraryFilter('snippets', { query })}
          shown={editSnippets.length}
          total={data.snippets.length}
          placeholder="Chercher un snippet"
        />
        <div className="list-card__body">
          <SortableList
            items={editSnippets}
            getId={(item) => item.id}
            onReorder={handleSnippetReorder}
            renderItem={(snippet, handleProps) => {
              const issues = getSnippetIssues(snippet, categoryIdSet)
              return (
                <div
                  className={`list-item list-item--compact${
                    selectedSnippetId === snippet.id ? ' is-selected' : ''
                  }${issues.length ? ' is-incomplete' : ''}`}
                  onClick={() => {
                    clearSettingsValidationTouched('snippet')
                    setSnippetDraft(snippet)
                    setSelectedSnippetId(snippet.id)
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
                      {snippet.title || 'Snippet sans titre'}
                    </div>
                    <div className="list-item__meta">
                      {snippet.content.split('\n')[0] || 'Contenu manquant'}
                    </div>
                    {renderIssueBadge(issues)}
                  </div>
                  <div className="list-item__actions">
                    <button
                      className="icon-btn-sm danger"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        const deleted = deleteSnippet(snippet)
                        if (!deleted) return
                        if (selectedSnippetId === snippet.id) {
                          beginNewSnippetDraft()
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
        <EditorHeader tokens={!isSnippetSelectionEmpty}>
          <button type="button" className="btn btn--small" onClick={() => beginNewSnippetDraft()}>Nouveau</button>
          <button type="button" className="btn btn--primary btn--small" onClick={handleSnippetSave}>Sauver</button>
        </EditorHeader>
        <div className="list-card__body">
          {isSnippetSelectionEmpty ? (
            <div className="empty-state">Choisis un snippet, ou crée-en un.</div>
          ) : (
            <EditorForm
              main={
                <>
                  {renderValidationIssues('snippet', snippetDraftIssues)}
                  <TokenField
                    tagFields={tagFields}
                    fieldId="snippet-title"
                    label="Nom"
                    className="input--title"
                    placeholder="Nom du snippet"
                    value={snippetDraft.title}
                    inputRef={snippetTitleRef}
                    onChange={(title) => setSnippetDraft((prev) => ({ ...prev, title }))}
                  />
                  <div className="form__meta">
                    <label className="form__field">
                      <span className="form__label">Catégorie</span>
                      <select
                        className="select"
                        value={snippetDraft.categoryId}
                        onChange={(event) => setSnippetDraft((prev) => ({ ...prev, categoryId: event.target.value }))}
                      >
                        {!data.categories.length ? <option value="">Aucune catégorie</option> : null}
                        {data.categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <TokenField
                    tagFields={tagFields}
                    fieldId="snippet-content"
                    label="Texte du snippet"
                    multiline
                    className="textarea--main"
                    value={snippetDraft.content}
                    onChange={(content) => setSnippetDraft((prev) => ({ ...prev, content }))}
                  />
                </>
              }
              side={
                <section className="form__section">
                  <h3>Ajout à la S-Task</h3>
                  <p>Texte ajouté à la tâche en même temps que le snippet. Vide : la tâche ne change pas.</p>
                  <select
                    className="select"
                    aria-label="Section de la tâche"
                    value={normalizeTaskSectionId(snippetDraft.taskSectionId)}
                    onChange={(event) =>
                      setSnippetDraft((prev) => ({ ...prev, taskSectionId: event.target.value as TaskSectionId }))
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
                    fieldId="snippet-task"
                    ariaLabel="Texte ajouté à cette section"
                    multiline
                    placeholder="Texte ajouté à cette section"
                    value={snippetDraft.taskText ?? ''}
                    onChange={(taskText) => setSnippetDraft((prev) => ({ ...prev, taskText }))}
                  />
                </section>
              }
            />
          )}
        </div>
      </div>
    </div>
  )
}
