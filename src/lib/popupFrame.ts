/* Place and size of a popup inside the app. Pure geometry. */
export interface PopupSize {
  width: number
  height: number
}

export interface PopupFrame extends PopupSize {
  x: number
  y: number
}

const MIN: PopupSize = { width: 360, height: 260 }
const MARGIN = 8

const between = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max))

// Keeps the whole popup on screen, whatever the window became since.
export const clampFrame = (frame: PopupFrame, viewport: PopupSize): PopupFrame => {
  const width = between(frame.width, MIN.width, viewport.width - MARGIN * 2)
  const height = between(frame.height, MIN.height, viewport.height - MARGIN * 2)
  return {
    width,
    height,
    x: between(frame.x, MARGIN, viewport.width - width - MARGIN),
    y: between(frame.y, MARGIN, viewport.height - height - MARGIN),
  }
}

export const defaultFrame = (size: PopupSize, viewport: PopupSize): PopupFrame =>
  clampFrame({ ...size, x: (viewport.width - size.width) / 2, y: (viewport.height - size.height) / 2 }, viewport)

export const parseFrame = (raw: unknown): PopupFrame | null => {
  if (!raw || typeof raw !== 'object') return null
  const { x, y, width, height } = raw as Record<string, unknown>
  return [x, y, width, height].every((value) => Number.isFinite(value)) ? ({ x, y, width, height } as PopupFrame) : null
}
