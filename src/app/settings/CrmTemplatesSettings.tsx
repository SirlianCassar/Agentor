// Settings › Modèles du CRM: whether they are imported, the default brand, and
// which of the harvested templates the mail search gets.
import { useMemo, useState } from 'react'
import { ImportPicker, type ImportPickerGroup } from '../../components/ImportPicker'
import { CRM_TEMPLATE_BRANDS } from '../../lib/crmTemplates'
import { crmTemplateIdKey, type useCrmTemplates } from '../../hooks/useCrmTemplates'
import type { AppSettings } from '../../lib/types'
import { SettingToggle } from './settingRows'

const BRAND_LABELS: Record<string, string> = { TM: 'Thrustmaster', HR: 'Hercules / DJUCED' }

export interface CrmTemplatesSettingsProps {
  templates: ReturnType<typeof useCrmTemplates>
  setToast: (message: string) => void
  enabled: boolean
  ignored: readonly string[]
  // Brand used when the case does not name one, and how to change it.
  defaultBrand: string
  updateSettings: (patch: Partial<AppSettings>) => void
  // Asks for the index now, instead of waiting for the next case push.
  // Absent outside the installed app, where there is no bridge.
  onHarvest?: () => void
}

const formatDate = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('fr-FR')
}

export function CrmTemplatesSettings({
  templates,
  setToast,
  enabled,
  ignored,
  defaultBrand,
  updateSettings,
  onHarvest,
}: CrmTemplatesSettingsProps) {
  const { available, state, fullIndex, clear } = templates
  const [picking, setPicking] = useState(false)

  const left = useMemo(() => new Set(ignored.map(crmTemplateIdKey)), [ignored])
  const allIds = useMemo(() => (state?.entries ?? []).map((entry) => crmTemplateIdKey(entry.id)), [state])
  const kept = allIds.filter((id) => !left.has(id)).length

  const groups = useMemo((): ImportPickerGroup[] => {
    const families = fullIndex.families.map((family) => ({
      key: family.key,
      label: family.label,
      badge: family.logistics ? 'LOG' : undefined,
      items: family.variants.map((variant) => ({
        id: crmTemplateIdKey(variant.id),
        label: variant.title,
        meta: [variant.brand, variant.language, variant.zones.join(' ')].filter(Boolean).join(' · '),
      })),
    }))
    if (!fullIndex.unclassified.length) return families
    return [
      ...families,
      {
        key: 'unclassified',
        label: 'Non classés',
        items: fullIndex.unclassified.map((entry) => ({ id: crmTemplateIdKey(entry.id), label: entry.title })),
      },
    ]
  }, [fullIndex])

  if (!available) {
    return (
      <div className="settings-page settings-page--narrow">
        <div className="empty-state">Les modèles du CRM ne sont disponibles que dans l’application installée.</div>
      </div>
    )
  }

  return (
    <div className="settings-page settings-page--narrow">
      <SettingToggle
        label="Importer les modèles du CRM"
        description="Dans la recherche des modèles de mail."
        checked={enabled}
        onChange={(checked) => updateSettings({ crmTemplatesEnabled: checked })}
      />
      {enabled ? (
        <>
          <label className="setting">
            <span className="setting__text">
              <strong>Marque par défaut</strong>
              <small>Quand le dossier ne la nomme pas.</small>
            </span>
            <select
              className="select"
              aria-label="Marque par défaut des modèles du CRM"
              value={defaultBrand}
              onChange={(event) => updateSettings({ crmTemplateBrand: event.target.value })}
            >
              <option value="">Aucune, variante au choix</option>
              {CRM_TEMPLATE_BRANDS.map((brand) => (
                <option key={brand} value={brand}>{BRAND_LABELS[brand] ?? brand}</option>
              ))}
            </select>
          </label>
          <div className="setting">
            <span className="setting__text">
              <strong>{state ? `${kept}/${allIds.length} modèles importés` : 'Aucun index'}</strong>
              <small>
                {state
                  ? `${fullIndex.families.length} familles · ${formatDate(state.fetchedAt)} · ${state.org || '—'}`
                  : 'Récupéré au prochain dossier ouvert dans le CRM.'}
              </small>
            </span>
            <span className="setting__actions">
              {state ? (
                <button type="button" className="btn btn--small" onClick={() => setPicking(true)}>
                  Choisir
                </button>
              ) : null}
              {onHarvest ? (
                <button type="button" className="btn btn--ghost btn--small" title="Relit les titres dans l’onglet CRM ouvert" onClick={onHarvest}>
                  {state ? 'Actualiser' : 'Récupérer'}
                </button>
              ) : null}
              {state ? (
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  title="L’index est redemandé au prochain dossier ouvert dans le CRM"
                  onClick={() => {
                    void clear()
                    setToast('Index oublié. Il sera récupéré au prochain dossier.')
                  }}
                >
                  Oublier
                </button>
              ) : null}
            </span>
          </div>
        </>
      ) : null}

      {picking ? (
        <ImportPicker
          title="Modèles du CRM"
          groups={groups}
          initialSelected={allIds.filter((id) => !left.has(id))}
          confirmLabel="Enregistrer"
          onClose={() => setPicking(false)}
          onConfirm={(selected) => {
            const next = allIds.filter((id) => !selected.has(id))
            // Ids of templates the CRM no longer has stay ignored, in case they come back.
            const gone = ignored.map(crmTemplateIdKey).filter((id) => !allIds.includes(id))
            updateSettings({ crmTemplateIgnored: [...new Set([...gone, ...next])] })
            setPicking(false)
            setToast(`${selected.size} modèle${selected.size > 1 ? 's' : ''} du CRM importé${selected.size > 1 ? 's' : ''}.`)
          }}
        />
      ) : null}
    </div>
  )
}
