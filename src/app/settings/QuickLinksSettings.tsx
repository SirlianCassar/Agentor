// Settings › Liens rapides.
import { QuickLinkIcon } from '../../components/QuickLinkIcon'
import { quickLinks } from '../../lib/constants'

export interface QuickLinksSettingsProps {
  quickLinkUrls: Record<string, string>
  resetQuickLinkUrl: (id: string) => void
  updateQuickLinkUrl: (id: string, url: string) => void
}

export function QuickLinksSettings({
  quickLinkUrls,
  resetQuickLinkUrl,
  updateQuickLinkUrl,
}: QuickLinksSettingsProps) {
  return (
    <div className="settings-form">
      <section>
        {quickLinks.map((link) => {
          const url = typeof quickLinkUrls?.[link.id] === 'string' ? quickLinkUrls[link.id] : link.defaultUrl
          return (
            <div className="setting setting--link" key={link.id}>
              <label htmlFor={`quick-link-${link.id}`}>
                <QuickLinkIcon link={{ ...link, url }} />
                <strong>{link.label}</strong>
              </label>
              <input
                id={`quick-link-${link.id}`}
                className="input"
                value={url}
                placeholder={link.defaultUrl || 'https://'}
                onChange={(event) => updateQuickLinkUrl(link.id, event.target.value)}
              />
              <button className="btn btn--ghost" type="button" disabled={url.trim() === link.defaultUrl} onClick={() => resetQuickLinkUrl(link.id)}>
                Par défaut
              </button>
            </div>
          )
        })}
      </section>
    </div>
  )
}
