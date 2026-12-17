// Drags the title of a tool out of the bar: let go outside, the tool opens in
// its own window at that place. Let go over the bar, or Escape, changes nothing.
import type { PointerEvent as ReactPointerEvent } from 'react'

const START_DISTANCE = 6
// How far above or below the bar the pointer has to go.
const OUT_DISTANCE = 18

export function startToolDrag(event: ReactPointerEvent<HTMLElement>, title: string, onDrop: (screenX: number, screenY: number) => void) {
  if (event.button !== 0) return
  const source = event.currentTarget
  const bar = source.closest<HTMLElement>('.tools-drawer__bar')
  const { clientX: startX, clientY: startY, pointerId } = event
  let ghost: HTMLElement | null = null
  let out = false

  const move = (pointer: PointerEvent) => {
    if (pointer.pointerId !== pointerId) return
    const { clientX: x, clientY: y } = pointer
    if (!ghost) {
      if (Math.hypot(x - startX, y - startY) < START_DISTANCE) return
      source.setPointerCapture(pointerId)
      ghost = document.createElement('div')
      ghost.className = 'tool-drag-ghost'
      ghost.textContent = title
      document.body.append(ghost)
      document.body.classList.add('is-dragging-tool')
    }
    const rect = bar?.getBoundingClientRect()
    out = !rect || y < rect.top - OUT_DISTANCE || y > rect.bottom + OUT_DISTANCE || x < rect.left - OUT_DISTANCE || x > rect.right + OUT_DISTANCE
    ghost.classList.toggle('is-out', out)
    ghost.style.transform = `translate(${x + 10}px, ${y + 10}px)`
  }

  const finish = (pointer?: PointerEvent) => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('keydown', key, true)
    if (!ghost) return
    ghost.remove()
    document.body.classList.remove('is-dragging-tool')
    // The end of the drag is not a click on the title.
    const swallow = (click: MouseEvent) => {
      click.preventDefault()
      click.stopPropagation()
    }
    source.addEventListener('click', swallow, { capture: true, once: true })
    window.setTimeout(() => source.removeEventListener('click', swallow, { capture: true }), 0)
    if (pointer && out) onDrop(pointer.screenX, pointer.screenY)
  }
  const up = (pointer: PointerEvent) => {
    if (pointer.pointerId === pointerId) finish(pointer)
  }
  const cancel = () => finish()
  const key = (press: KeyboardEvent) => {
    if (press.key !== 'Escape' || !ghost) return
    press.preventDefault()
    press.stopPropagation()
    finish()
  }

  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
  window.addEventListener('keydown', key, true)
}
