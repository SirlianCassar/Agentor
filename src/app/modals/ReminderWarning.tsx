// Warning shown when RQT reminders have expired.
import type { Dispatch, SetStateAction } from 'react'
import type { RqtReminder } from '../../lib/types'

export interface ReminderWarningProps {
  expiredReminders: RqtReminder[]
  setExpiredReminders: Dispatch<SetStateAction<RqtReminder[] | null>>
}

export function ReminderWarning({
  expiredReminders,
  setExpiredReminders,
}: ReminderWarningProps) {
  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="reminder-warning-title">
        <h2 id="reminder-warning-title">{expiredReminders.length > 1 ? 'Rappels échus' : 'Rappel échu'}</h2>
        <ul className="dialog__list">{expiredReminders.map((reminder) => <li key={reminder.id}>RQT {reminder.rqt}</li>)}</ul>
        <div className="dialog__actions">
          <button className="tool-btn tool-btn--main" type="button" autoFocus onClick={() => setExpiredReminders(null)}>OK</button>
        </div>
      </div>
    </div>
  )
}
