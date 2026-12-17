// Settings › Notes: the notes, links and texts of the Notes dashboard.
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { ButtonIcon, DeleteIcon, MoveIcon } from '../../components/AppIcons'
import { SortableList } from '../../components/SortableList'
import { formatDashboardNewsDate } from '../../lib/formatting'
import { linkHost, noteTitle } from '../../lib/notes'
import { getDashboardNewsIssues, type SettingsValidationScope } from '../../lib/settingsValidation'
import type { DashboardNewsItem, DashboardNoteKind } from '../../lib/types'
import { ColumnResizer } from './ColumnResizer'

export interface NewsSettingsProps {
  clearSettingsValidationTouched: (scope: SettingsValidationScope) => void
  dashboardNewsContentRef: RefObject<HTMLTextAreaElement>
  dashboardNewsDraft: DashboardNewsItem
  dashboardNewsDraftIssues: string[]
  dashboardNewsSorted: DashboardNewsItem[]
  getEmptyDashboardNewsDraft: () => DashboardNewsItem
  handleDeleteDashboardNews: (item: DashboardNewsItem) => void
  handleReorderDashboardNews: (next: DashboardNewsItem[]) => void
  handleSaveDashboardNews: () => void
  insertDashboardNewsColorTag: (colorId: '1' | '2' | '3') => void
  isDashboardNewsSelectionEmpty: boolean
  renderIssueBadge: (issues: string[]) => JSX.Element | null
  renderValidationIssues: (scope: SettingsValidationScope, issues: string[]) => JSX.Element | null
  selectedDashboardNewsId: string | null
  setDashboardNewsDraft: Dispatch<SetStateAction<DashboardNewsItem>>
  setSelectedDashboardNewsId: Dispatch<SetStateAction<string | null>>
}

const kindLabels: Record<DashboardNoteKind, string> = { note: 'Note', link: 'Lien', copy: 'Texte à copier' }
const contentLabels: Record<DashboardNoteKind, string> = { note: 'Contenu', link: 'Adresse', copy: 'Texte copié au clic' }

export function NewsSettings({
  clearSettingsValidationTouched,
  dashboardNewsContentRef,
  dashboardNewsDraft,
  dashboardNewsDraftIssues,
  dashboardNewsSorted,
  getEmptyDashboardNewsDraft,
  handleDeleteDashboardNews,
  handleReorderDashboardNews,
  handleSaveDashboardNews,
  insertDashboardNewsColorTag,
  isDashboardNewsSelectionEmpty,
  renderIssueBadge,
  renderValidationIssues,
  selectedDashboardNewsId,
  setDashboardNewsDraft,
  setSelectedDashboardNewsId,
}: NewsSettingsProps) {
  const kind = dashboardNewsDraft.kind ?? 'note'
  return (
    <div className="modal__grid">
      <div className="list-card">
        <div className="list-card__header list-card__header--wrap">
        </div>
        <div className="list-card__body">
          {dashboardNewsSorted.length ? (
            <SortableList
              items={dashboardNewsSorted}
              getId={(item) => item.id}
              onReorder={handleReorderDashboardNews}
              renderItem={(item, handleProps) => {
                const issues = getDashboardNewsIssues(item)
                return (
                  <div
                    key={item.id}
                    className={`list-item list-item--compact${
                      selectedDashboardNewsId === item.id ? ' is-selected' : ''
                    }${issues.length ? ' is-incomplete' : ''}`}
                    onClick={() => {
                      clearSettingsValidationTouched('dashboardNews')
                      setDashboardNewsDraft({ ...item })
                      setSelectedDashboardNewsId(item.id)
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
                      <div className="list-item__title">{noteTitle(item)}</div>
                      <div className="list-item__meta">
                        {item.kind === 'link' ? linkHost(item.content) : item.kind === 'copy' ? kindLabels.copy : formatDashboardNewsDate(item.date)}
                      </div>
                      {renderIssueBadge(issues)}
                    </div>
                    <div className="list-item__actions">
                      <button
                        className="icon-btn-sm danger"
                        type="button"
                        title="Supprimer"
                        onClick={(event) => {
                          event.stopPropagation()
                          handleDeleteDashboardNews(item)
                        }}
                      >
                  <DeleteIcon />
                      </button>
                    </div>
                  </div>
                )
              }}
            />
          ) : (
            <div className="empty-state">Aucune note.</div>
          )}
        </div>
        <ColumnResizer column="list" label="Largeur de la liste" />
      </div>

      <div className="list-card list-card--form">
        <div className="list-card__header">
          <div className="list-card__tools">
            <button
              className="btn btn--ghost btn--small btn--with-icon"
              type="button"
              onClick={() => {
                clearSettingsValidationTouched('dashboardNews')
                setDashboardNewsDraft(getEmptyDashboardNewsDraft())
                setSelectedDashboardNewsId('new')
              }}
            >
              <ButtonIcon name="add" />
              Nouveau
            </button>
            <button
              className="btn btn--primary btn--small btn--with-icon"
              type="button"
              onClick={handleSaveDashboardNews}
            >
              <ButtonIcon name="save" />
              Sauver
            </button>
          </div>
        </div>
        <div className="list-card__body">
          {isDashboardNewsSelectionEmpty ? (
            <div className="empty-state">
              Choisis une note, ou crée-en une.
            </div>
          ) : (
            <div className="form">
              {renderValidationIssues('dashboardNews', dashboardNewsDraftIssues)}
              <div className="content-mode-tabs" role="group" aria-label="Type">
                {(Object.keys(kindLabels) as DashboardNoteKind[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`content-mode-tab${kind === option ? ' is-active' : ''}`}
                    aria-pressed={kind === option}
                    onClick={() => setDashboardNewsDraft((prev) => ({ ...prev, kind: option }))}
                  >
                    {kindLabels[option]}
                  </button>
                ))}
              </div>
              <div className="form__meta">
                <label className="form__field">
                  <span className="form__label">Titre</span>
                  <input
                    className="input input--title"
                    placeholder="Facultatif"
                    value={dashboardNewsDraft.title}
                    onChange={(event) => setDashboardNewsDraft((prev) => ({ ...prev, title: event.target.value }))}
                  />
                </label>
                {kind === 'note' ? (
                  <label className="form__field form__field--short">
                    <span className="form__label">Date</span>
                    <input
                      className="input"
                      type="date"
                      value={dashboardNewsDraft.date}
                      onChange={(event) => setDashboardNewsDraft((prev) => ({ ...prev, date: event.target.value }))}
                    />
                  </label>
                ) : null}
              </div>
              <div className="form__field">
                <div className="form__label-row">
                  <label className="form__label" htmlFor="note-content">{contentLabels[kind]}</label>
                  {kind === 'note' ? (
                    <div className="news-color-toolbar" role="group" aria-label="Couleur du texte choisi">
                      {(['1', '2', '3'] as const).map((colorId) => (
                        <button
                          key={colorId}
                          className={`token-btn news-color-btn news-color-btn--${colorId}`}
                          type="button"
                          title="Colorer le texte choisi"
                          onClick={() => insertDashboardNewsColorTag(colorId)}
                        >
                          A
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <textarea
                  ref={dashboardNewsContentRef}
                  id="note-content"
                  className={`textarea ${kind === 'link' ? 'textarea--short' : 'textarea--main'}`}
                  placeholder={kind === 'link' ? 'https://' : ''}
                  value={dashboardNewsDraft.content}
                  onChange={(event) => setDashboardNewsDraft((prev) => ({ ...prev, content: event.target.value }))}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
