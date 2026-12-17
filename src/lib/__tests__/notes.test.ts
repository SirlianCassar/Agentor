import { describe, expect, it } from 'vitest'
import { normalizeDashboardNews } from '../dashboardData'
import { linkHost, noteTitle, withScheme } from '../notes'

describe('notes', () => {
  it('keeps the old news as notes', () => {
    expect(normalizeDashboardNews([{ id: 'a', date: '2026-01-01', title: 'T', content: 'C' }])[0].kind).toBe('note')
    expect(normalizeDashboardNews([{ id: 'b', kind: 'link', content: 'https://exemple.fr' }])[0].kind).toBe('link')
    expect(normalizeDashboardNews([{ id: 'c', kind: 'autre' }])[0].kind).toBe('note')
  })

  it('completes an address typed without its scheme', () => {
    expect(withScheme(' exemple.fr/page ')).toBe('https://exemple.fr/page')
    expect(withScheme('http://exemple.fr')).toBe('http://exemple.fr')
    expect(withScheme('mailto:a@exemple.fr')).toBe('mailto:a@exemple.fr')
  })

  it('names an item without a title', () => {
    const base = { id: 'a', date: '', title: '' }
    expect(noteTitle({ ...base, kind: 'link', content: 'https://www.exemple.fr/a' })).toBe('exemple.fr')
    expect(noteTitle({ ...base, kind: 'copy', content: '\nBonjour\nsuite' })).toBe('Bonjour')
    expect(linkHost('mailto:a@exemple.fr?subject=x')).toBe('a@exemple.fr')
  })
})
