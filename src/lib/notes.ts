/* Notes dashboard: what to show for a note, a link or a text to copy. */
import type { DashboardNewsItem, DashboardNoteKind } from './types'

export const isNoteKind = (value: unknown): value is DashboardNoteKind => value === 'note' || value === 'link' || value === 'copy'

// An address typed without its scheme (« exemple.fr/page ») is a web page.
export const withScheme = (url: string) => {
  const value = url.trim()
  return !value || /^(https?:\/\/|mailto:)/i.test(value) ? value : `https://${value}`
}

export const linkHost = (url: string) => {
  if (/^mailto:/i.test(url)) return url.slice(7).split('?')[0]
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

// The name given, else the site of a link or the first line of a text.
export const noteTitle = ({ title, content, kind }: DashboardNewsItem) =>
  title.trim() || (kind === 'link' ? linkHost(content) : content.split(/\r?\n/).find((line) => line.trim())?.trim()) || 'Sans titre'
