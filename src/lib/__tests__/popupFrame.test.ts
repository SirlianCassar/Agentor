import { describe, expect, it } from 'vitest'
import { clampFrame, defaultFrame, parseFrame } from '../popupFrame'

const viewport = { width: 1200, height: 800 }

describe('popup frame', () => {
  it('opens in the middle of the window', () => {
    expect(defaultFrame({ width: 600, height: 400 }, viewport)).toEqual({ x: 300, y: 200, width: 600, height: 400 })
  })

  it('comes back on screen when the window got smaller', () => {
    expect(clampFrame({ x: 1500, y: -40, width: 600, height: 2000 }, viewport)).toEqual({ x: 592, y: 8, width: 600, height: 784 })
  })

  it('does not shrink below a usable size', () => {
    expect(clampFrame({ x: 10, y: 10, width: 20, height: 20 }, viewport)).toMatchObject({ width: 360, height: 260 })
  })

  it('refuses a damaged place', () => {
    expect(parseFrame(null)).toBeNull()
    expect(parseFrame({ x: 1, y: 2, width: 'a', height: 4 })).toBeNull()
  })
})
