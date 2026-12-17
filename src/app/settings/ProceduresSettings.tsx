// Settings › Procédures: the list on the left, the selected procedure on the
// right, with its steps, its second version and its final forward.
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { CloseIcon, DeleteIcon, MoveIcon } from '../../components/AppIcons'
import { SortableList } from '../../components/SortableList'
import { createEmptyPortalCodeLine, type PortalCodeLineSet, type PortalCodeOptionalModule } from '../../lib/dashboardData'
import { buildProcedureMailtoHref } from '../../lib/mailto'
import type { CustomerPortalCode, CustomerPortalCodeLine, ProcedureMailtoLink } from '../../lib/types'
import { countLabel } from './countLabel'
import { SettingToggle } from './settingRows'
import { ColumnResizer } from './ColumnResizer'

export interface ProceduresSettingsProps {
  addCustomerPortalCodeLine: (procedureId: string, lineSet?: PortalCodeLineSet) => void
  customerPortalCodes: CustomerPortalCode[]
  handleAddPortalProcedure: () => void
  handleRemovePortalProcedure: (procedureId: string) => void
  handleReorderPortalProcedures: (next: CustomerPortalCode[]) => void
  hideCustomerPortalCodeLineModule: (procedureId: string, codeLineId: string, module: PortalCodeOptionalModule, lineSet?: PortalCodeLineSet) => void
  normalizedProcedureMailtos: Required<ProcedureMailtoLink>[]
  portalProcedureVersionMode: 'main' | 'variant'
  portalVisibleLineModules: Record<string, Partial<Record<PortalCodeOptionalModule, boolean>>>
  removeCustomerPortalCodeLine: (procedureId: string, codeLineId: string, lineSet?: PortalCodeLineSet) => void
  selectedPortalProcedureId: string | null
  setPortalProcedureVersionMode: Dispatch<SetStateAction<'main' | 'variant'>>
  setSelectedPortalProcedureId: Dispatch<SetStateAction<string | null>>
  showCustomerPortalCodeLineModule: (codeLineId: string, module: PortalCodeOptionalModule) => void
  updateCustomerPortalCodeLineItem: (procedureId: string, codeLineId: string, patch: Partial<CustomerPortalCodeLine>, lineSet?: PortalCodeLineSet) => void
  updateCustomerPortalCodeLineMailto: (procedureId: string, codeLineId: string, lineSet: PortalCodeLineSet, mailtoId: string) => void
  updateCustomerPortalProcedure: (id: string, patch: Partial<CustomerPortalCode>) => void
}

const moduleNames: Record<PortalCodeOptionalModule, string> = {
  code: 'Code',
  quickLink: 'Lien',
  quickCopy: 'Texte à copier',
  mailto: 'Mailto',
}

export function ProceduresSettings({
  addCustomerPortalCodeLine,
  customerPortalCodes,
  handleAddPortalProcedure,
  handleRemovePortalProcedure,
  handleReorderPortalProcedures,
  hideCustomerPortalCodeLineModule,
  normalizedProcedureMailtos,
  portalProcedureVersionMode,
  portalVisibleLineModules,
  removeCustomerPortalCodeLine,
  selectedPortalProcedureId,
  setPortalProcedureVersionMode,
  setSelectedPortalProcedureId,
  showCustomerPortalCodeLineModule,
  updateCustomerPortalCodeLineItem,
  updateCustomerPortalCodeLineMailto,
  updateCustomerPortalProcedure,
}: ProceduresSettingsProps) {
  const procedure =
    customerPortalCodes.find((entry) => entry.id === selectedPortalProcedureId) ?? customerPortalCodes[0] ?? null
  const usesVariant = Boolean(procedure?.hasVariant && portalProcedureVersionMode === 'variant')
  const lineSet: PortalCodeLineSet = usesVariant ? 'variantCodes' : 'codes'
  const lines = (usesVariant ? procedure?.variantCodes : procedure?.codes) ?? []

  const renderStep = (line: CustomerPortalCodeLine, index: number) => {
    if (!procedure) return null
    const shown = portalVisibleLineModules[line.id] ?? {}
    const visible: Record<PortalCodeOptionalModule, boolean> = {
      code: Boolean(line.code.trim() || shown.code),
      quickLink: Boolean(line.quickLinkUrl?.trim() || shown.quickLink),
      quickCopy: Boolean(line.quickCopyText?.trim() || shown.quickCopy),
      mailto: Boolean(line.quickMailtoTemplateId?.trim() || line.quickMailtoHref?.trim() || shown.mailto),
    }
    const mailto =
      normalizedProcedureMailtos.find((link) => link.id === line.quickMailtoTemplateId?.trim()) ??
      normalizedProcedureMailtos.find((link) => buildProcedureMailtoHref(link) === (line.quickMailtoHref?.trim() ?? '')) ??
      null
    const update = (patch: Partial<CustomerPortalCodeLine>) =>
      updateCustomerPortalCodeLineItem(procedure.id, line.id, patch, lineSet)

    const fields: Record<PortalCodeOptionalModule, ReactNode> = {
      code: (
        <input className="input" aria-label="Code" value={line.code} onChange={(event) => update({ code: event.target.value })} />
      ),
      quickLink: (
        <input
          className="input"
          aria-label="Lien"
          value={line.quickLinkUrl ?? ''}
          placeholder="https://"
          onChange={(event) => update({ quickLinkUrl: event.target.value })}
        />
      ),
      quickCopy: (
        <textarea
          className="textarea"
          aria-label="Texte à copier"
          value={line.quickCopyText ?? ''}
          onChange={(event) => update({ quickCopyText: event.target.value })}
        />
      ),
      mailto: (
        <select
          className="select"
          aria-label="Mailto"
          value={mailto?.id ?? ''}
          onChange={(event) => updateCustomerPortalCodeLineMailto(procedure.id, line.id, lineSet, event.target.value)}
        >
          <option value="">Choisir un mailto</option>
          {normalizedProcedureMailtos.map((link) => (
            <option key={link.id} value={link.id}>
              {link.label}
            </option>
          ))}
        </select>
      ),
    }
    const modules = Object.keys(moduleNames) as PortalCodeOptionalModule[]
    const missing = modules.filter((module) => !visible[module])

    return (
      <li className="procedure-step" key={line.id}>
        <span className="procedure-step__index">{index + 1}</span>
        <div className="procedure-step__body">
          <div className="procedure-step__head">
            <input
              className="input"
              value={line.title ?? ''}
              placeholder="Titre de l'étape"
              onChange={(event) => update({ title: event.target.value })}
            />
            <label className="check-label">
              <input type="checkbox" checked={Boolean(line.showDraft)} onChange={(event) => update({ showDraft: event.target.checked })} />
              Draft
            </label>
            {lines.length > 1 ? (
              <button
                className="icon-btn-sm danger"
                type="button"
                title="Supprimer l'étape"
                onClick={() => removeCustomerPortalCodeLine(procedure.id, line.id, lineSet)}
              >
                <DeleteIcon />
              </button>
            ) : null}
          </div>
          <textarea
            className="textarea"
            value={line.infoNote ?? ''}
            placeholder="Ce qu'il faut faire"
            onChange={(event) => update({ infoNote: event.target.value })}
          />
          {modules
            .filter((module) => visible[module])
            .map((module) => (
              <div className="procedure-step__module" key={module}>
                <span>{moduleNames[module]}</span>
                {fields[module]}
                <button
                  className="icon-btn-sm"
                  type="button"
                  title="Retirer"
                  onClick={() => hideCustomerPortalCodeLineModule(procedure.id, line.id, module, lineSet)}
                >
                  <CloseIcon />
                </button>
              </div>
            ))}
          {missing.length ? (
            <div className="procedure-step__add">
              Ajouter
              {missing.map((module) => (
                <button key={module} type="button" onClick={() => showCustomerPortalCodeLineModule(line.id, module)}>
                  {moduleNames[module].toLowerCase()}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </li>
    )
  }

  return (
    <div className="modal__grid">
      <div className="list-card">
        <div className="list-card__header">
          <div className="list-card__tools">
            <button className="btn btn--small" type="button" onClick={handleAddPortalProcedure}>
              Nouveau
            </button>
          </div>
        </div>
        <div className="list-card__body">
          {customerPortalCodes.length ? (
            <SortableList
              items={customerPortalCodes}
              getId={(item) => item.id}
              onReorder={handleReorderPortalProcedures}
              renderItem={(item, handleProps) => (
                <div
                  className={`list-item${procedure?.id === item.id ? ' is-selected' : ''}`}
                  key={item.id}
                  onClick={() => {
                    setSelectedPortalProcedureId(item.id)
                    setPortalProcedureVersionMode('main')
                  }}
                >
                  <button
                    title="Déplacer"
                    className="drag-handle"
                    type="button"
                    {...handleProps.attributes}
                    {...handleProps.listeners}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <MoveIcon />
                  </button>
                  <div className="list-item__content">
                    <div className="list-item__title">{item.procedureName.trim() || 'Sans nom'}</div>
                    <div className="list-item__meta">
                      {countLabel(item.codes.length, 'étape')}
                      {item.hasVariant ? ', deux versions' : ''}
                    </div>
                  </div>
                  <div className="list-item__actions">
                    <button
                      className="icon-btn-sm danger"
                      type="button"
                      title="Supprimer"
                      onClick={(event) => {
                        event.stopPropagation()
                        handleRemovePortalProcedure(item.id)
                      }}
                    >
                      <DeleteIcon />
                    </button>
                  </div>
                </div>
              )}
            />
          ) : (
            <div className="empty-state">Aucune procédure.</div>
          )}
        </div>
        <ColumnResizer column="list" label="Largeur de la liste" />
      </div>

      <div className="list-card list-card--form">
        <div className="list-card__body">
          {procedure ? (
            <div className="form procedure" key={procedure.id}>
              <label className="form__field">
                <span className="form__label">Nom</span>
                <input
                  className="input input--title"
                  value={procedure.procedureName}
                  onChange={(event) => updateCustomerPortalProcedure(procedure.id, { procedureName: event.target.value })}
                />
              </label>

              <div className="procedure__option">
                <SettingToggle
                  label="Deux versions"
                  description="Par exemple une pour Windows et une pour macOS."
                  checked={Boolean(procedure.hasVariant)}
                  onChange={(hasVariant) => {
                    setPortalProcedureVersionMode(hasVariant ? 'variant' : 'main')
                    updateCustomerPortalProcedure(procedure.id, {
                      hasVariant,
                      variantCodes:
                        hasVariant && !procedure.variantCodes?.length
                          ? [createEmptyPortalCodeLine()]
                          : procedure.variantCodes ?? [],
                    })
                  }}
                />
                {procedure.hasVariant ? (
                  <div className="form__row two">
                    <input
                      className="input"
                      aria-label="Nom de la première version"
                      value={procedure.mainVersionName ?? ''}
                      placeholder="Première version"
                      onChange={(event) => updateCustomerPortalProcedure(procedure.id, { mainVersionName: event.target.value })}
                    />
                    <input
                      className="input"
                      aria-label="Nom de la deuxième version"
                      value={procedure.variantVersionName ?? ''}
                      placeholder="Deuxième version"
                      onChange={(event) => updateCustomerPortalProcedure(procedure.id, { variantVersionName: event.target.value })}
                    />
                  </div>
                ) : null}
              </div>

              <div className="procedure__steps-head">
                <strong>Étapes</strong>
                {procedure.hasVariant ? (
                  <div className="content-mode-tabs" role="tablist">
                    {(['main', 'variant'] as const).map((mode) => (
                      <button
                        key={mode}
                        className={`content-mode-tab${portalProcedureVersionMode === mode ? ' is-active' : ''}`}
                        type="button"
                        role="tab"
                        aria-selected={portalProcedureVersionMode === mode}
                        onClick={() => setPortalProcedureVersionMode(mode)}
                      >
                        {mode === 'main'
                          ? procedure.mainVersionName?.trim() || 'Première version'
                          : procedure.variantVersionName?.trim() || 'Deuxième version'}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <ol className="procedure__steps">{lines.map(renderStep)}</ol>
              <button
                className="btn procedure__add-step"
                type="button"
                onClick={() => addCustomerPortalCodeLine(procedure.id, lineSet)}
              >
                Ajouter une étape
              </button>

              <div className="procedure__option">
                <SettingToggle
                  label="Forward à la fin"
                  checked={Boolean(procedure.showForward)}
                  onChange={(showForward) =>
                    updateCustomerPortalProcedure(procedure.id, {
                      showForward,
                      forwardTarget: showForward ? procedure.forwardTarget ?? '' : '',
                    })
                  }
                />
                {procedure.showForward ? (
                  <input
                    className="input"
                    aria-label="Destinataire du forward"
                    value={procedure.forwardTarget ?? ''}
                    placeholder="À qui ?"
                    onChange={(event) => updateCustomerPortalProcedure(procedure.id, { forwardTarget: event.target.value })}
                  />
                ) : null}
              </div>
            </div>
          ) : (
            <div className="empty-state">Crée une procédure pour commencer.</div>
          )}
        </div>
      </div>
    </div>
  )
}
