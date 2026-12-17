import { describe, expect, it } from 'vitest'
import { mergeData } from '../appData'
import { defaultData } from '../defaults'
import { normalizeCustomQuickLinks, quickLinkAddress, resolveQuickLinks } from '../quickLinks'
import { normalizeData } from '../utils'

describe('quick links', () => {
  it('keeps the five links as they were without any change', () => {
    const links = resolveQuickLinks({ quickLinkUrls: { crm: 'https://crm.exemple.fr' } })
    expect(links.map((link) => link.label)).toEqual(['CRM', 'ShareConseiller', 'Global Action', 'Portal', 'AssistBot'])
    expect(links[0].url).toBe('https://crm.exemple.fr')
  })

  it('renames a link, and takes its first name back when the field is empty', () => {
    expect(resolveQuickLinks({ quickLinkLabels: { crm: 'Dynamics' } })[0].label).toBe('Dynamics')
    expect(resolveQuickLinks({ quickLinkLabels: { crm: ' ' } })[0].label).toBe('CRM')
  })

  it('adds the links of the user, once they have an address', () => {
    const links = resolveQuickLinks({
      customQuickLinks: [
        { id: 'a', label: 'Wiki', url: 'https://wiki.exemple.fr' },
        { id: 'b', label: '', url: 'www.exemple.fr/page' },
        { id: 'c', label: 'Vide', url: '' },
      ],
    }).slice(5)
    expect(links).toEqual([
      { id: 'a', label: 'Wiki', icon: '', url: 'https://wiki.exemple.fr' },
      { id: 'b', label: 'exemple.fr', icon: '', url: 'https://www.exemple.fr/page' },
    ])
  })

  it('leaves an address with its protocol untouched', () => {
    expect(quickLinkAddress(' mailto:a@exemple.fr ')).toBe('mailto:a@exemple.fr')
    expect(quickLinkAddress('http://localhost:80')).toBe('http://localhost:80')
    expect(quickLinkAddress('')).toBe('')
  })

  it('drops unreadable, double and reserved entries', () => {
    expect(normalizeCustomQuickLinks('x')).toEqual([])
    expect(normalizeCustomQuickLinks([null, { label: 'sans id' }, { id: 'crm' }, { id: 'a', label: 3 }, { id: 'a' }])).toEqual([
      { id: 'a', label: '', url: '' },
    ])
  })

  it('is read back from a saved file, and keeps both sides of a merged import', () => {
    const saved = (id: string) =>
      normalizeData(
        { ...defaultData, settings: { ...defaultData.settings, customQuickLinks: [{ id, label: id, url: 'https://exemple.fr' }] } },
        defaultData,
      )
    expect(mergeData(saved('a'), saved('b')).settings.customQuickLinks.map((link) => link.id).sort()).toEqual(['a', 'b'])
  })
})
