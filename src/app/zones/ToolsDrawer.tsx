// Under the mail: the titles of the dashboards and, once raised, the one shown.
// The top edge sets the height; a title dragged out of the bar opens the
// dashboard in its own window.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { UiIcon } from '../../components/UiIcon'
import type { DashboardWindowKind } from '../../windows/windowLayout'
import { startToolDrag } from '../toolDrag'

export interface ToolTab {
  id: DashboardWindowKind
  title: string
  // Something to look at in this dashboard (a reminder that is due).
  alert?: boolean
  // Open in its own window.
  detached?: boolean
}

export interface ToolsDrawerProps {
  tabs: ToolTab[]
  // The dashboard shown; null when the drawer is lowered.
  current: DashboardWindowKind | null
  onSelect: (id: DashboardWindowKind) => void
  onToggle: () => void
  // Absent where a window cannot be opened (browser).
  onDetach?: (id: DashboardWindowKind, screenX: number, screenY: number) => void
  children: ReactNode
}

const HEIGHT_KEY = 'agentor:tools-height'
// Share of the column given to the dashboard. The mail always keeps its part.
const MIN_HEIGHT = 0.25
const MAX_HEIGHT = 0.72
const KEY_STEP = 0.04
const clampHeight = (value: number) => Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, value))

const readHeight = (): number | null => {
  try {
    const value = Number.parseFloat(window.localStorage.getItem(HEIGHT_KEY) ?? '')
    return Number.isFinite(value) ? clampHeight(value) : null
  } catch {
    return null
  }
}

const saveHeight = (value: number | null) => {
  try {
    if (value === null) window.localStorage.removeItem(HEIGHT_KEY)
    else window.localStorage.setItem(HEIGHT_KEY, value.toFixed(3))
  } catch {
    // Not remembered: half of the column next time.
  }
}

export function ToolsDrawer({ tabs, current, onSelect, onToggle, onDetach, children }: ToolsDrawerProps) {
  const toggleLabel = current ? 'Baisser les outils' : 'Lever les outils'
  // null: same height as the mail.
  const [height, setHeight] = useState<number | null>(readHeight)
  const drawerRef = useRef<HTMLElement | null>(null)
  const resizing = useRef(false)

  // A title out of the bar (narrow window) comes into view when its tool opens.
  const tabsRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (current) tabsRef.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [current])

  const shareOfColumn = (top: number) => {
    const column = drawerRef.current?.parentElement?.getBoundingClientRect()
    return column?.height ? clampHeight((column.bottom - top) / column.height) : null
  }
  const changeHeight = (value: number | null) => {
    setHeight(value)
    saveHeight(value)
  }
  const resize = (event: ReactPointerEvent<HTMLElement>) => {
    if (resizing.current) setHeight(shareOfColumn(event.clientY))
  }
  const stopResize = () => {
    if (!resizing.current) return
    resizing.current = false
    saveHeight(height)
  }
  const resizeWithKeys = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === 'ArrowUp' ? KEY_STEP : event.key === 'ArrowDown' ? -KEY_STEP : 0
    if (!step) return
    event.preventDefault()
    const now = height ?? shareOfColumn(drawerRef.current?.getBoundingClientRect().top ?? 0) ?? 0.5
    changeHeight(clampHeight(now + step))
  }

  return (
    <section
      ref={drawerRef}
      className={`tools-drawer${current ? ' is-raised' : ''}`}
      aria-label="Outils"
      style={current && height !== null ? { flex: `0 0 ${height * 100}%` } : undefined}
    >
      {current ? (
        <div
          className="tools-drawer__resize"
          role="separator"
          aria-orientation="horizontal"
          aria-label="Hauteur des outils"
          aria-valuenow={Math.round((height ?? 0.5) * 100)}
          aria-valuemin={MIN_HEIGHT * 100}
          aria-valuemax={MAX_HEIGHT * 100}
          tabIndex={0}
          title="Glisser pour changer la hauteur · Double-clic : moitié-moitié"
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.preventDefault()
            event.currentTarget.setPointerCapture(event.pointerId)
            resizing.current = true
          }}
          onPointerMove={resize}
          onPointerUp={stopResize}
          onPointerCancel={stopResize}
          onDoubleClick={() => changeHeight(null)}
          onKeyDown={resizeWithKeys}
        />
      ) : null}
      <div className="tools-drawer__bar">
        <nav ref={tabsRef} className="tools-drawer__tabs" aria-label="Choisir un outil" onWheel={(event) => { event.currentTarget.scrollLeft += event.deltaY }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tools-tab${tab.id === current ? ' is-active' : ''}${tab.detached ? ' is-detached' : ''}`}
              aria-pressed={tab.id === current}
              title={
                tab.detached
                  ? `${tab.title} est ouvert dans sa fenêtre : cliquer pour l’afficher`
                  : onDetach
                    ? `${tab.title} · Glisser hors de la barre pour l’ouvrir dans une fenêtre`
                    : tab.title
              }
              onPointerDown={(event) => {
                if (onDetach && !tab.detached) startToolDrag(event, tab.title, (x, y) => onDetach(tab.id, x, y))
              }}
              onClick={() => onSelect(tab.id)}
            >
              <span>{tab.title}</span>
              {tab.alert ? <span className="tools-tab__alert" role="img" aria-label="Rappel échu" /> : null}
              {tab.detached ? <UiIcon name="detach" weight="bold" /> : null}
            </button>
          ))}
        </nav>
        <button type="button" className="tools-drawer__toggle" title={toggleLabel} aria-label={toggleLabel} aria-expanded={Boolean(current)} onClick={onToggle}>
          <UiIcon name="caretDown" />
        </button>
      </div>
      {current ? (
        <div className="tools-drawer__body">
          <div className="tools-drawer__content">{children}</div>
        </div>
      ) : null}
    </section>
  )
}
