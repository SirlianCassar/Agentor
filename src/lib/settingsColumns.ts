// Widths of the settings columns, kept from one page and one session to the
// next. The stylesheet holds the default widths.
export type SettingsColumn = 'nav' | 'rail' | 'list' | 'contents' | 'side'

const STORAGE_KEY = 'agentor:settingsColumns'
const limits: Record<SettingsColumn, [number, number]> = {
  nav: [160, 320],
  rail: [120, 340],
  list: [180, 620],
  contents: [260, 900],
  side: [240, 900],
}

type Widths = Partial<Record<SettingsColumn, number>>

export const clampColumn = (column: SettingsColumn, width: number) =>
  Math.round(Math.min(limits[column][1], Math.max(limits[column][0], width)))

export const columnLimits = (column: SettingsColumn) => limits[column]

export function parseColumnWidths(raw: string | null): Widths {
  try {
    const source = JSON.parse(raw ?? 'null') as Record<string, unknown> | null
    const widths: Widths = {}
    for (const column of Object.keys(limits) as SettingsColumn[]) {
      const width = source?.[column]
      if (typeof width === 'number' && Number.isFinite(width)) widths[column] = clampColumn(column, width)
    }
    return widths
  } catch {
    return {}
  }
}

const readWidths = () => {
  try {
    return parseColumnWidths(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return {}
  }
}

const apply = (column: SettingsColumn, width: number | null) => {
  const { style } = document.documentElement
  if (width === null) style.removeProperty(`--settings-${column}`)
  else style.setProperty(`--settings-${column}`, `${width}px`)
}

export function restoreColumnWidths() {
  for (const [column, width] of Object.entries(readWidths())) apply(column as SettingsColumn, width)
}

// null: back to the default width.
export function setColumnWidth(column: SettingsColumn, width: number | null, keep: boolean) {
  apply(column, width)
  if (!keep) return
  const widths = readWidths()
  if (width === null) delete widths[column]
  else widths[column] = width
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(widths))
  } catch {
    // Not remembered: the default width next time.
  }
}
