// New RQT reminder.
import type { Dispatch, SetStateAction } from 'react'
import { reminderDurationOptions } from '../appShared'

export interface ReminderModalProps {
  addRqtReminder: () => void
  editingReminderExpired: boolean
  editingReminderId: string | null
  reminderDurationDraft: 1 | 0.25 | 24 | 48
  reminderRqtDraft: string
  setEditingReminderId: Dispatch<SetStateAction<string | null>>
  setReminderDurationDraft: Dispatch<SetStateAction<1 | 0.25 | 24 | 48>>
  setReminderModalOpen: Dispatch<SetStateAction<boolean>>
  setReminderRqtDraft: Dispatch<SetStateAction<string>>
}

export function ReminderModal({
  addRqtReminder,
  editingReminderExpired,
  editingReminderId,
  reminderDurationDraft,
  reminderRqtDraft,
  setEditingReminderId,
  setReminderDurationDraft,
  setReminderModalOpen,
  setReminderRqtDraft,
}: ReminderModalProps) {
  const close = () => {
    setReminderModalOpen(false)
    setEditingReminderId(null)
  }
  return (
    <div className="dialog-backdrop" onMouseDown={close}>
      <form
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminder-title"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          close()
        }}
        onSubmit={(event) => {
          event.preventDefault()
          addRqtReminder()
        }}
      >
        <h2 id="reminder-title">{editingReminderId ? 'Modifier le rappel' : 'Nouveau rappel'}</h2>
        <label className="dialog__field">
          <span>Numéro de RQT</span>
          <input className="tool-input" autoFocus value={reminderRqtDraft} onChange={(event) => setReminderRqtDraft(event.target.value)} placeholder="123456" />
        </label>
        <div className="dialog__field">
          <span>Dans</span>
          <div className="tool-switch" role="group" aria-label="Délai">
            {reminderDurationOptions.map((hours) => (
              <button type="button" key={hours} aria-pressed={reminderDurationDraft === hours} onClick={() => setReminderDurationDraft(hours)}>
                {hours === 0.25 ? '15 min' : `${hours} h`}
              </button>
            ))}
          </div>
        </div>
        <div className="dialog__actions">
          <button className="tool-btn" type="button" onClick={close}>Annuler</button>
          <button className="tool-btn tool-btn--main" type="submit">
            {editingReminderId ? (editingReminderExpired ? 'Relancer' : 'Modifier') : 'Créer'}
          </button>
        </div>
      </form>
    </div>
  )
}
