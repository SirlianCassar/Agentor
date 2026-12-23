import { describe, expect, it } from 'vitest'
import { parsePortalCatalog, parseBridgeJobResult } from '../../context/bridgeJobs'
import { applyPortalImport, planPortalImport, portalImportError } from '../portalCatalog'
import type { ProductCatalogItem } from '../types'

const groups: ProductCatalogItem[] = [
  { id: 'g1', name: 'T598', spareParts: [{ id: 'p1', name: 'Pédalier', sku: '4060 300', guideAvailable: true }] },
]

const catalog = parsePortalCatalog({
  source: 'https://portalwd.guillemot.fr/ts_product/frmtable_product/',
  readAt: '2026-12-23T10:00:00.000Z',
  products: [
    { name: 't598 ', parts: [{ sku: '4060300', name: 'Pédalier' }, { sku: '4060301', name: 'Câble USB' }, { sku: '4060301', name: 'doublon' }] },
    { name: 'T.Flight Hotas 4', parts: [{ sku: ' 2960 720 ', name: 'Manette' }, { sku: '', name: 'sans SKU' }] },
    { name: '', parts: [{ sku: '1', name: 'sans produit' }] },
  ],
})!

describe('Portal catalog', () => {
  it('keeps products with a name and parts with a SKU, once each', () => {
    expect(catalog.products.map((product) => [product.name, product.parts.map((part) => part.sku)])).toEqual([
      ['t598', ['4060300', '4060301']],
      ['T.Flight Hotas 4', ['2960720']],
    ])
    expect(parsePortalCatalog({ products: 'x' })).toBeNull()
  })

  it('reads a portal.products job result', () => {
    const parsed = parseBridgeJobResult('portal.products', { protocol: 2, ok: true, data: { products: [] } })
    expect(parsed.ok && parsed.result.ok && parsed.result.outcome.kind).toBe('portal.products')
  })

  it('sets the Portal against the SKU groups', () => {
    const plan = planPortalImport(catalog, groups)
    const t598 = plan.find((product) => product.groupId === 'g1')!
    expect(t598.parts.map((part) => [part.sku, part.existing])).toEqual([['4060300', true], ['4060301', false]])
    expect(plan.find((product) => product.name === 'T.Flight Hotas 4')?.groupId).toBeNull()
  })

  it('adds the chosen parts to the group of the same name, or to a new group', () => {
    const plan = planPortalImport(catalog, groups)
    const chosen = new Set(plan.flatMap((product) => product.parts.map((part) => part.id)))
    let n = 0
    const result = applyPortalImport(plan, groups, chosen, (kind) => `${kind}-${(n += 1)}`)
    expect(result.addedParts).toBe(2)
    expect(result.addedGroups).toBe(1)
    expect(result.groups[0].spareParts.map((part) => part.sku)).toEqual(['4060 300', '4060301'])
    expect(result.groups[1]).toMatchObject({ name: 'T.Flight Hotas 4', spareParts: [{ sku: '2960720', name: 'Manette' }] })
    expect(groups[0].spareParts).toHaveLength(1)
  })

  it('leaves out what is unchecked', () => {
    const plan = planPortalImport(catalog, groups)
    const result = applyPortalImport(plan, groups, new Set(), () => 'x')
    expect(result).toMatchObject({ addedParts: 0, addedGroups: 0 })
  })

  it('says why the Portal gave nothing', () => {
    const fallback = (reason: string) => `autre:${reason}`
    expect(portalImportError('no-browser', fallback)).toMatch(/Aucune page Portal/)
    expect(portalImportError('empty-portal:12/3', fallback)).toBe('Page Portal lue : 12 fiches liées, 3 ouvertes, aucune pièce trouvée.')
    expect(portalImportError('empty-portal:0/0', fallback)).toBe('Page Portal lue, mais aucun produit ni aucune pièce trouvés.')
    expect(portalImportError('queue-full', fallback)).toBe('autre:queue-full')
  })
})
