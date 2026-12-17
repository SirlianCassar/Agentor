// Address of the icon of a link's site, null when the link is not a web page.
// It is asked to the site itself, never to a third party that would learn the
// address, and without the path of the link.
export function siteIconUrl(url: string): string | null {
  try {
    const { protocol, origin } = new URL(url.trim())
    return protocol === 'https:' || protocol === 'http:' ? `${origin}/favicon.ico` : null
  } catch {
    // Not an address yet (being typed in the settings).
    return null
  }
}
