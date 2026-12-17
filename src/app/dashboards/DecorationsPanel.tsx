// Ascii Wall: decorations to copy.
import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import { UiIcon } from '../../components/UiIcon'
import type { DashboardDecorationItem } from '../../lib/types'

export interface DecorationsPanelProps {
  addDashboardDecoration: () => void
  closeDashboardDecorationComposer: () => void
  dashboardDecorationComposerOpen: boolean
  dashboardDecorationCopiedId: string | null
  dashboardDecorationDraft: string
  dashboardDecorationDraftRef: MutableRefObject<HTMLTextAreaElement | null>
  dashboardDecorations: DashboardDecorationItem[]
  deleteDashboardDecoration: (decorationId: string) => void
  handleCopyDashboardDecoration: (item: DashboardDecorationItem) => Promise<void>
  openDashboardDecorationComposer: () => void
  setDashboardDecorationDraft: Dispatch<SetStateAction<string>>
}

export function DecorationsPanel({
  addDashboardDecoration,
  closeDashboardDecorationComposer,
  dashboardDecorationComposerOpen,
  dashboardDecorationCopiedId,
  dashboardDecorationDraft,
  dashboardDecorationDraftRef,
  dashboardDecorations,
  deleteDashboardDecoration,
  handleCopyDashboardDecoration,
  openDashboardDecorationComposer,
  setDashboardDecorationDraft,
}: DecorationsPanelProps) {
  return (
    <div className="tool">
      <div className="tool__bar">
        <button type="button" className="tool-btn" onClick={openDashboardDecorationComposer}>
          <UiIcon name="add" weight="bold" />
          Décor
        </button>
      </div>
      {dashboardDecorationComposerOpen ? (
        <div className="tool-form">
          <textarea
            ref={dashboardDecorationDraftRef}
            className="tool-input ascii-input"
            value={dashboardDecorationDraft}
            onChange={(event) => setDashboardDecorationDraft(event.target.value)}
            placeholder="Colle ton ASCII ici"
            rows={4}
          />
          <div className="tool-form__actions">
            <button type="button" className="tool-btn" onClick={closeDashboardDecorationComposer}>
              Annuler
            </button>
            <button type="button" className="tool-btn tool-btn--main" onClick={addDashboardDecoration}>
              Enregistrer
            </button>
          </div>
        </div>
      ) : null}
      {dashboardDecorations.length ? (
        <div className="ascii-wall">
          {dashboardDecorations.map((item) => {
            const copied = dashboardDecorationCopiedId === item.id
            return (
              <div className={`ascii-tile${copied ? ' is-copied' : ''}`} key={item.id}>
                <button type="button" className="ascii-tile__main" title="Copier" onClick={() => void handleCopyDashboardDecoration(item)}>
                  <pre>{item.content.trimEnd() || ' '}</pre>
                  {copied ? <span className="ascii-tile__copied">Copié</span> : null}
                </button>
                <button
                  type="button"
                  className="tool-icon-btn tool-icon-btn--danger"
                  title="Supprimer"
                  aria-label="Supprimer ce décor"
                  onClick={() => deleteDashboardDecoration(item.id)}
                >
                  <UiIcon name="delete" weight="regular" />
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="tool-empty">Aucun décor. Ajoute un ASCII pour le copier d’un clic.</p>
      )}
    </div>
  )
}
