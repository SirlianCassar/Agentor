/* A value of the case dragged onto a <TAG> of a text: the tag takes the value. */
import { parseTokens } from './utils'

// Sent to the editor (its `.editor` element) when a value is dropped on a tag.
export const TAG_DROP_EVENT = 'agentor:tag-drop'

export interface TagDropDetail {
  // Place of the tag among the tags of the text, in reading order.
  index: number
  value: string
}

export function replaceTagAt(text: string, index: number, value: string): { text: string; cursor: number } | null {
  const tag = parseTokens(text)
    .filter((token) => token.type === 'tag')
    .sort((a, b) => a.start - b.start)[index]
  if (!tag) return null
  return { text: `${text.slice(0, tag.start)}${value}${text.slice(tag.end)}`, cursor: tag.start + value.length }
}
