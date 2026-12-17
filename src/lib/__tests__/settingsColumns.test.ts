import { describe, expect, it } from 'vitest'
import { clampColumn, parseColumnWidths } from '../settingsColumns'

describe('settings column widths', () => {
  it('reads the saved widths within their limits', () => {
    expect(parseColumnWidths('{"list":300,"rail":5,"side":"x","autre":10}')).toEqual({ list: 300, rail: 120 })
    expect(parseColumnWidths(null)).toEqual({})
    expect(parseColumnWidths('{')).toEqual({})
  })

  it('rounds and bounds a width', () => {
    expect(clampColumn('list', 300.6)).toBe(301)
    expect(clampColumn('list', 5000)).toBe(620)
  })
})
