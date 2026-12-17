// Procedures: step by step portal procedures.
import type { Dispatch, SetStateAction } from 'react'
import { UiIcon } from '../../components/UiIcon'
import { buildProcedureMailtoHref } from '../../lib/mailto'
import { formatPortalForwardLabel, shouldShowPortalForwardIndicator } from '../../lib/procedure'
import { openExternal } from '../../lib/storage'
import type { CustomerPortalCode, ProcedureMailtoLink } from '../../lib/types'
import { formatProcedureText } from '../../lib/utils'

export interface PortalPanelProps {
  activeDashboardPortalProcedure: CustomerPortalCode | null
  activeDashboardPortalProcedureId: string | null
  dashboardPortalProcedures: CustomerPortalCode[]
  dashboardProcedureVariant: 'complete' | 'light'
  handleCopyPortalCode: (id: string, code: string) => Promise<void>
  handleCopyPortalQuickText: (id: string, text: string) => Promise<void>
  normalizedProcedureMailtos: Required<ProcedureMailtoLink>[]
  portalCopiedId: string | null
  portalQuickCopiedId: string | null
  setActiveDashboardPortalProcedureId: Dispatch<SetStateAction<string | null>>
  setDashboardProcedureVariant: Dispatch<SetStateAction<'complete' | 'light'>>
}

export function PortalPanel({
  activeDashboardPortalProcedure,
  activeDashboardPortalProcedureId,
  dashboardPortalProcedures,
  dashboardProcedureVariant,
  handleCopyPortalCode,
  handleCopyPortalQuickText,
  normalizedProcedureMailtos,
  portalCopiedId,
  portalQuickCopiedId,
  setActiveDashboardPortalProcedureId,
  setDashboardProcedureVariant,
}: PortalPanelProps) {
  const activePortalProcedureName =
    activeDashboardPortalProcedure?.procedureName.trim() || 'Procédure sans nom'
  const activePortalForwardLabel = activeDashboardPortalProcedure
    ? formatPortalForwardLabel(activeDashboardPortalProcedure)
    : 'Forward'
  const showPortalForwardIndicator = activeDashboardPortalProcedure
    ? shouldShowPortalForwardIndicator(activeDashboardPortalProcedure)
    : false
  const hasPortalProcedureVariant = Boolean(
    activeDashboardPortalProcedure?.hasVariant &&
      (activeDashboardPortalProcedure.variantCodes ?? []).length,
  )
  const isLightProcedureVariant =
    hasPortalProcedureVariant && dashboardProcedureVariant === 'light'
  const activePortalMainVersionName =
    activeDashboardPortalProcedure?.mainVersionName?.trim() || 'Principal'
  const activePortalVariantVersionName =
    activeDashboardPortalProcedure?.variantVersionName?.trim() || 'Variante'
  const visiblePortalSteps = isLightProcedureVariant
    ? activeDashboardPortalProcedure?.variantCodes ?? []
    : activeDashboardPortalProcedure?.codes ?? []

  return (
    <div className="tool-split">
      <div className="tool-split__list">
        {dashboardPortalProcedures.length ? (
          dashboardPortalProcedures.map((procedure) => {
            const procedureHasVariant = Boolean(procedure.hasVariant && (procedure.variantCodes ?? []).length)
            const details = [
              `${procedure.codes.length} étape${procedure.codes.length > 1 ? 's' : ''}`,
              procedure.codes.some((entry) => Boolean(entry.showDraft)) ? 'brouillon' : '',
              procedureHasVariant ? '2 versions' : '',
              shouldShowPortalForwardIndicator(procedure) ? formatPortalForwardLabel(procedure, 'Forward non') : '',
            ].filter(Boolean)
            return (
              <button
                key={procedure.id}
                className={`tool-item tool-item--stacked${activeDashboardPortalProcedureId === procedure.id ? ' is-active' : ''}`}
                type="button"
                onClick={() => setActiveDashboardPortalProcedureId(procedure.id)}
              >
                <span className="tool-item__name">{procedure.procedureName.trim() || 'Procédure sans nom'}</span>
                <span className="tool-item__meta">{details.join(', ')}</span>
              </button>
            )
          })
        ) : (
          <p className="tool-empty">Aucune procédure. Elles s’ajoutent dans les Paramètres.</p>
        )}
      </div>

      <div className="tool-split__detail">
        {activeDashboardPortalProcedure ? (
          <>
            <header className="tool-head">
              <h2>{activePortalProcedureName}</h2>
              {hasPortalProcedureVariant ? (
                <div className="tool-switch" role="group" aria-label="Version de la procédure">
                  {([
                    ['complete', activePortalMainVersionName],
                    ['light', activePortalVariantVersionName],
                  ] as const).map(([variant, name]) => (
                    <button
                      key={variant}
                      type="button"
                      aria-pressed={(variant === 'light') === isLightProcedureVariant}
                      onClick={() => setDashboardProcedureVariant(variant)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              ) : null}
              {showPortalForwardIndicator ? (
                <span className={`tool-head__note${activeDashboardPortalProcedure.showForward ? ' is-strong' : ''}`}>{activePortalForwardLabel}</span>
              ) : null}
            </header>
            <ol className="steps">
              {visiblePortalSteps.map((entry, index) => {
                const lineTitle = entry.title?.trim() || `Étape ${index + 1}`
                const code = entry.code.trim()
                const stepText = entry.infoNote?.trim() ?? ''
                const quickLinkUrl = entry.quickLinkUrl?.trim() ?? ''
                const quickCopyText = entry.quickCopyText?.trim() ?? ''
                const quickMailtoTemplate =
                  normalizedProcedureMailtos.find(
                    (link) => link.id === entry.quickMailtoTemplateId?.trim(),
                  ) ??
                  normalizedProcedureMailtos.find(
                    (link) => buildProcedureMailtoHref(link) === (entry.quickMailtoHref?.trim() ?? ''),
                  ) ??
                  null
                const quickMailtoHref = quickMailtoTemplate
                  ? buildProcedureMailtoHref(quickMailtoTemplate)
                  : entry.quickMailtoHref?.trim() ?? ''
                const quickMailtoLabel =
                  quickMailtoTemplate?.label.trim() || entry.quickMailtoLabel?.trim() || 'Mailto'
                return (
                  <li className="step" key={entry.id}>
                    <span className="step__index" aria-hidden="true">{index + 1}</span>
                    <div className="step__body">
                      <header>
                        <h3>{lineTitle}</h3>
                        {entry.showDraft ? <span className="step__draft">Brouillon</span> : null}
                        {quickLinkUrl ? (
                          <button
                            className="tool-icon-btn"
                            type="button"
                            onClick={() => void openExternal(quickLinkUrl)}
                            aria-label={`Ouvrir le lien de ${lineTitle}`}
                            title="Ouvrir le lien"
                          >
                            <UiIcon name="link" weight="regular" />
                          </button>
                        ) : null}
                        {quickMailtoHref ? (
                          <button
                            className="tool-icon-btn"
                            type="button"
                            onClick={() => void openExternal(quickMailtoHref)}
                            aria-label={`Écrire le mail ${quickMailtoLabel}`}
                            title={quickMailtoLabel}
                          >
                            <UiIcon name="mail" weight="regular" />
                          </button>
                        ) : null}
                        {code ? (
                          <button
                            type="button"
                            className={`step__code${portalCopiedId === entry.id ? ' is-copied' : ''}`}
                            onClick={() => void handleCopyPortalCode(entry.id, entry.code)}
                            title={portalCopiedId === entry.id ? 'Copié' : 'Copier le code Portal'}
                            aria-label={`Copier le code Portal ${code}`}
                          >
                            {code}
                          </button>
                        ) : null}
                      </header>
                      {stepText ? <div className="step__text" dangerouslySetInnerHTML={{ __html: formatProcedureText(stepText) }} /> : null}
                      {quickCopyText && !isLightProcedureVariant ? (
                        <button
                          type="button"
                          className={`step__copy${portalQuickCopiedId === entry.id ? ' is-copied' : ''}`}
                          title="Copier ce texte"
                          onClick={() => void handleCopyPortalQuickText(entry.id, quickCopyText)}
                        >
                          <span>{quickCopyText}</span>
                          <UiIcon name={portalQuickCopiedId === entry.id ? 'check' : 'copy'} weight="regular" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ol>
            {showPortalForwardIndicator ? <p className="steps__end">{activePortalForwardLabel}</p> : null}
          </>
        ) : (
          <p className="tool-empty">Choisis une procédure pour voir ses étapes.</p>
        )}
      </div>
    </div>
  )
}
