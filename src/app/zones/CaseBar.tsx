// Top bar: the closed cases, one tab per open case, the call, the quick links
// and the bridge. Below, the active case: a click on
// a value copies it, dragging it onto a tag of the mail or the task fills it.
import { useEffect, useRef, useState, type RefObject } from 'react'
import { QuickLinkIcon } from '../../components/QuickLinkIcon'
import { UiIcon } from '../../components/UiIcon'
import { clientCopyText, productCopyText } from '../../lib/caseCopy'
import { startFieldDrag } from '../fieldDrag'
import { reminderDurationOptions, type ReminderDuration } from '../appShared'
import {
  contextFieldLabels,
  isFieldImported,
  type CaseContext,
  type CaseImportKey,
  type ContextFieldKey,
} from '../../context/caseContext'
import type { CaseTagKey } from '../../context/caseTags'
import type { BridgeStatus } from '../../hooks/useCaseContext'

export interface CaseBarTab {
  id: string
  label: string
  title: string
  filled: boolean
  // Locked: it has no close button.
  pinned: boolean
  // Page of the case in the CRM, opened by a double click.
  link: string
  // No case and no draft: it waits for the next case.
  blank: boolean
}

export interface CaseBarClosedTab {
  label: string
  detail: string
  filled: boolean
}

export interface CaseBarProps {
  tabs: CaseBarTab[]
  activeId: string
  // The last closed tabs, newest first.
  closedTabs: CaseBarClosedTab[]
  caseContext: CaseContext | null
  boundNumber: string | null
  available: boolean
  bridge: BridgeStatus | null
  tags: Record<CaseTagKey, string>
  imports: Record<CaseImportKey, boolean>
  onSelect: (id: string) => void
  onOpenCase: (url: string) => void
  onAdd: () => void
  onTogglePin: (id: string) => void
  onClose: (id: string) => void
  onReopen: (index: number) => void
  // Resolves to true once the value is in the clipboard.
  onCopy: (value: string) => Promise<boolean>
  onOpenSettings: () => void
  // The gear of the whole application, at the top right of the window.
  settingsLabel: string
  onOpenAppSettings: () => void
  quickLinks: CaseBarLink[]
  onOpenLink: (link: CaseBarLink) => void
  callOpen: boolean
  onCall: () => void
  // Sets a reminder on the active case.
  onRemind: (duration: ReminderDuration) => void
}

export interface CaseBarLink {
  id: string
  label: string
  icon: string
  url: string
}

const reminderLabel = (hours: ReminderDuration) => (hours < 1 ? `${hours * 60} min` : `${hours} h`)

// Closes a menu on a click outside it or on Escape.
function useDismiss(open: boolean, ref: RefObject<HTMLElement>, close: () => void) {
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    if (!open) return
    const handle = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !ref.current?.contains(event.target as Node)) closeRef.current()
    }
    document.addEventListener('mousedown', handle)
    document.addEventListener('keydown', handle)
    return () => {
      document.removeEventListener('mousedown', handle)
      document.removeEventListener('keydown', handle)
    }
  }, [open, ref])
}

// The values kept in the bar, in this order. The client copies its name and
// address the way Cairm copies the customer details.
const chipKeys: ContextFieldKey[] = ['productName', 'serialNumber', 'purchaseDate', 'customerName']
const chipLabels: Partial<Record<ContextFieldKey, string>> = {
  productName: 'Produit',
  serialNumber: 'SN',
  purchaseDate: 'DoP',
  customerName: 'Client',
}
const COPIED_MS = 1400

const bridgeText = (available: boolean, bridge: BridgeStatus | null) => {
  if (!available) return 'Agentor Bridge indisponible'
  if (bridge?.state === 'listening') return 'Agentor Bridge connecté'
  if (bridge?.state === 'error') return 'Agentor Bridge en erreur'
  return 'Agentor Bridge désactivé'
}

export function CaseBar({
  tabs,
  activeId,
  closedTabs,
  caseContext,
  boundNumber,
  available,
  bridge,
  tags,
  imports,
  onSelect,
  onOpenCase,
  onAdd,
  onTogglePin,
  onClose,
  onReopen,
  onCopy,
  onOpenSettings,
  settingsLabel,
  onOpenAppSettings,
  quickLinks,
  onOpenLink,
  callOpen,
  onCall,
  onRemind,
}: CaseBarProps) {
  const shownKeys = chipKeys.filter((key) => isFieldImported(imports, key))
  // The value just copied shows « Copié » for a moment.
  const [copied, setCopied] = useState<string | null>(null)
  const copiedTimer = useRef<number | null>(null)
  useEffect(() => () => {
    if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current)
  }, [])
  const copy = async (id: string, value: string) => {
    if (!value || !(await onCopy(value))) return
    setCopied(id)
    if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current)
    copiedTimer.current = window.setTimeout(() => setCopied(null), COPIED_MS)
  }
  const [closedOpen, setClosedOpen] = useState(false)
  const closedRef = useRef<HTMLDivElement | null>(null)
  useDismiss(closedOpen, closedRef, () => setClosedOpen(false))
  const [remindOpen, setRemindOpen] = useState(false)
  const remindRef = useRef<HTMLDivElement | null>(null)
  useDismiss(remindOpen, remindRef, () => setRemindOpen(false))
  const address = caseContext?.fields.customerFull?.value ?? ''
  const productText = caseContext ? productCopyText(caseContext) : ''
  const clientText = caseContext ? clientCopyText(caseContext) : ''
  const draftDot = (filled: boolean) =>
    filled ? <span className="case-tab__dot" role="img" aria-label="Brouillon en cours" title="Brouillon en cours" /> : null
  // The tabs scroll when there are many: the active one stays in view.
  const tabListRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    tabListRef.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [activeId])
  const bridgeOk = available && bridge?.state === 'listening'

  return (
    <header className="case-bar">
      <div className="case-bar__top">
        <div className="case-bar__tabs">
          <div ref={closedRef} className="case-closed">
            <button
              type="button"
              className={`case-closed__toggle${closedOpen ? ' is-open' : ''}`}
              title="Derniers dossiers fermés"
              aria-label="Derniers dossiers fermés"
              aria-haspopup="menu"
              aria-expanded={closedOpen}
              onClick={() => setClosedOpen((open) => !open)}
            >
              <UiIcon name="list" weight="regular" />
            </button>
            {closedOpen ? (
              <div className="case-history" role="menu" aria-label="Derniers dossiers fermés">
                {closedTabs.length ? (
                  closedTabs.map((item, index) => (
                    <button
                      key={index}
                      type="button"
                      role="menuitem"
                      className="case-history__item"
                      title="Rouvrir dans un onglet"
                      onClick={() => {
                        setClosedOpen(false)
                        onReopen(index)
                      }}
                    >
                      <span className="case-history__label">{item.label}</span>
                      {draftDot(item.filled)}
                      <span className="case-history__detail">{item.detail}</span>
                    </button>
                  ))
                ) : (
                  <p className="case-history__empty">Aucun dossier fermé</p>
                )}
              </div>
            ) : null}
          </div>
          <div
            ref={tabListRef}
            className="case-bar__list"
            role="tablist"
            aria-label="Dossiers ouverts"
            onWheel={(event) => { event.currentTarget.scrollLeft += event.deltaY }}
          >
            {tabs.map((tab) => (
              <div
                key={tab.id}
                className={`case-tab${tab.pinned ? ' is-pinned' : ''}${tab.id === activeId ? ' is-active' : ''}${tab.blank ? ' is-blank' : ''}`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab.id === activeId}
                  className="case-tab__main"
                  title={tab.blank ? 'Le prochain dossier ouvert dans le CRM s’affichera ici' : tab.title}
                  onClick={() => onSelect(tab.id)}
                  onDoubleClick={() => { if (tab.link) onOpenCase(tab.link) }}
                >
                  <span className="case-tab__label">{tab.label}</span>
                  {draftDot(tab.filled)}
                </button>
                {tab.blank && !tab.pinned ? null : (
                  <button
                    type="button"
                    className="case-tab__action case-tab__pin"
                    title={tab.pinned ? 'Déverrouiller l’onglet' : 'Verrouiller : l’onglet ne pourra pas être fermé'}
                    aria-label={`Verrouiller ${tab.label}`}
                    aria-pressed={tab.pinned}
                    onClick={() => onTogglePin(tab.id)}
                  >
                    <UiIcon name="pin" weight={tab.pinned ? 'fill' : 'regular'} />
                  </button>
                )}
                {tab.pinned || (tab.blank && tabs.length === 1) ? null : (
                  <button
                    type="button"
                    className="case-tab__action"
                    title="Fermer"
                    aria-label={`Fermer ${tab.label}`}
                    onClick={() => onClose(tab.id)}
                  >
                    <UiIcon name="close" weight="bold" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            className="case-bar__add"
            title="Nouveau brouillon sans dossier"
            aria-label="Nouveau brouillon"
            onClick={onAdd}
          >
            <UiIcon name="add" weight="regular" />
          </button>
        </div>

        <button
          type="button"
          className={`accent-btn case-bar__call${callOpen ? ' is-open' : ''}`}
          title="Appel téléphonique"
          aria-label="Appel téléphonique"
          aria-pressed={callOpen}
          onClick={onCall}
        >
          <UiIcon name="phone" />
        </button>

        <div className="case-bar__end">
          <nav className="case-bar__links" aria-label="Liens rapides">
            {quickLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                className={`quick-link-btn${link.url.trim() ? '' : ' is-empty'}`}
                title={link.url.trim() ? link.label : `${link.label} : ajouter le lien`}
                aria-label={link.label}
                onClick={() => onOpenLink(link)}
              >
                <QuickLinkIcon link={link} />
              </button>
            ))}
          </nav>
          <button
            type="button"
            className={`case-bar__bridge${bridgeOk ? ' is-ok' : ''}`}
            title={`${bridgeText(available, bridge)}. Réglages dans Paramètres › Agentor Bridge.`}
            aria-label={bridgeText(available, bridge)}
            onClick={onOpenSettings}
          >
            <span className="case-bar__bridge-dot" aria-hidden="true" />
            <span>Bridge</span>
          </button>
          <button type="button" className="case-bar__settings" title={settingsLabel} aria-label={settingsLabel} onClick={onOpenAppSettings}>
            <UiIcon name="settings" />
          </button>
        </div>
      </div>

      <div className="case-bar__case">
        {caseContext ? (
          <>
            <button
              type="button"
              className={`case-bar__number${copied === 'number' ? ' is-copied' : ''}`}
              title="Cliquer pour copier · Glisser vers un tag pour le remplir"
              onPointerDown={(event) => startFieldDrag(event, caseContext.caseKey.number ?? '')}
              onClick={() => void copy('number', caseContext.caseKey.number ?? '')}
            >
              {copied === 'number' ? 'Copié' : caseContext.caseKey.number || 'RQT sans numéro'}
            </button>
            <div className="case-bar__chips">
              {shownKeys.map((key) => {
                const field = caseContext.fields[key]
                const value = field?.value ?? ''
                const state = !value ? 'missing' : field?.status ?? 'auto'
                // The client copies the name and address block made by Cairm when there is one.
                const copyValue = key === 'customerName' && address ? address : value
                const isCopied = copied === key
                return (
                  <button
                    key={key}
                    type="button"
                    className={`case-chip case-chip--${state}${isCopied ? ' is-copied' : ''}`}
                    disabled={!copyValue}
                    title={
                      value
                        ? `${contextFieldLabels[key]} : ${value}${field?.aliasOf ? ` (nom CRM : ${field.aliasOf})` : ''}\nCliquer pour copier · Glisser vers un tag pour le remplir (${tags[key]})`
                        : `${contextFieldLabels[key]} : pas encore reçu`
                    }
                    onPointerDown={(event) => startFieldDrag(event, value)}
                    onClick={() => void copy(key, copyValue)}
                  >
                    <span className="case-chip__label">{chipLabels[key]}</span>
                    <span className="case-chip__value">{isCopied ? 'Copié' : value || '—'}</span>
                  </button>
                )
              })}
            </div>
            <div className="case-bar__actions">
              {(
                [
                  ['copy-product', 'Produit', productText, 'Copier les infos du produit'],
                  ['copy-client', 'Client', clientText, 'Copier les infos du client'],
                ] as const
              ).map(([id, label, text, title]) => (
                <button
                  key={id}
                  type="button"
                  className={`case-action${copied === id ? ' is-copied' : ''}`}
                  title={text ? `${title}\n${text}` : title}
                  disabled={!text}
                  onClick={() => void copy(id, text)}
                >
                  <UiIcon name={copied === id ? 'check' : 'copy'} weight="regular" />
                  <span>{label}</span>
                </button>
              ))}
              <div className="case-remind" ref={remindRef}>
                <button
                  type="button"
                  className={`case-action case-action--icon${remindOpen ? ' is-open' : ''}`}
                  title="Me rappeler ce dossier"
                  aria-label="Me rappeler ce dossier"
                  aria-haspopup="menu"
                  aria-expanded={remindOpen}
                  onClick={() => setRemindOpen((open) => !open)}
                >
                  <UiIcon name="timer" weight="regular" />
                </button>
                {remindOpen ? (
                  <div className="case-remind__menu" role="menu" aria-label="Me rappeler dans">
                    <span>Me rappeler dans</span>
                    {reminderDurationOptions.map((hours) => (
                      <button
                        key={hours}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setRemindOpen(false)
                          onRemind(hours)
                        }}
                      >
                        {reminderLabel(hours)}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </>
        ) : (
          <span className="case-bar__empty">
            {boundNumber
              ? `${boundNumber} : informations pas encore reçues. Rouvre la requête dans le CRM.`
              : 'Aucun dossier. La prochaine requête ouverte dans le CRM s’affichera ici.'}
          </span>
        )}
      </div>
    </header>
  )
}
