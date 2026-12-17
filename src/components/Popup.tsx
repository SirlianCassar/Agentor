// Window inside the app, over the columns: moved by its title, resized from its
// corner, and left open while working in the mail. Its place is remembered.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { UiIcon } from './UiIcon'
import { clampFrame, defaultFrame, parseFrame, type PopupFrame, type PopupSize } from '../lib/popupFrame'

export interface PopupProps {
  // Name under which the place and size are kept.
  id: string
  title: string
  size: PopupSize
  // Shown before the title when the popup has a previous screen.
  onBack?: () => void
  front: boolean
  onFocus: () => void
  onClose: () => void
  children: ReactNode
}

const storageKey = (id: string) => `agentor:popup:${id}`

// The app root is scaled by the zoom setting: a pointer move on the screen is
// that much longer or shorter inside it.
const rootScale = () => Number(getComputedStyle(document.documentElement).getPropertyValue('--app-zoom')) || 1
const viewport = () => ({ width: window.innerWidth / rootScale(), height: window.innerHeight / rootScale() })

const readFrame = (id: string, size: PopupSize): PopupFrame => {
  try {
    const saved = parseFrame(JSON.parse(window.localStorage.getItem(storageKey(id)) ?? 'null'))
    if (saved) return clampFrame(saved, viewport())
  } catch {
    // Unreadable place: start from the default one.
  }
  return defaultFrame(size, viewport())
}

export function Popup({ id, title, size, onBack, front, onFocus, onClose, children }: PopupProps) {
  const [frame, setFrame] = useState<PopupFrame>(() => readFrame(id, size))
  const drag = useRef<{ mode: 'move' | 'resize'; x: number; y: number; from: PopupFrame } | null>(null)

  // Opened, or moved on to another screen: the keyboard goes there (Escape
  // closes it), unless a field inside already has the focus.
  const popupRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!popupRef.current?.contains(document.activeElement)) popupRef.current?.focus({ preventScroll: true })
  }, [title])

  useEffect(() => {
    const fit = () => setFrame((current) => clampFrame(current, viewport()))
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  const start = (mode: 'move' | 'resize') => (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { mode, x: event.clientX, y: event.clientY, from: frame }
  }
  const track = (event: ReactPointerEvent<HTMLElement>) => {
    const current = drag.current
    if (!current) return
    const dx = (event.clientX - current.x) / rootScale()
    const dy = (event.clientY - current.y) / rootScale()
    const { from } = current
    setFrame(
      clampFrame(
        current.mode === 'move'
          ? { ...from, x: from.x + dx, y: from.y + dy }
          : { ...from, width: from.width + dx, height: from.height + dy },
        viewport(),
      ),
    )
  }
  const stop = () => {
    if (!drag.current) return
    drag.current = null
    try {
      window.localStorage.setItem(storageKey(id), JSON.stringify(frame))
    } catch {
      // Not remembered: the popup opens at its default place next time.
    }
  }
  const handlers = { onPointerMove: track, onPointerUp: stop, onPointerCancel: stop }

  return (
    <section
      ref={popupRef}
      tabIndex={-1}
      className="popup"
      role="dialog"
      aria-label={title}
      style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height, zIndex: front ? 51 : 50 }}
      onPointerDownCapture={onFocus}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        event.stopPropagation()
        onClose()
      }}
    >
      <header className="popup__bar" onPointerDown={start('move')} {...handlers}>
        {onBack ? (
          <button type="button" className="popup__btn" title="Retour" aria-label="Retour" onClick={onBack}>
            <UiIcon name="caretRight" className="popup__back" weight="bold" />
          </button>
        ) : null}
        <h2 className="popup__title">{title}</h2>
        <button type="button" className="popup__btn" title="Fermer" aria-label={`Fermer ${title}`} onClick={onClose}>
          <UiIcon name="close" weight="bold" />
        </button>
      </header>
      <div className="popup__content">{children}</div>
      <div className="popup__resize" aria-hidden="true" onPointerDown={start('resize')} {...handlers} />
    </section>
  )
}
