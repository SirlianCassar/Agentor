// Settings › Liens rapides.
import { useRef, type ReactNode } from 'react'
import { DeleteIcon } from '../../components/AppIcons'
import { QuickLinkIcon } from '../../components/QuickLinkIcon'
import { quickLinks } from '../../lib/constants'
import { customQuickLinkLabel, quickLinkAddress } from '../../lib/quickLinks'
import type { AppSettings, CustomQuickLink } from '../../lib/types'
import { createId } from '../../lib/utils'

export interface QuickLinksSettingsProps {
  settings: AppSettings
  updateSettings: (patch: Partial<AppSettings>) => void
}

interface LinkRowProps {
  icon: string
  // Name shown on the button, and the one typed in the field.
  label: string
  name: string
  namePlaceholder: string
  url: string
  urlPlaceholder: string
  autoFocus?: boolean
  onName: (name: string) => void
  onUrl: (url: string) => void
  children?: ReactNode
}

function LinkRow({ icon, label, name, namePlaceholder, url, urlPlaceholder, autoFocus, onName, onUrl, children }: LinkRowProps) {
  return (
    <div className="setting setting--link">
      <span className="setting__icon">
        <QuickLinkIcon link={{ label, icon, url: quickLinkAddress(url) }} />
      </span>
      <input
        className="input setting__name"
        value={name}
        placeholder={namePlaceholder}
        aria-label={`Nom du lien ${label}`}
        autoFocus={autoFocus}
        onChange={(event) => onName(event.target.value)}
      />
      <input
        className="input"
        value={url}
        placeholder={urlPlaceholder}
        aria-label={`Adresse du lien ${label}`}
        onChange={(event) => onUrl(event.target.value)}
      />
      <span className="setting__end">{children}</span>
    </div>
  )
}

export function QuickLinksSettings({ settings, updateSettings }: QuickLinksSettingsProps) {
  const urls = settings.quickLinkUrls ?? {}
  const labels = settings.quickLinkLabels ?? {}
  const added = settings.customQuickLinks ?? []
  // The line just added takes the cursor.
  const addedId = useRef('')

  const updateAdded = (id: string, patch: Partial<CustomQuickLink>) =>
    updateSettings({ customQuickLinks: added.map((link) => (link.id === id ? { ...link, ...patch } : link)) })
  const add = () => {
    addedId.current = createId('quick-link')
    updateSettings({ customQuickLinks: [...added, { id: addedId.current, label: '', url: '' }] })
  }

  return (
    <div className="settings-form">
      <section>
        {quickLinks.map((link) => {
          const url = urls[link.id] ?? link.defaultUrl
          const name = labels[link.id] ?? link.label
          return (
            <LinkRow
              key={link.id}
              icon={link.icon}
              label={name.trim() || link.label}
              name={name}
              namePlaceholder={link.label}
              url={url}
              urlPlaceholder={link.defaultUrl || 'https://'}
              onName={(next) => updateSettings({ quickLinkLabels: { ...labels, [link.id]: next } })}
              onUrl={(next) => updateSettings({ quickLinkUrls: { ...urls, [link.id]: next } })}
            />
          )
        })}
        {added.map((link) => (
          <LinkRow
            key={link.id}
            icon=""
            label={customQuickLinkLabel(link)}
            name={link.label}
            namePlaceholder="Nom"
            url={link.url}
            urlPlaceholder="https://"
            autoFocus={link.id === addedId.current}
            onName={(label) => updateAdded(link.id, { label })}
            onUrl={(url) => updateAdded(link.id, { url })}
          >
            <button
              className="icon-btn-sm danger"
              type="button"
              title="Supprimer"
              aria-label={`Supprimer ${customQuickLinkLabel(link)}`}
              onClick={() => updateSettings({ customQuickLinks: added.filter((other) => other.id !== link.id) })}
            >
              <DeleteIcon />
            </button>
          </LinkRow>
        ))}
      </section>
      <div className="setting__add">
        <button className="btn" type="button" onClick={add}>
          Ajouter un lien
        </button>
      </div>
    </div>
  )
}
