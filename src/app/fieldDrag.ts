// Drags a value of the case bar onto a tag of the mail or the task. The tag
// under the pointer shows the value before it is dropped. Escape cancels.
import type { PointerEvent as ReactPointerEvent } from 'react'
import { TAG_DROP_EVENT, type TagDropDetail } from '../lib/tagDrop'

const START_DISTANCE = 5
const TAG_SELECTOR = '.app-shell .editor__highlight .token-wrap--tag'

interface DropTarget {
  editor: HTMLElement
  element: HTMLElement
  index: number
  rects: DOMRect[]
}

// Places of the tags as they are before any preview: the preview moves the
// text, and aiming at moving tags would make it flicker.
const findTargets = (): DropTarget[] => {
  const counts = new Map<HTMLElement, number>()
  const targets: DropTarget[] = []
  for (const element of document.querySelectorAll<HTMLElement>(TAG_SELECTOR)) {
    const editor = element.closest<HTMLElement>('.editor')
    if (!editor || editor.querySelector('.editor__input[readonly]')) continue
    const index = counts.get(editor) ?? 0
    counts.set(editor, index + 1)
    targets.push({ editor, element, index, rects: [...element.getClientRects()] })
  }
  return targets
}

const inside = (rect: DOMRect, x: number, y: number, margin = 0) =>
  x >= rect.left - margin && x <= rect.right + margin && y >= rect.top - margin && y <= rect.bottom + margin

export function startFieldDrag(event: ReactPointerEvent<HTMLElement>, value: string) {
  if (event.button !== 0 || !value) return
  const source = event.currentTarget
  const { clientX: startX, clientY: startY, pointerId } = event
  let ghost: HTMLElement | null = null
  let targets: DropTarget[] = []
  let current: DropTarget | null = null
  let original = ''

  const show = (target: DropTarget | null) => {
    if (target === current) return
    if (current) {
      current.element.innerHTML = original
      current.element.classList.remove('is-drop-preview')
    }
    current = target
    if (current) {
      original = current.element.innerHTML
      current.element.textContent = value
      current.element.classList.add('is-drop-preview')
    }
    ghost?.classList.toggle('is-over-tag', Boolean(current))
  }

  const begin = () => {
    ghost = document.createElement('div')
    ghost.className = 'field-drag-ghost'
    ghost.textContent = value
    document.body.append(ghost)
    document.body.classList.add('is-dragging-field')
    targets = findTargets()
  }

  const move = (pointer: PointerEvent) => {
    if (pointer.pointerId !== pointerId) return
    const { clientX: x, clientY: y } = pointer
    if (!ghost) {
      if (Math.hypot(x - startX, y - startY) < START_DISTANCE) return
      begin()
    }
    ghost!.style.transform = `translate(${x + 12}px, ${y + 14}px)`
    show(targets.find((target) => inside(target.editor.getBoundingClientRect(), x, y) && target.rects.some((rect) => inside(rect, x, y, 3))) ?? null)
  }

  const refresh = () => {
    if (!ghost) return
    show(null)
    targets = findTargets()
  }

  const finish = (drop: boolean) => {
    const target = current
    show(null)
    if (ghost) {
      ghost.remove()
      document.body.classList.remove('is-dragging-field')
      // The button must not take the end of the drag for a click (copy).
      const swallow = (click: MouseEvent) => {
        click.preventDefault()
        click.stopPropagation()
      }
      source.addEventListener('click', swallow, { capture: true, once: true })
      window.setTimeout(() => source.removeEventListener('click', swallow, { capture: true }), 0)
    }
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('blur', cancel)
    window.removeEventListener('scroll', refresh, true)
    window.removeEventListener('keydown', key, true)
    if (drop && target) {
      target.editor.dispatchEvent(new CustomEvent<TagDropDetail>(TAG_DROP_EVENT, { detail: { index: target.index, value } }))
    }
  }
  const up = (pointer: PointerEvent) => {
    if (pointer.pointerId === pointerId) finish(true)
  }
  const cancel = () => finish(false)
  const key = (press: KeyboardEvent) => {
    if (press.key !== 'Escape') return
    press.preventDefault()
    press.stopPropagation()
    finish(false)
  }

  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
  window.addEventListener('blur', cancel)
  window.addEventListener('scroll', refresh, true)
  window.addEventListener('keydown', key, true)
}
