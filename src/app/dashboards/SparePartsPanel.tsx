// SKU and spare parts lookup.
import type { Dispatch, SetStateAction } from 'react'
import { UiIcon } from '../../components/UiIcon'
import type { LinkedProduct } from '../appShared'

export interface SparePartsPanelProps {
  activeDashboardSpareProduct: LinkedProduct | null
  activeDashboardSpareProductId: string | null
  dashboardSparePartQuery: string
  filteredProductsWithSpareParts: LinkedProduct[]
  handleCopySparePartSku: (id: string, sku: string) => Promise<void>
  setActiveDashboardSpareProductId: Dispatch<SetStateAction<string | null>>
  setDashboardSparePartQuery: Dispatch<SetStateAction<string>>
  sparePartCopiedId: string | null
}

export function SparePartsPanel({
  activeDashboardSpareProduct,
  activeDashboardSpareProductId,
  dashboardSparePartQuery,
  filteredProductsWithSpareParts,
  handleCopySparePartSku,
  setActiveDashboardSpareProductId,
  setDashboardSparePartQuery,
  sparePartCopiedId,
}: SparePartsPanelProps) {
  const copyButton = (id: string, text: string, label: string, className: string) => (
    <button
      type="button"
      className={`${className}${sparePartCopiedId === id ? ' is-copied' : ''}`}
      title={sparePartCopiedId === id ? 'Copié' : `Copier ${label}`}
      disabled={!text.trim()}
      onClick={() => void handleCopySparePartSku(id, text)}
    >
      {text.trim() ? text : 'Non renseigné'}
    </button>
  )

  return (
    <div className="tool-split">
      <div className="tool-split__list">
        <input
          className="tool-input tool-split__search"
          value={dashboardSparePartQuery}
          onChange={(event) => setDashboardSparePartQuery(event.target.value)}
          placeholder="Produit ou SKU"
          aria-label="Rechercher un produit ou un SKU"
        />
        {filteredProductsWithSpareParts.length ? (
          filteredProductsWithSpareParts.map((product) => (
            <button
              key={product.id}
              className={`tool-item${activeDashboardSpareProductId === product.id ? ' is-active' : ''}`}
              type="button"
              onClick={() => setActiveDashboardSpareProductId(product.id)}
            >
              <span className="tool-item__name">{product.name}</span>
              <span className="tool-item__count">{product.spareParts.length}</span>
            </button>
          ))
        ) : (
          <p className="tool-empty">{dashboardSparePartQuery.trim() ? 'Aucun résultat.' : 'Aucun SKU configuré.'}</p>
        )}
      </div>

      <div className="tool-split__detail">
        {activeDashboardSpareProduct ? (
          <>
            <header className="tool-head">
              <h2>{activeDashboardSpareProduct.name}</h2>
              <GuideState available={activeDashboardSpareProduct.packingGuideAvailable} label="Packing guide" />
            </header>
            {activeDashboardSpareProduct.spareParts.length ? (
              <ul className="sku-list">
                {activeDashboardSpareProduct.spareParts.map((sparePart) => (
                  <li key={sparePart.id}>
                    {copyButton(`${sparePart.id}:name`, sparePart.name, 'le nom', 'sku-list__name')}
                    <GuideState available={sparePart.guideAvailable} label="Guide" />
                    {copyButton(sparePart.id, sparePart.sku, 'le SKU', 'sku-list__sku')}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tool-empty">Aucun SKU pour ce produit.</p>
            )}
          </>
        ) : (
          <p className="tool-empty">Choisis un produit pour voir ses références.</p>
        )}
      </div>
    </div>
  )
}

function GuideState({ available, label }: { available: boolean; label: string }) {
  return (
    <span className={`guide-state${available ? ' is-available' : ''}`} title={`${label} ${available ? 'disponible' : 'indisponible'}`}>
      <UiIcon name={available ? 'check' : 'close'} weight="bold" />
      {label}
    </span>
  )
}
