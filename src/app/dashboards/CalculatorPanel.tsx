// Price calculator: the spare parts (price, Standard and Express shipping,
// import fee) and the extra fees on one side, the totals with and without VAT
// for each shipping option on the other, below when there is no room.
import type { ClipboardEvent } from 'react'
import { UiIcon } from '../../components/UiIcon'
import {
  DASHBOARD_CALCULATOR_SHIPPING_OPTIONS,
  type DashboardCalculatorCopyKey,
  type DashboardCalculatorFee,
  type DashboardCalculatorItem,
  type DashboardCalculatorPriceField,
  type DashboardCalculatorTotals,
  getDashboardCalculatorQuantity,
} from '../../lib/calculator'
import { formatEuroAmount } from '../../lib/formatting'

export interface CalculatorPanelProps {
  items: DashboardCalculatorItem[]
  fees: DashboardCalculatorFee[]
  totals: DashboardCalculatorTotals
  copiedKey: DashboardCalculatorCopyKey | null
  onAddItem: () => void
  onUpdateItem: (id: string, field: DashboardCalculatorPriceField, value: string) => void
  onAdjustQuantity: (id: string, delta: number) => void
  onRemoveItem: (id: string) => void
  onAddFee: (label?: string) => void
  onUpdateFee: (id: string, field: 'label' | 'amount', value: string) => void
  onRemoveFee: (id: string) => void
  onCopy: (key: DashboardCalculatorCopyKey, value: number) => Promise<void>
  // Reads the clipboard and fills a part from a Cairm Portal copy.
  onPasteFromPortal: () => void
  // Text pasted into a part's field; true when it was a Portal copy and filled the part.
  onPasteTextIntoItem: (text: string, id: string) => boolean
}

const priceFields: Array<{ field: DashboardCalculatorPriceField; label: string; aria: string; placeholder: string }> = [
  { field: 'productPrice', label: 'Prix TTC', aria: 'Prix de la pièce', placeholder: '19,99' },
  { field: 'standardShipping', label: 'Standard', aria: 'Livraison standard', placeholder: '6,90' },
  { field: 'expressShipping', label: 'Express', aria: 'Livraison express', placeholder: '19,90' },
  { field: 'importFee', label: 'Import', aria: "Frais d'import", placeholder: '0,00' },
]

export function CalculatorPanel({
  items,
  fees,
  totals,
  copiedKey,
  onAddItem,
  onUpdateItem,
  onAdjustQuantity,
  onRemoveItem,
  onUpdateFee,
  onRemoveFee,
  onCopy,
  onPasteFromPortal,
  onPasteTextIntoItem,
}: CalculatorPanelProps) {
  const amount = (key: DashboardCalculatorCopyKey, value: number, label: string) => (
    <button
      type="button"
      className={`calc-amount${copiedKey === key ? ' is-copied' : ''}`}
      title={`Copier ${label}`}
      aria-label={`Copier ${label}`}
      onClick={() => void onCopy(key, value)}
    >
      {formatEuroAmount(value)}
    </button>
  )
  const resultRow = (
    label: string,
    copyLabel: string,
    ht: number,
    ttc: number,
    keys: [DashboardCalculatorCopyKey, DashboardCalculatorCopyKey],
    total = false,
  ) => (
    <div className={`calc-result${total ? ' is-total' : ''}`}>
      <span>{label}</span>
      {amount(keys[0], ht, `${copyLabel} HT`)}
      {amount(keys[1], ttc, `${copyLabel} TTC`)}
    </div>
  )
  const pasteIntoItem = (id: string) => (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData('text/plain')
    if (text.includes('\n') && onPasteTextIntoItem(text, id)) event.preventDefault()
  }

  return (
    <div className="calc">
      <div className="calc__input">
        <div className="tool__bar">
          <button className="tool-btn" type="button" onClick={onAddItem}>
            <UiIcon name="add" weight="bold" />
            Pièce
          </button>
          <button
            className="tool-btn"
            type="button"
            title="Remplir une pièce avec le prix copié dans Portal (bouton copier de Cairm)"
            onClick={onPasteFromPortal}
          >
            Coller depuis Portal
          </button>
        </div>
        {items.map((item, index) => {
          const quantity = getDashboardCalculatorQuantity(item.quantity)
          const name = item.partName.trim()
          const sku = item.sku.trim()
          return (
            <section className="calc-item" key={item.id} aria-label={name || `Pièce ${index + 1}`}>
              <header>
                <h3 title={name || undefined}>{name || `Pièce ${index + 1}`}</h3>
                {sku ? <span className="calc-item__sku">{sku}</span> : null}
                <div className="calc-quantity" role="group" aria-label={`Quantité ligne ${index + 1}`}>
                  <button
                    type="button"
                    title="Réduire la quantité"
                    aria-label={`Réduire la quantité ligne ${index + 1}`}
                    disabled={quantity <= 1}
                    onClick={() => onAdjustQuantity(item.id, -1)}
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    title="Augmenter la quantité"
                    aria-label={`Augmenter la quantité ligne ${index + 1}`}
                    disabled={quantity >= 99}
                    onClick={() => onAdjustQuantity(item.id, 1)}
                  >
                    +
                  </button>
                </div>
                <button
                  className="tool-icon-btn tool-icon-btn--danger"
                  type="button"
                  title="Supprimer cette pièce"
                  aria-label={`Supprimer la pièce ${index + 1}`}
                  onClick={() => onRemoveItem(item.id)}
                >
                  <UiIcon name="delete" weight="regular" />
                </button>
              </header>
              <div className="calc-item__fields">
                {priceFields.map(({ field, label, aria, placeholder }) => (
                  <label className="calc-field" key={field}>
                    <span>{label}</span>
                    <input
                      className="tool-input"
                      value={item[field]}
                      onChange={(event) => onUpdateItem(item.id, field, event.target.value)}
                      onPaste={pasteIntoItem(item.id)}
                      placeholder={placeholder}
                      inputMode="decimal"
                      aria-label={`${aria} ligne ${index + 1}`}
                    />
                  </label>
                ))}
              </div>
            </section>
          )
        })}
        {fees.length ? (
          <section className="calc-fees" aria-label="Frais">
            <h3>Frais</h3>
            {fees.map((fee, index) => (
              <div className="calc-fee" key={fee.id}>
                <input
                  className="tool-input"
                  value={fee.label}
                  onChange={(event) => onUpdateFee(fee.id, 'label', event.target.value)}
                  placeholder="Nom des frais"
                  aria-label={`Nom des frais ${index + 1}`}
                />
                <input
                  className="tool-input"
                  value={fee.amount}
                  onChange={(event) => onUpdateFee(fee.id, 'amount', event.target.value)}
                  placeholder="0,00"
                  inputMode="decimal"
                  aria-label={`Montant des frais ${index + 1}`}
                />
                <button
                  className="tool-icon-btn tool-icon-btn--danger"
                  type="button"
                  title="Retirer ces frais"
                  aria-label={`Retirer les frais ${index + 1}`}
                  onClick={() => onRemoveFee(fee.id)}
                >
                  <UiIcon name="delete" weight="regular" />
                </button>
              </div>
            ))}
          </section>
        ) : null}
      </div>

      <section className="calc__results" aria-label="Totaux">
        <div className="calc-result calc-result--head" aria-hidden="true">
          <span />
          <span>HT</span>
          <span>TTC</span>
        </div>
        {resultRow('Pièces', 'pièces', totals.productsHt, totals.productsTtc, ['productsHt', 'productsTtc'])}
        {fees.length ? resultRow('Frais', 'frais', totals.feesHt, totals.feesTtc, ['feesHt', 'feesTtc']) : null}
        {DASHBOARD_CALCULATOR_SHIPPING_OPTIONS.map(({ option, label }) => {
          const optionTotals = totals[option]
          const lower = label.toLowerCase()
          return (
            <div className="calc-option" key={option} role="group" aria-label={`Livraison ${lower}`}>
              {resultRow(
                `Livraison ${lower}`,
                `livraison ${lower}`,
                optionTotals.shippingHt,
                optionTotals.shippingTtc,
                [`${option}ShippingHt`, `${option}ShippingTtc`],
              )}
              {resultRow(
                `Total ${lower}`,
                `total ${lower}`,
                optionTotals.totalHt,
                optionTotals.totalTtc,
                [`${option}TotalHt`, `${option}TotalTtc`],
                true,
              )}
              {optionTotals.incomplete ? <p className="calc-option__warning">Une pièce n’a pas de prix de livraison {lower}.</p> : null}
            </div>
          )
        })}
        <p className="calc__rule">
          Livraison : la plus chère en entier, les suivantes à moitié prix
          {totals.hasImportFee ? ", frais d'import inclus" : ''}.
        </p>
      </section>
    </div>
  )
}
