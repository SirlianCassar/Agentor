import { describe, expect, it } from 'vitest'
import type { CaseContext } from '../../context/caseContext'
import { clientCopyText, productCopyText } from '../caseCopy'

const context = (fields: Record<string, string>) =>
  ({ fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, { value }])) }) as unknown as CaseContext

const client = [
  'Recipient : Camille Exemple',
  'Address :',
  '───────────────────',
  '12 rue Inventée',
  '75000 - Paris',
  'France',
  '───────────────────',
  'Phone : 0600000000',
  'Email : camille@exemple.fr',
].join('\n')

describe('case copy', () => {
  it('writes the product as Cairm does', () => {
    expect(productCopyText(context({ productName: 'T598', serialNumber: 'GS1', purchaseDate: '14/09/2026' }))).toBe('SN : GS1\nDoP : 14/09/2026')
  })

  it('copies the corrected serial number, not the one of the block', () => {
    expect(
      productCopyText(context({ serialNumber: 'GS2', purchaseDate: '14/09/2026', productFull: 'SN : GS1\nDoP : 14/09/2026' })),
    ).toBe('SN : GS2\nDoP : 14/09/2026')
  })

  it('falls back on the block of the CRM when a field is missing', () => {
    expect(productCopyText(context({ serialNumber: 'GS1', productFull: 'SN : GS1\nDoP : 14/09/2026' }))).toBe('SN : GS1\nDoP : 14/09/2026')
    expect(productCopyText(context({ productName: 'T598' }))).toBe('')
  })

  it('copies the client block untouched, else the same lines with the name', () => {
    expect(clientCopyText(context({ customerName: 'Camille Exemple', customerFull: client }))).toBe(client)
    expect(clientCopyText(context({ customerName: 'Camille Exemple' }))).toBe(
      'Recipient : Camille Exemple\nAddress :\n───────────────────\n───────────────────\nPhone : \nEmail : ',
    )
    expect(clientCopyText(context({ country: 'France' }))).toBe('')
  })
})
