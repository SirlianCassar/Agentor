import { describe, expect, it } from 'vitest'
import { siteIconUrl } from '../quickLinkIcon'

describe('quick link icon', () => {
  it('asks the site for its icon, without the path of the link', () => {
    expect(siteIconUrl(' https://exemple.fr/main.aspx?id=1 ')).toBe('https://exemple.fr/favicon.ico')
  })

  it('asks nothing for a link that is not a web page', () => {
    expect(siteIconUrl('')).toBeNull()
    expect(siteIconUrl('exemple')).toBeNull()
    expect(siteIconUrl('mailto:a@exemple.fr')).toBeNull()
  })
})
