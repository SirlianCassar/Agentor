/* Mise en forme du mail : gras, italique, souligné et couleur, gardés en
   plages à côté du texte brut. Le texte reste celui du textarea (balises,
   sélecteurs, curseur) ; les plages suivent ses modifications et donnent le
   HTML copié. */
import { escapeHtml } from './utils'

export type TextMarkType = 'bold' | 'italic' | 'underline' | 'color'

export interface TextMark {
  start: number
  end: number
  type: TextMarkType
  // Couleur du mail, pour le type 'color'.
  color?: string
}

export interface TextColorOption {
  label: string
  // Couleur écrite dans le mail (fond blanc).
  value: string
  // Couleur affichée dans l'éditeur sombre.
  display: string
}

export const TEXT_COLORS: TextColorOption[] = [
  { label: 'Rouge', value: '#c62828', display: '#ff7a7a' },
  { label: 'Orange', value: '#e65100', display: '#ffab5e' },
  { label: 'Vert', value: '#2e7d32', display: '#74d98a' },
  { label: 'Bleu', value: '#1565c0', display: '#7cc0ff' },
  { label: 'Violet', value: '#6a1b9a', display: '#c9a2ff' },
  { label: 'Gris', value: '#616161', display: '#a9b0bb' },
]

const MARK_TYPES: TextMarkType[] = ['bold', 'italic', 'underline', 'color']
const SAFE_COLOR = /^#[0-9a-f]{6}$/i

export const isSafeColor = (color: unknown): color is string =>
  typeof color === 'string' && SAFE_COLOR.test(color)

export const displayColor = (color: string) =>
  TEXT_COLORS.find((option) => option.value.toLowerCase() === color.toLowerCase())?.display ?? color

const sameFormat = (a: TextMark, b: TextMark) =>
  a.type === b.type && (a.type !== 'color' || a.color?.toLowerCase() === b.color?.toLowerCase())

// Plages bornées au texte, sans vide, triées ; celles du même format qui se
// touchent sont fusionnées. Pour la couleur, la dernière posée l'emporte.
export function normalizeMarks(marks: unknown, length: number): TextMark[] {
  if (!Array.isArray(marks)) return []
  const valid: TextMark[] = []
  for (const raw of marks) {
    if (!raw || typeof raw !== 'object') continue
    const { start, end, type, color } = raw as Partial<TextMark>
    if (!MARK_TYPES.includes(type as TextMarkType)) continue
    if (typeof start !== 'number' || typeof end !== 'number') continue
    const s = Math.max(0, Math.min(Math.floor(start), length))
    const e = Math.max(0, Math.min(Math.floor(end), length))
    if (e <= s) continue
    if (type === 'color') {
      if (!isSafeColor(color)) continue
      valid.push({ start: s, end: e, type, color })
    } else {
      valid.push({ start: s, end: e, type: type as TextMarkType })
    }
  }

  const result: TextMark[] = []
  for (const type of MARK_TYPES) {
    let ofType = valid.filter((mark) => mark.type === type)
    if (type === 'color') {
      // Une seule couleur par caractère : chaque plage efface ce qu'elle recouvre.
      let layered: TextMark[] = []
      for (const mark of ofType) layered = [...subtract(layered, mark.start, mark.end), mark]
      ofType = layered
    }
    ofType.sort((a, b) => a.start - b.start || a.end - b.end)
    const merged: TextMark[] = []
    for (const mark of ofType) {
      const last = merged[merged.length - 1]
      if (last && sameFormat(last, mark) && mark.start <= last.end) {
        last.end = Math.max(last.end, mark.end)
      } else {
        merged.push({ ...mark })
      }
    }
    result.push(...merged)
  }
  return result.sort((a, b) => a.start - b.start || MARK_TYPES.indexOf(a.type) - MARK_TYPES.indexOf(b.type))
}

function subtract(marks: TextMark[], start: number, end: number): TextMark[] {
  const result: TextMark[] = []
  for (const mark of marks) {
    if (mark.end <= start || mark.start >= end) {
      result.push(mark)
      continue
    }
    if (mark.start < start) result.push({ ...mark, end: start })
    if (mark.end > end) result.push({ ...mark, start: end })
  }
  return result
}

export function isFormatted(marks: TextMark[], type: TextMarkType, start: number, end: number) {
  if (end <= start) return false
  let cursor = start
  const ofType = marks
    .filter((mark) => mark.type === type && mark.end > start && mark.start < end)
    .sort((a, b) => a.start - b.start)
  for (const mark of ofType) {
    if (mark.start > cursor) return false
    cursor = Math.max(cursor, mark.end)
    if (cursor >= end) return true
  }
  return cursor >= end
}

// Couleur commune à toute la sélection, sinon null.
export function colorOf(marks: TextMark[], start: number, end: number): string | null {
  if (end <= start) return null
  const covering = marks.filter((mark) => mark.type === 'color' && mark.end > start && mark.start < end)
  const first = covering[0]?.color
  if (!first || covering.some((mark) => mark.color?.toLowerCase() !== first.toLowerCase())) return null
  return isFormatted(covering, 'color', start, end) ? first : null
}

// Gras, italique ou souligné : retiré si toute la sélection l'a déjà, posé sinon.
export function toggleMark(
  marks: TextMark[],
  type: Exclude<TextMarkType, 'color'>,
  start: number,
  end: number,
  length: number,
): TextMark[] {
  if (end <= start) return marks
  const others = marks.filter((mark) => mark.type !== type)
  const ofType = marks.filter((mark) => mark.type === type)
  const next = isFormatted(marks, type, start, end)
    ? subtract(ofType, start, end)
    : [...ofType, { start, end, type }]
  return normalizeMarks([...others, ...next], length)
}

// Pose une couleur sur la sélection, ou la retire avec null.
export function setColor(
  marks: TextMark[],
  start: number,
  end: number,
  color: string | null,
  length: number,
): TextMark[] {
  if (end <= start) return marks
  const others = marks.filter((mark) => mark.type !== 'color')
  const colors = subtract(
    marks.filter((mark) => mark.type === 'color'),
    start,
    end,
  )
  if (color && isSafeColor(color)) colors.push({ start, end, type: 'color', color })
  return normalizeMarks([...others, ...colors], length)
}

/* Suivi des modifications du texte. Les parties communes au début et à la fin
   sont gardées telles quelles ; le milieu est comparé mot à mot, ce qui garde
   la mise en forme hors des balises remplacées par les valeurs du dossier. */

interface DiffOp {
  equal: boolean
  aStart: number
  aEnd: number
  bStart: number
  bEnd: number
}

const LCS_LIMIT = 400_000
const WORD_PATTERN = /\s+|[\p{L}\p{N}_]+|[\s\S]/gu

const splitWords = (text: string) => text.match(WORD_PATTERN) ?? []

function diffText(before: string, after: string): DiffOp[] {
  const maxPrefix = Math.min(before.length, after.length)
  let prefix = 0
  while (prefix < maxPrefix && before[prefix] === after[prefix]) prefix += 1
  let suffix = 0
  while (
    suffix < maxPrefix - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix += 1
  }

  const ops: DiffOp[] = []
  if (prefix) ops.push({ equal: true, aStart: 0, aEnd: prefix, bStart: 0, bEnd: prefix })

  const aMid = before.slice(prefix, before.length - suffix)
  const bMid = after.slice(prefix, after.length - suffix)
  ops.push(...diffMiddle(aMid, bMid, prefix, prefix))

  if (suffix) {
    ops.push({
      equal: true,
      aStart: before.length - suffix,
      aEnd: before.length,
      bStart: after.length - suffix,
      bEnd: after.length,
    })
  }
  return ops
}

function diffMiddle(a: string, b: string, aOffset: number, bOffset: number): DiffOp[] {
  const whole: DiffOp = {
    equal: false,
    aStart: aOffset,
    aEnd: aOffset + a.length,
    bStart: bOffset,
    bEnd: bOffset + b.length,
  }
  if (!a.length && !b.length) return []
  if (!a.length || !b.length) return [whole]

  const aWords = splitWords(a)
  const bWords = splitWords(b)
  const n = aWords.length
  const m = bWords.length
  if (n * m > LCS_LIMIT) return [whole]

  // Longueur de la plus longue sous-suite commune, depuis la fin.
  const table = new Uint32Array((n + 1) * (m + 1))
  const at = (i: number, j: number) => i * (m + 1) + j
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[at(i, j)] =
        aWords[i] === bWords[j]
          ? table[at(i + 1, j + 1)] + 1
          : Math.max(table[at(i + 1, j)], table[at(i, j + 1)])
    }
  }

  const ops: DiffOp[] = []
  const push = (equal: boolean, aLength: number, bLength: number, aPos: number, bPos: number) => {
    const last = ops[ops.length - 1]
    if (last && last.equal === equal) {
      last.aEnd += aLength
      last.bEnd += bLength
      return
    }
    ops.push({ equal, aStart: aPos, aEnd: aPos + aLength, bStart: bPos, bEnd: bPos + bLength })
  }

  let i = 0
  let j = 0
  let aPos = aOffset
  let bPos = bOffset
  while (i < n || j < m) {
    if (i < n && j < m && aWords[i] === bWords[j]) {
      push(true, aWords[i].length, bWords[j].length, aPos, bPos)
      aPos += aWords[i].length
      bPos += bWords[j].length
      i += 1
      j += 1
    } else if (j < m && (i >= n || table[at(i, j + 1)] >= table[at(i + 1, j)])) {
      push(false, 0, bWords[j].length, aPos, bPos)
      bPos += bWords[j].length
      j += 1
    } else {
      push(false, aWords[i].length, 0, aPos, bPos)
      aPos += aWords[i].length
      i += 1
    }
  }
  return ops
}

function mapPosition(ops: DiffOp[], after: string, pos: number, edge: 'start' | 'end') {
  for (const op of ops) {
    if (op.equal || pos < op.aStart || pos > op.aEnd) continue
    if (op.aStart === op.aEnd) {
      // Insertion : le texte tapé au bout d'une plage la prolonge, sauf un
      // retour à la ligne ; celui tapé avant son début reste hors de la plage.
      if (edge === 'start') return op.bEnd
      return after[op.bStart] === '\n' ? op.bStart : op.bEnd
    }
    if (pos === op.aStart) return op.bStart
    if (pos === op.aEnd) return op.bEnd
    return edge === 'start' ? op.bEnd : op.bStart
  }
  for (const op of ops) {
    if (op.equal && pos >= op.aStart && pos <= op.aEnd) return op.bStart + (pos - op.aStart)
  }
  return Math.min(pos, after.length)
}

export function remapMarks(marks: TextMark[] | undefined, before: string, after: string): TextMark[] {
  if (!marks?.length) return []
  if (before === after) return marks
  if (!after.length) return []
  const ops = diffText(before, after)
  const moved = marks.map((mark) => ({
    ...mark,
    start: mapPosition(ops, after, mark.start, 'start'),
    end: mapPosition(ops, after, mark.end, 'end'),
  }))
  return normalizeMarks(moved, after.length)
}

export const sameMarks = (a: TextMark[] | undefined, b: TextMark[] | undefined) => {
  const left = a ?? []
  const right = b ?? []
  return (
    left.length === right.length &&
    left.every(
      (mark, index) =>
        mark.start === right[index].start &&
        mark.end === right[index].end &&
        mark.type === right[index].type &&
        mark.color === right[index].color,
    )
  )
}

export interface FormatRun {
  start: number
  end: number
  bold: boolean
  italic: boolean
  underline: boolean
  color: string | null
}

// Découpe le texte en morceaux de mise en forme uniforme. `snap` peut repousser
// une limite hors d'une balise, qui ne se coupe pas.
export function formatRuns(
  length: number,
  marks: TextMark[],
  snap: (position: number) => number = (position) => position,
): FormatRun[] {
  const cuts = new Set<number>([0, length])
  for (const mark of marks) {
    cuts.add(snap(Math.min(mark.start, length)))
    cuts.add(snap(Math.min(mark.end, length)))
  }
  const sorted = [...cuts].filter((cut) => cut >= 0 && cut <= length).sort((a, b) => a - b)
  const runs: FormatRun[] = []
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const start = sorted[index]
    const end = sorted[index + 1]
    if (end <= start) continue
    const covers = (mark: TextMark) => mark.start <= start && mark.end > start
    const color = marks.find((mark) => mark.type === 'color' && covers(mark))?.color ?? null
    runs.push({
      start,
      end,
      bold: marks.some((mark) => mark.type === 'bold' && covers(mark)),
      italic: marks.some((mark) => mark.type === 'italic' && covers(mark)),
      underline: marks.some((mark) => mark.type === 'underline' && covers(mark)),
      color,
    })
  }
  return runs
}

// Plages du texte une fois des caractères retirés (espaces de balise à la copie).
export function marksWithoutChars(
  text: string,
  marks: TextMark[],
  isRemoved: (char: string) => boolean,
): TextMark[] {
  if (!marks.length) return []
  const positions = new Array<number>(text.length + 1)
  let kept = 0
  for (let index = 0; index < text.length; index += 1) {
    positions[index] = kept
    if (!isRemoved(text[index])) kept += 1
  }
  positions[text.length] = kept
  return normalizeMarks(
    marks.map((mark) => ({
      ...mark,
      start: positions[Math.min(mark.start, text.length)],
      end: positions[Math.min(mark.end, text.length)],
    })),
    kept,
  )
}

// HTML du mail mis en forme ; les retours à la ligne deviennent des <br>.
export function formattedTextHtml(text: string, marks: TextMark[]): string {
  const lines = (value: string) => escapeHtml(value).replace(/\r?\n/g, '<br>')
  const normalized = normalizeMarks(marks, text.length)
  if (!normalized.length) return lines(text)
  return formatRuns(text.length, normalized)
    .map((run) => {
      let html = lines(text.slice(run.start, run.end))
      if (run.underline) html = `<u>${html}</u>`
      if (run.italic) html = `<em>${html}</em>`
      if (run.bold) html = `<strong>${html}</strong>`
      if (run.color && isSafeColor(run.color)) html = `<span style="color:${run.color}">${html}</span>`
      return html
    })
    .join('')
}
