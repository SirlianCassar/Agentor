/* A tag, a selector or an addition placed in a text of the settings. */
import { parseTokens } from './utils'

export type DroppedTokenKind = 'tag' | 'selector' | 'addition'

export interface DroppedToken {
  kind: DroppedTokenKind
  label: string
  text: string
  // Part to type over once it is in the text.
  inner: string
}

export const droppedTokens: DroppedToken[] = [
  { kind: 'tag', label: 'Tag', text: '<TAG>', inner: 'TAG' },
  { kind: 'selector', label: 'Sélecteur', text: '[Option1/Option2]', inner: 'Option1/Option2' },
  { kind: 'addition', label: 'Ajout', text: '§texte§', inner: 'texte' },
]

const WORD = /[\p{L}\p{N}'’_]/u

// Nearest place that cuts neither a word nor another token. A tag or a
// selector may go inside an addition: its text is free.
function nearestGap(text: string, offset: number, kind: DroppedTokenKind) {
  const around = parseTokens(text)
    .filter((token) => offset > token.start && offset < token.end && (token.type !== 'addition' || kind === 'addition'))
    .sort((a, b) => a.start - b.start)[0]
  if (around) return offset - around.start < around.end - offset ? around.start : around.end
  let start = offset
  let end = offset
  while (start > 0 && WORD.test(text[start - 1])) start -= 1
  while (end < text.length && WORD.test(text[end])) end += 1
  if (start === offset || end === offset) return offset
  return offset - start < end - offset ? start : end
}

export interface TokenPlacement {
  at: number
  // What is added: the token, with a space on the sides that touch a word.
  before: string
  after: string
}

export function placeToken(text: string, offset: number, token: DroppedToken): TokenPlacement {
  const at = nearestGap(text, Math.min(Math.max(offset, 0), text.length), token.kind)
  const previous = text[at - 1] ?? ''
  // « § » opens an addition, then closes it.
  const closesAddition = previous === '§' && text.slice(0, at).split('§').length % 2 === 1
  return {
    at,
    before: closesAddition || /[\p{L}\p{N},;:.!?)\]>]/u.test(previous) ? ' ' : '',
    after: /[\p{L}\p{N}(<[]/u.test(text[at] ?? '') ? ' ' : '',
  }
}
