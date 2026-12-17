// Drags a tag, a selector or an addition into a text of the settings. The text
// shows the result under the pointer before the drop. Escape cancels.
import type { PointerEvent as ReactPointerEvent } from 'react'
import { placeToken, type DroppedToken, type TokenPlacement } from '../lib/tokenDrop'

type TextField = HTMLInputElement | HTMLTextAreaElement

const START_DISTANCE = 4
const SCROLL_EDGE = 28
const SCROLL_STEP = 9
const FIELD_SELECTOR = '[data-token-field]'

// What the copy of the field needs to wrap its text at the same places.
const COPIED_STYLES = [
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'textIndent', 'tabSize',
] as const

const offsetAt = (field: TextField, x: number, y: number) => {
  const position = document.caretPositionFromPoint(x, y)
  return position?.offsetNode === field ? position.offset : field.value.length
}

// Goes through the browser's own editing: React gets its change, undo works.
function insertToken(field: TextField, token: DroppedToken, { at, before, after }: TokenPlacement) {
  field.focus({ preventScroll: true })
  field.setSelectionRange(at, at)
  document.execCommand('insertText', false, `${before}${token.text}${after}`)
  requestAnimationFrame(() => {
    const start = field.value.indexOf(token.inner, at)
    if (start !== -1) field.setSelectionRange(start, start + token.inner.length)
  })
}

// Keyboard: at the cursor of the field used last.
export function insertTokenAtCursor(field: TextField, token: DroppedToken) {
  insertToken(field, token, placeToken(field.value, field.selectionStart ?? field.value.length, token))
}

// The field's text with the token in it, laid over the field.
function createPreview(field: TextField) {
  const preview = document.createElement('div')
  const style = getComputedStyle(field)
  for (const name of COPIED_STYLES) preview.style[name] = style[name]
  const multiline = field instanceof HTMLTextAreaElement
  preview.className = `token-drop-preview${multiline ? '' : ' is-single-line'}`
  preview.style.left = `${field.offsetLeft}px`
  preview.style.top = `${field.offsetTop}px`
  // The scrollbar of the field takes its place out of the text.
  preview.style.width = `${field.clientWidth + Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.borderRightWidth)}px`
  preview.style.height = `${field.offsetHeight}px`
  field.offsetParent?.append(preview)
  field.classList.add('is-token-target')
  return preview
}

export function startTokenDrag(event: ReactPointerEvent<HTMLElement>, token: DroppedToken) {
  if (event.button !== 0) return
  const { clientX: startX, clientY: startY, pointerId } = event
  let x = startX
  let y = startY
  let ghost: HTMLElement | null = null
  let preview: HTMLElement | null = null
  let field: TextField | null = null
  let placement: TokenPlacement | null = null
  let frame = 0

  const clearPreview = () => {
    preview?.remove()
    field?.classList.remove('is-token-target')
    preview = null
    field = null
    placement = null
  }

  const show = () => {
    const target = document.elementFromPoint(x, y)?.closest<TextField>(FIELD_SELECTOR) ?? null
    if (target !== field) {
      clearPreview()
      if (target) {
        field = target
        preview = createPreview(target)
      }
    }
    ghost?.classList.toggle('is-over-field', Boolean(field))
    if (!field || !preview) return
    const next = placeToken(field.value, offsetAt(field, x, y), token)
    if (next.at !== placement?.at) {
      placement = next
      const mark = document.createElement('span')
      mark.className = `token-drop-preview__token is-${token.kind}`
      mark.textContent = token.text
      preview.replaceChildren(field.value.slice(0, next.at) + next.before, mark, `${next.after}${field.value.slice(next.at)}\n`)
    }
    preview.scrollTop = field.scrollTop
    preview.scrollLeft = field.scrollLeft
  }

  // Close to the top or the bottom of a list that scrolls, it scrolls.
  const tick = () => {
    for (let node = document.elementFromPoint(x, y); node; node = node.parentElement) {
      if (node.scrollHeight <= node.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(node).overflowY)) continue
      const rect = node.getBoundingClientRect()
      const step = y < rect.top + SCROLL_EDGE ? -SCROLL_STEP : y > rect.bottom - SCROLL_EDGE ? SCROLL_STEP : 0
      const before = node.scrollTop
      if (step) node.scrollTop += step
      if (node.scrollTop === before) continue
      show()
      break
    }
    frame = requestAnimationFrame(tick)
  }

  const move = (pointer: PointerEvent) => {
    if (pointer.pointerId !== pointerId) return
    x = pointer.clientX
    y = pointer.clientY
    if (!ghost) {
      if (Math.hypot(x - startX, y - startY) < START_DISTANCE) return
      ghost = document.createElement('div')
      ghost.className = `field-drag-ghost token-drag-ghost is-${token.kind}`
      ghost.textContent = token.text
      document.body.append(ghost)
      document.body.classList.add('is-dragging-field')
      frame = requestAnimationFrame(tick)
    }
    ghost.style.transform = `translate(${x + 12}px, ${y + 14}px)`
    show()
  }

  const finish = (drop: boolean) => {
    const target = field
    const place = placement
    cancelAnimationFrame(frame)
    clearPreview()
    ghost?.remove()
    document.body.classList.remove('is-dragging-field')
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('blur', cancel)
    window.removeEventListener('scroll', show, true)
    window.removeEventListener('keydown', key, true)
    if (drop && target && place) insertToken(target, token, place)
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
  window.addEventListener('scroll', show, true)
  window.addEventListener('keydown', key, true)
}
