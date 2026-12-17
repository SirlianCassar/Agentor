// Edge of a settings column: drag it to change the width, double-click for the
// default one. It sits inside the column it resizes.
import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { clampColumn, columnLimits, setColumnWidth, type SettingsColumn } from '../../lib/settingsColumns'

const KEY_STEP = 16

interface ColumnResizerProps {
  column: SettingsColumn
  label: string
  // A column on the right of the window is resized by its left edge.
  edge?: 'left' | 'right'
}

export function ColumnResizer({ column, label, edge = 'right' }: ColumnResizerProps) {
  const drag = useRef<{ x: number; width: number; scale: number; next: number } | null>(null)
  const [min, max] = columnLimits(column)

  const start = (event: PointerEvent<HTMLElement>) => {
    const parent = event.currentTarget.parentElement
    if (event.button !== 0 || !parent?.offsetWidth) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const width = parent.offsetWidth
    // The application is scaled by the zoom setting.
    drag.current = { x: event.clientX, width, scale: parent.getBoundingClientRect().width / width || 1, next: width }
  }
  const move = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current
    if (!current) return
    const distance = (event.clientX - current.x) / current.scale
    current.next = clampColumn(column, current.width + (edge === 'left' ? -distance : distance))
    setColumnWidth(column, current.next, false)
  }
  const stop = () => {
    const current = drag.current
    drag.current = null
    if (current && current.next !== current.width) setColumnWidth(column, current.next, true)
  }
  const resizeWithKeys = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === 'ArrowRight' ? KEY_STEP : event.key === 'ArrowLeft' ? -KEY_STEP : 0
    const width = event.currentTarget.parentElement?.offsetWidth
    if (!step || !width) return
    event.preventDefault()
    setColumnWidth(column, clampColumn(column, width + (edge === 'left' ? -step : step)), true)
  }

  return (
    <div
      className={`column-resizer column-resizer--${edge}`}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title="Glisser pour changer la largeur · Double-clic : largeur d’origine"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onDoubleClick={() => setColumnWidth(column, null, true)}
      onKeyDown={resizeWithKeys}
    />
  )
}
