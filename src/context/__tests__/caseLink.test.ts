import { describe, expect, it } from 'vitest'
import { parseBridgeMessage } from '../bridgeMessages'
import { resolveContextForCase } from '../caseContext'
import { caseLink } from '../caseLink'

const id = '11111111-2222-4333-8444-555555555555'
const app = 'aaaaaaaa-2222-4333-8444-555555555555'
const page = `https://exemple.crm4.dynamics.com/main.aspx?appid=${app}&pagetype=entityrecord&etn=incident&id=${id}`

describe('case link', () => {
  it('keeps the CRM and its application, and nothing else', () => {
    expect(caseLink(page, id)).toBe(page)
    expect(caseLink(`https://exemple.crm4.dynamics.com/main.aspx?appid=${app}&pagetype=dashboard&x=1#y`, `{${id.toUpperCase()}}`)).toBe(page)
    expect(caseLink('https://exemple.crm4.dynamics.com', id)).toBe(page.replace(`appid=${app}&`, ''))
  })

  it('refuses anything that is not a CRM page', () => {
    for (const address of ['', null, 'crm', 'http://exemple.crm4.dynamics.com/', 'https://dynamics.com.exemple.fr/', 'file:///x']) {
      expect(caseLink(address, id)).toBeUndefined()
    }
    expect(caseLink(page, 'pas-un-dossier')).toBeUndefined()
  })

  it('comes with the case and survives a message without it', () => {
    const read = (url?: string) => {
      const result = parseBridgeMessage({ protocol: 1, type: 'case.observed', caseKey: { id, url }, observations: [] })
      if (!result.ok) throw new Error(result.error)
      return result.message.caseKey
    }
    const first = resolveContextForCase(null, read(page), '2026-12-17T08:00:00.000Z')
    expect(first.caseKey.url).toBe(page)
    expect(resolveContextForCase(first, read(), '2026-12-17T08:01:00.000Z').caseKey.url).toBe(page)
    expect(read('https://ailleurs.fr/').url).toBeUndefined()
  })
})
