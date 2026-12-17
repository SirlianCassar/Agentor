// Phone call: the notes being taken, and the last calls.
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { TextEditor, type TextEditorHandle } from '../../components/TextEditor'
import { formatHistoryTimestamp } from '../../lib/formatting'
import type { HistoryItem } from '../../lib/types'
import { normalizeTokenSpacing } from '../../lib/utils'

export interface CallModalProps {
  callCopied: boolean
  callDraft: string
  callEditorRef: RefObject<TextEditorHandle>
  callModalHistoryItems: HistoryItem[]
  currentCallMemory: string
  currentCallMemoryLocked: boolean
  currentCallPreview: string
  handleCopyCall: () => Promise<void>
  selectedCallHistoryId: string | null
  setCallDraft: Dispatch<SetStateAction<string>>
  setCurrentCallMemory: Dispatch<SetStateAction<string>>
  setCurrentCallMemoryLocked: Dispatch<SetStateAction<boolean>>
  setSelectedCallHistoryId: Dispatch<SetStateAction<string | null>>
  updateCallDraft: (next: string, cursor?: number) => void
  // The notes can go into the task.
  onSendToTask?: () => void
}

export function CallModal({
  callCopied,
  callDraft,
  callEditorRef,
  callModalHistoryItems,
  currentCallMemory,
  currentCallMemoryLocked,
  currentCallPreview,
  handleCopyCall,
  selectedCallHistoryId,
  setCallDraft,
  setCurrentCallMemory,
  setCurrentCallMemoryLocked,
  setSelectedCallHistoryId,
  updateCallDraft,
  onSendToTask,
}: CallModalProps) {
  return (
    <div className="call">
      <TextEditor
        ref={callEditorRef}
        value={callDraft}
        onChange={(value) => updateCallDraft(value)}
        placeholder="Notes de l’appel"
        className="call__editor"
      />
      <nav className="call__list" aria-label="Derniers appels">
        <button
          className={`tool-item tool-item--stacked${selectedCallHistoryId === null ? ' is-active' : ''}`}
          type="button"
          onClick={() => {
            setCallDraft(normalizeTokenSpacing(currentCallMemory))
            setSelectedCallHistoryId(null)
            setCurrentCallMemoryLocked(false)
            requestAnimationFrame(() => {
              const cursor = currentCallMemory.length
              callEditorRef.current?.focus()
              callEditorRef.current?.setSelection(cursor, cursor)
            })
          }}
        >
          <span className="tool-item__name">Appel en cours</span>
          <span className="tool-item__meta">{currentCallPreview}</span>
        </button>
        {callModalHistoryItems.length ? <h3>Derniers appels</h3> : null}
        {callModalHistoryItems.map((item) => (
          <button
            className={`tool-item tool-item--stacked${selectedCallHistoryId === item.id ? ' is-active' : ''}`}
            type="button"
            key={item.id}
            onClick={() => {
              if (!currentCallMemoryLocked) {
                setCurrentCallMemory(callDraft)
                setCurrentCallMemoryLocked(true)
              }
              setCallDraft(normalizeTokenSpacing(item.content))
              setSelectedCallHistoryId(item.id)
              requestAnimationFrame(() => callEditorRef.current?.focus())
            }}
          >
            <span className="tool-item__name">{item.content.split(/\r?\n/)[0]?.trim() || 'Appel'}</span>
            <span className="tool-item__meta">{formatHistoryTimestamp(item.createdAt)}</span>
          </button>
        ))}
      </nav>
      <footer className="popup__actions">
        {onSendToTask ? (
          <button className="tool-btn" type="button" onClick={onSendToTask} title="Ajoute ces notes à la section Notes de la tâche">
            Ajouter à la tâche
          </button>
        ) : null}
        <button className={`tool-btn tool-btn--main${callCopied ? ' is-copied' : ''}`} type="button" onClick={() => void handleCopyCall()}>
          {callCopied ? 'Copié' : 'Copier'}
        </button>
      </footer>
    </div>
  )
}
