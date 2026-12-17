// Notes: personal notes, links to open and texts to copy, added and edited here.
import { useState, type KeyboardEvent, type MouseEvent } from 'react'
import { UiIcon } from '../../components/UiIcon'
import { formatDashboardNewsDate } from '../../lib/formatting'
import { linkHost, noteTitle, withScheme } from '../../lib/notes'
import type { DashboardNewsItem, DashboardNoteKind } from '../../lib/types'
import { formatDashboardNewsText } from '../../lib/utils'

export interface NotesPanelProps {
  notes: DashboardNewsItem[]
  createNote: () => DashboardNewsItem
  onSave: (note: DashboardNewsItem) => void
  onDelete: (id: string) => void
  onCopy: (text: string) => Promise<boolean>
  onOpenLink: (url: string) => void
  handleProcedureLinkClick: (event: MouseEvent<HTMLElement>) => void
}

const COPIED_MS = 1400

const kinds: Array<{ kind: DashboardNoteKind; add: string; title: string; content: string }> = [
  { kind: 'note', add: 'Note', title: 'Titre (facultatif)', content: 'Écris ta note' },
  { kind: 'link', add: 'Lien', title: 'Nom du lien', content: 'https://' },
  { kind: 'copy', add: 'Texte à copier', title: 'Nom (facultatif)', content: 'Texte copié au clic' },
]
const kindText = (kind: DashboardNoteKind) => kinds.find((item) => item.kind === kind) ?? kinds[0]

export function NotesPanel({ notes, createNote, onSave, onDelete, onCopy, onOpenLink, handleProcedureLinkClick }: NotesPanelProps) {
  const [draft, setDraft] = useState<DashboardNewsItem | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const ofKind = (kind: DashboardNoteKind) => notes.filter((note) => (note.kind ?? 'note') === kind)
  const isNew = Boolean(draft) && !notes.some((note) => note.id === draft?.id)

  const save = () => {
    if (!draft?.content.trim()) return
    const content = draft.content.trim()
    onSave({ ...draft, title: draft.title.trim(), content: draft.kind === 'link' ? withScheme(content) : content })
    setDraft(null)
  }
  const copy = async (note: DashboardNewsItem) => {
    if (!(await onCopy(note.content))) return
    setCopiedId(note.id)
    window.setTimeout(() => setCopiedId((current) => (current === note.id ? null : current)), COPIED_MS)
  }

  const editButton = (note: DashboardNewsItem) => (
    <button type="button" className="tool-icon-btn" title="Modifier" aria-label={`Modifier ${noteTitle(note)}`} onClick={() => setDraft(note)}>
      <UiIcon name="edit" weight="regular" />
    </button>
  )

  const form = () => {
    if (!draft) return null
    const kind = draft.kind ?? 'note'
    const text = kindText(kind)
    const keys = (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setDraft(null)
      } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey || event.currentTarget instanceof HTMLInputElement)) {
        event.preventDefault()
        save()
      }
    }
    return (
      <div className="tool-form" key={draft.id}>
        <input
          className="tool-input" autoFocus value={draft.title} placeholder={text.title} aria-label={text.title} onKeyDown={keys}
          onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        />
        {kind === 'link' ? (
          <input
            className="tool-input" value={draft.content} placeholder={text.content} aria-label="Adresse du lien" onKeyDown={keys}
            onChange={(event) => setDraft({ ...draft, content: event.target.value })}
          />
        ) : (
          <textarea
            className="tool-input" rows={kind === 'note' ? 5 : 3} value={draft.content} placeholder={text.content} aria-label="Contenu" onKeyDown={keys}
            onChange={(event) => setDraft({ ...draft, content: event.target.value })}
          />
        )}
        <div className="tool-form__actions">
          {isNew ? null : (
            <button
              type="button" className="tool-btn tool-form__delete"
              onClick={() => {
                onDelete(draft.id)
                setDraft(null)
              }}
            >
              Supprimer
            </button>
          )}
          <button type="button" className="tool-btn" onClick={() => setDraft(null)}>Annuler</button>
          <button type="button" className="tool-btn tool-btn--main" disabled={!draft.content.trim()} onClick={save}>Enregistrer</button>
        </div>
      </div>
    )
  }
  const editing = (note: DashboardNewsItem) => draft?.id === note.id
  const newFormFor = (kind: DashboardNoteKind) => (isNew && (draft?.kind ?? 'note') === kind ? form() : null)
  const shown = (kind: DashboardNoteKind) => ofKind(kind).length > 0 || newFormFor(kind) !== null

  return (
    <div className="tool">
      <div className="tool__bar">
        {kinds.map(({ kind, add }) => (
          <button key={kind} type="button" className="tool-btn" onClick={() => setDraft({ ...createNote(), kind })}>
            <UiIcon name="add" weight="bold" />
            {add}
          </button>
        ))}
      </div>
      {!notes.length && !draft ? (
        <p className="tool-empty">Rien pour l’instant. Ajoute une note, un lien ou un texte que tu copies souvent.</p>
      ) : (
        <div className={`notes-panel__columns${shown('note') && (shown('link') || shown('copy')) ? ' is-split' : ''}`}>
          {shown('note') ? (
            <div className="notes-panel__notes">
              {newFormFor('note')}
              {ofKind('note').map((note) =>
                editing(note) ? form() : (
                  <article className="note-item" key={note.id}>
                    <header>
                      {note.title ? <h3>{note.title}</h3> : null}
                      <time>{formatDashboardNewsDate(note.date)}</time>
                      {editButton(note)}
                    </header>
                    <div className="note-item__text" onClick={handleProcedureLinkClick} dangerouslySetInnerHTML={{ __html: formatDashboardNewsText(note.content.trim()) }} />
                  </article>
                ),
              )}
            </div>
          ) : null}
          {shown('link') || shown('copy') ? (
            <div className="notes-panel__quick">
              {shown('link') ? (
                <section>
                  <h3>Liens</h3>
                  {newFormFor('link')}
                  {ofKind('link').map((note) =>
                    editing(note) ? form() : (
                      <div className="quick-row" key={note.id}>
                        <button type="button" className="quick-row__main" title={note.content} onClick={() => onOpenLink(note.content)}>
                          <strong>{noteTitle(note)}</strong>
                          <span>{linkHost(note.content)}</span>
                        </button>
                        {editButton(note)}
                      </div>
                    ),
                  )}
                </section>
              ) : null}
              {shown('copy') ? (
                <section>
                  <h3>À copier</h3>
                  {newFormFor('copy')}
                  {ofKind('copy').map((note) =>
                    editing(note) ? form() : (
                      <div className="quick-row" key={note.id}>
                        <button type="button" className={`quick-row__main${copiedId === note.id ? ' is-copied' : ''}`} title={note.content} onClick={() => void copy(note)}>
                          <strong>{noteTitle(note)}</strong>
                          <span>{copiedId === note.id ? 'Copié' : note.title ? note.content : ''}</span>
                        </button>
                        {editButton(note)}
                      </div>
                    ),
                  )}
                </section>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
