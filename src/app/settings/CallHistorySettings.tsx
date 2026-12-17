// Settings › Historique d’appel.
import { formatHistoryTimestamp } from '../../lib/formatting'
import type { HistoryItem } from '../../lib/types'

export interface CallHistorySettingsProps {
  callHistoryCopiedId: string | null
  handleCopyHistoryCall: (id: string, content: string) => Promise<void>
  recentCallHistory: HistoryItem[]
}

export function CallHistorySettings({
  callHistoryCopiedId,
  handleCopyHistoryCall,
  recentCallHistory,
}: CallHistorySettingsProps) {
  if (!recentCallHistory.length) return <p className="empty-state">Aucun appel enregistré.</p>
  return (
    <div className="settings-form">
      {recentCallHistory.map((item) => (
        <article className="call-entry" key={item.id}>
          <header>
            <time>{formatHistoryTimestamp(item.createdAt)}</time>
            <button className="btn btn--ghost" type="button" onClick={() => void handleCopyHistoryCall(item.id, item.content)}>
              {callHistoryCopiedId === item.id ? 'Copié' : 'Copier'}
            </button>
          </header>
          <p>{item.content}</p>
        </article>
      ))}
    </div>
  )
}
