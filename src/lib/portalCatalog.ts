/* Products and spare parts read on the Portal, merged into the SKU groups.

   A Portal product is a SKU group of the same name, accents, case and spacing
   aside; a part is the same part when its SKU is the same, spaces aside. Nothing
   already in Agentor is changed: what is new is added, the rest is shown as
   already there. */
import type { PortalCatalog } from '../context/bridgeJobs'
import type { ProductCatalogItem, SparePart } from './types'

const fold = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

export const portalSkuKey = (sku: string) => sku.replace(/\s+/g, '').toUpperCase()

export const portalPartId = (productName: string, sku: string) => `${fold(productName)}::${portalSkuKey(sku)}`

export interface PortalImportPart {
  id: string
  sku: string
  name: string
  // Already in the SKU group of that name.
  existing: boolean
}

export interface PortalImportProduct {
  key: string
  name: string
  // The SKU group it lands in, when one has the same name.
  groupId: string | null
  parts: PortalImportPart[]
}

/** What the Portal brings, set against the SKU groups Agentor already has. */
export function planPortalImport(catalog: PortalCatalog, groups: ProductCatalogItem[]): PortalImportProduct[] {
  const byName = new Map(groups.map((group) => [fold(group.name), group]))
  const merged = new Map<string, PortalImportProduct>()
  for (const product of catalog.products) {
    const key = fold(product.name)
    if (!key) continue
    const group = byName.get(key) ?? null
    const known = new Set((group?.spareParts ?? []).map((part) => portalSkuKey(part.sku)))
    const entry = merged.get(key) ?? { key, name: product.name, groupId: group?.id ?? null, parts: [] }
    const listed = new Set(entry.parts.map((part) => portalSkuKey(part.sku)))
    for (const part of product.parts) {
      const sku = portalSkuKey(part.sku)
      if (!sku || listed.has(sku)) continue
      listed.add(sku)
      entry.parts.push({ id: portalPartId(product.name, sku), sku: part.sku, name: part.name, existing: known.has(sku) })
    }
    merged.set(key, entry)
  }
  return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

/** Adds the chosen parts: to the group of the same name, or to a new group. */
export function applyPortalImport(
  plan: PortalImportProduct[],
  groups: ProductCatalogItem[],
  chosen: Set<string>,
  makeId: (kind: 'product' | 'part') => string,
): { groups: ProductCatalogItem[]; addedParts: number; addedGroups: number } {
  let addedParts = 0
  let addedGroups = 0
  const next = groups.map((group) => ({ ...group }))
  for (const product of plan) {
    const parts: SparePart[] = product.parts
      .filter((part) => !part.existing && chosen.has(part.id))
      .map((part) => ({ id: makeId('part'), name: part.name || part.sku, sku: part.sku, guideAvailable: false }))
    if (!parts.length) continue
    addedParts += parts.length
    const group = product.groupId ? next.find((item) => item.id === product.groupId) : undefined
    if (group) {
      group.spareParts = [...group.spareParts, ...parts]
      continue
    }
    addedGroups += 1
    next.push({ id: makeId('product'), name: product.name, spareParts: parts })
  }
  return { groups: next, addedParts, addedGroups }
}

/* Why the Portal could not be read, in the agent's words. A refusal of the
   bridge comes as its reason; `empty-portal:<sheets>/<read>` carries what the
   page linked to and what could be opened. */
export function portalImportError(reason: string, fallback: (reason: string) => string): string {
  if (reason === 'no-browser') {
    return 'Aucune page Portal n’a répondu. Ouvrir sur portalwd.guillemot.fr une fiche produit ou la liste des produits, avec Agentor Bridge 2.0.60 ou plus récent.'
  }
  if (reason === 'timeout') return 'Le Portal n’a pas fini la lecture à temps : trop de fiches à ouvrir.'
  if (reason === 'bridge-off') return 'Agentor Bridge est désactivé : Paramètres › Agentor Bridge.'
  if (reason === 'unknown-kind') return 'Agentor Bridge est trop ancien pour lire le Portal : installer la version 2.0.60.'
  if (reason.startsWith('empty-portal')) {
    const [sheets, opened] = reason.slice('empty-portal:'.length).split('/').map(Number)
    if (Number.isFinite(sheets) && sheets > 0) {
      return `Page Portal lue : ${sheets} fiche${sheets > 1 ? 's' : ''} liée${sheets > 1 ? 's' : ''}, ${opened || 0} ouverte${(opened || 0) > 1 ? 's' : ''}, aucune pièce trouvée.`
    }
    return 'Page Portal lue, mais aucun produit ni aucune pièce trouvés.'
  }
  return fallback(reason)
}

/** The plan cannot be imported when no product brought a single part. */
export const portalPlanPartCount = (plan: PortalImportProduct[]) =>
  plan.reduce((sum, product) => sum + product.parts.length, 0)
