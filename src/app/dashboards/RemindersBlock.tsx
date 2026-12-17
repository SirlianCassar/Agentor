// RQT reminders with their countdown.
import { UiIcon } from '../../components/UiIcon'
import type { AppSettings, RqtReminder } from '../../lib/types'

export interface RemindersBlockProps {
  formatReminderCountdown: (reminder: RqtReminder) => string
  openNewRqtReminder: () => void
  openRqtReminderEditor: (reminder: RqtReminder) => void
  reminderNow: number
  rqtReminders: RqtReminder[]
  updateSettings: (patch: Partial<AppSettings>) => void
}

export function RemindersBlock({
  formatReminderCountdown,
  openNewRqtReminder,
  openRqtReminderEditor,
  reminderNow,
  rqtReminders,
  updateSettings,
}: RemindersBlockProps) {
  const sorted = [...rqtReminders].sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  return (
    <div className="tool">
      <div className="tool__bar">
        <button className="tool-btn" type="button" onClick={openNewRqtReminder}>
          <UiIcon name="add" weight="bold" />
          Rappel
        </button>
      </div>
      {sorted.length ? (
        <ul className="reminder-list">
          {sorted.map((reminder) => {
            const expired = new Date(reminder.dueAt).getTime() <= reminderNow
            return (
              <li key={reminder.id} className={`reminder-row${expired ? ' is-expired' : ''}`}>
                <button
                  type="button"
                  className="reminder-row__main"
                  title={expired ? 'Relancer le rappel' : 'Changer le temps restant'}
                  onClick={() => openRqtReminderEditor(reminder)}
                >
                  <span className="reminder-row__rqt">RQT {reminder.rqt}</span>
                  <span className="reminder-row__time">{formatReminderCountdown(reminder)}</span>
                </button>
                <button
                  className="tool-icon-btn tool-icon-btn--danger"
                  type="button"
                  title="Supprimer"
                  aria-label={`Supprimer le rappel RQT ${reminder.rqt}`}
                  onClick={() => updateSettings({ rqtReminders: rqtReminders.filter((item) => item.id !== reminder.id) })}
                >
                  <UiIcon name="delete" weight="regular" />
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="tool-empty">Aucun rappel en attente.</p>
      )}
    </div>
  )
}
