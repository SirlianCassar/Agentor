import { describe, expect, it } from 'vitest'
import {
  colorOf,
  formattedTextHtml,
  isFormatted,
  marksWithoutChars,
  remapMarks,
  setColor,
  toggleMark,
  type TextMark,
} from '../textMarks'

const bold = (start: number, end: number): TextMark => ({ start, end, type: 'bold' })

describe('mise en forme du mail', () => {
  it('pose le gras puis le retire sur la même sélection', () => {
    const text = 'Bonjour Madame'
    const on = toggleMark([], 'bold', 0, 7, text.length)
    expect(on).toEqual([bold(0, 7)])
    expect(isFormatted(on, 'bold', 0, 7)).toBe(true)
    expect(toggleMark(on, 'bold', 0, 7, text.length)).toEqual([])
  })

  it('fusionne deux plages qui se touchent et coupe celle dont on retire le milieu', () => {
    const merged = toggleMark([bold(0, 3)], 'bold', 3, 6, 10)
    expect(merged).toEqual([bold(0, 6)])
    expect(toggleMark(merged, 'bold', 2, 4, 10)).toEqual([bold(0, 2), bold(4, 6)])
  })

  it('ne garde qu’une couleur par caractère', () => {
    const red = setColor([], 0, 6, '#c62828', 10)
    const mixed = setColor(red, 3, 9, '#1565c0', 10)
    expect(mixed).toEqual([
      { start: 0, end: 3, type: 'color', color: '#c62828' },
      { start: 3, end: 9, type: 'color', color: '#1565c0' },
    ])
    expect(colorOf(mixed, 0, 3)).toBe('#c62828')
    expect(colorOf(mixed, 0, 6)).toBeNull()
    expect(setColor(mixed, 0, 10, null, 10)).toEqual([])
  })

  it('refuse une couleur qui n’est pas un code hexadécimal', () => {
    expect(setColor([], 0, 4, 'red;background:url(x)', 10)).toEqual([])
  })

  it('décale les plages quand on tape avant elles et les prolonge quand on tape au bout', () => {
    const before = 'Bonjour Madame'
    const marks = [bold(8, 14)]
    expect(remapMarks(marks, before, `Re: ${before}`)).toEqual([bold(12, 18)])
    expect(remapMarks(marks, before, `${before}s`)).toEqual([bold(8, 15)])
    expect(remapMarks(marks, before, `${before}\nSuite`)).toEqual([bold(8, 14)])
  })

  it('garde la mise en forme quand les balises sont remplies par le dossier', () => {
    const before = 'Bonjour [[Nom]],\nVotre [[Produit]] est garanti.'
    const after = 'Bonjour Dupont,\nVotre T300 RS est garanti.'
    const garanti = before.indexOf('garanti')
    const marks = [bold(garanti, garanti + 7)]
    const moved = remapMarks(marks, before, after)
    expect(after.slice(moved[0].start, moved[0].end)).toBe('garanti')
    const tag = before.indexOf('[[Produit]]')
    const onTag = remapMarks([bold(tag, tag + 11)], before, after)
    expect(after.slice(onTag[0].start, onTag[0].end)).toBe('T300 RS')
  })

  it('efface les plages quand le mail est vidé', () => {
    expect(remapMarks([bold(0, 4)], 'Test', '')).toEqual([])
  })

  it('suit les espaces de balise retirés à la copie', () => {
    const text = 'a\u200Bbc\u200Bd'
    expect(marksWithoutChars(text, [bold(2, 4)], (char) => char === '\u200B')).toEqual([bold(1, 3)])
  })

  it('écrit le HTML du mail', () => {
    const text = 'Bonjour,\nMerci <beaucoup>'
    const marks: TextMark[] = [
      bold(0, 7),
      { start: 9, end: 14, type: 'italic' },
      { start: 9, end: 14, type: 'underline' },
      { start: 15, end: 25, type: 'color', color: '#c62828' },
    ]
    expect(formattedTextHtml(text, marks)).toBe(
      '<strong>Bonjour</strong>,<br><em><u>Merci</u></em> <span style="color:#c62828">&lt;beaucoup&gt;</span>',
    )
  })
})
