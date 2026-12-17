// The « ? » beside the title of a settings page.
import { useEffect, useRef, useState } from 'react'
import { settingsHelp } from '../../lib/settingsHelp'
import type { SettingsTab } from '../../lib/settingsNavigation'

export function SettingsHelp({ tab, title }: { tab: SettingsTab; title: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const outside = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    // Escape closes the help, not the settings behind it.
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
    }
    window.addEventListener('mousedown', outside, true)
    window.addEventListener('keydown', key, true)
    return () => {
      window.removeEventListener('mousedown', outside, true)
      window.removeEventListener('keydown', key, true)
    }
  }, [open])

  const { purpose, points } = settingsHelp[tab]
  return (
    <div className="settings-help" ref={ref}>
      <button
        type="button"
        className={`settings-help__toggle${open ? ' is-open' : ''}`}
        title="À quoi sert cette page ?"
        aria-label={`Aide : ${title}`}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        ?
      </button>
      {open ? (
        <div className="settings-help__panel" role="note">
          <p>{purpose}</p>
          <ul>
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
