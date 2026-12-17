// Icon of a quick link: the icon shipped with Agentor, replaced by the site's
// own one once it has loaded. Its letter without a link or without any icon.
import { useEffect, useState } from 'react'
import { siteIconUrl } from '../lib/quickLinkIcon'

export interface QuickLinkIconProps {
  link: { label: string; icon: string; url: string }
}

export function QuickLinkIcon({ link }: QuickLinkIconProps) {
  const hasLink = Boolean(link.url.trim())
  const siteIcon = siteIconUrl(link.url)
  const [loaded, setLoaded] = useState<string | null>(null)

  useEffect(() => {
    if (!siteIcon) return
    const image = new Image()
    image.referrerPolicy = 'no-referrer'
    image.onload = () => setLoaded(siteIcon)
    // Not while the address is being typed.
    const start = window.setTimeout(() => {
      image.src = siteIcon
    }, 700)
    return () => {
      window.clearTimeout(start)
      image.onload = null
    }
  }, [siteIcon])

  const icon = siteIcon && loaded === siteIcon ? siteIcon : link.icon
  if (!hasLink || !icon) return <span className="quick-link__letter" aria-hidden="true">{link.label.charAt(0).toUpperCase()}</span>
  return (
    <img
      src={icon}
      alt=""
      width={16}
      height={16}
      referrerPolicy="no-referrer"
      draggable={false}
    />
  )
}
