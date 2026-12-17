// Quick links of the case bar: the five shipped with Agentor, whose name and
// address can be changed, then the ones the user added.
import { quickLinks } from './constants'
import type { AppSettings, CustomQuickLink } from './types'

export interface ResolvedQuickLink {
  id: string
  label: string
  // Empty for an added link: its letter is shown until the site's icon loads.
  icon: string
  url: string
}

// "www.site.com" typed without its protocol is still a web page.
export const quickLinkAddress = (url: string) => {
  const address = url.trim()
  return !address || /^(?:[a-z][a-z0-9+.-]*:\/\/|mailto:)/i.test(address) ? address : `https://${address}`
}

const siteName = (url: string) => {
  try {
    return new URL(quickLinkAddress(url)).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export const customQuickLinkLabel = (link: CustomQuickLink) => link.label.trim() || siteName(link.url) || 'Lien'

export const resolveQuickLinks = (
  settings: Partial<Pick<AppSettings, 'quickLinkUrls' | 'quickLinkLabels' | 'customQuickLinks'>>,
): ResolvedQuickLink[] => [
  ...quickLinks.map((link) => ({
    id: link.id,
    label: settings.quickLinkLabels?.[link.id]?.trim() || link.label,
    icon: link.icon,
    url: quickLinkAddress(settings.quickLinkUrls?.[link.id] || link.defaultUrl),
  })),
  // A line just added in the settings is not a button yet.
  ...(settings.customQuickLinks ?? [])
    .filter((link) => link.url.trim())
    .map((link) => ({ id: link.id, label: customQuickLinkLabel(link), icon: '', url: quickLinkAddress(link.url) })),
]

export const normalizeCustomQuickLinks = (value: unknown): CustomQuickLink[] => {
  if (!Array.isArray(value)) return []
  const ids = new Set<string>(quickLinks.map((link) => link.id))
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id || ids.has(item.id)) return []
    ids.add(item.id)
    return [
      {
        id: item.id,
        label: typeof item.label === 'string' ? item.label : '',
        url: typeof item.url === 'string' ? item.url : '',
      },
    ]
  })
}
