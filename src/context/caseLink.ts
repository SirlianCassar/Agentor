// Address of a case in the CRM. It is always rebuilt from its parts, so that
// nothing else found in an address is kept or opened.
import { normalizeCaseId } from './caseContext'

const APP_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

// `address`: any page of the CRM, the case itself or the CRM quick link.
export function caseLink(address: unknown, caseId: unknown): string | undefined {
  const id = normalizeCaseId(caseId)
  if (!id || typeof address !== 'string') return undefined
  let page: URL
  try {
    page = new URL(address)
  } catch {
    return undefined
  }
  if (page.protocol !== 'https:' || !page.hostname.endsWith('.dynamics.com')) return undefined
  const appId = page.searchParams.get('appid') ?? ''
  const app = APP_ID.test(appId) ? `appid=${appId.toLowerCase()}&` : ''
  return `https://${page.hostname}/main.aspx?${app}pagetype=entityrecord&etn=incident&id=${id}`
}
