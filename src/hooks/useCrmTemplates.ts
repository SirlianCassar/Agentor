import { useCallback, useEffect, useMemo, useState } from 'react'
import { buildCrmTemplateIndex, type CrmTemplateIndexEntry } from '../lib/crmTemplates'

export interface CrmTemplateIndexState {
  org: string
  fetchedAt: string
  entries: CrmTemplateIndexEntry[]
}

export interface CrmTemplateChoice {
  // Off: no template in the search, and nothing read from the CRM on its own.
  enabled: boolean
  // Template ids left out of the search.
  ignored: readonly string[]
}

const asState = (value: unknown): CrmTemplateIndexState | null => {
  const raw = value as Partial<CrmTemplateIndexState> | null
  if (!raw || !Array.isArray(raw.entries) || !raw.entries.length) return null
  return { org: String(raw.org ?? ''), fetchedAt: String(raw.fetchedAt ?? ''), entries: raw.entries }
}

export const crmTemplateIdKey = (id: string) => id.replace(/[{}]/g, '').trim().toLowerCase()

// The harvested index of CRM templates, read from the main process. In the
// browser build there is no bridge, so it stays empty.
export function useCrmTemplates({ enabled, ignored }: CrmTemplateChoice) {
  const api = typeof window !== 'undefined' ? window.agentor : undefined
  const [state, setState] = useState<CrmTemplateIndexState | null>(null)

  useEffect(() => {
    if (!api?.getCrmTemplates) return
    let alive = true
    void api.getCrmTemplates().then((value) => alive && setState(asState(value)))
    const off = api.onCrmTemplates?.((value) => setState(asState(value)))
    return () => {
      alive = false
      off?.()
    }
  }, [api])

  useEffect(() => {
    void api?.setCrmTemplatesEnabled?.(enabled)
  }, [api, enabled])

  const clear = useCallback(async () => {
    await api?.clearCrmTemplates?.()
    setState(null)
  }, [api])

  // Every template the CRM has, for the choice; the search only gets the kept ones.
  const fullIndex = useMemo(() => buildCrmTemplateIndex(state?.entries ?? []), [state])
  const index = useMemo(() => {
    if (!enabled) return buildCrmTemplateIndex([])
    if (!ignored.length) return fullIndex
    const left = new Set(ignored.map(crmTemplateIdKey))
    return buildCrmTemplateIndex((state?.entries ?? []).filter((entry) => !left.has(crmTemplateIdKey(entry.id))))
  }, [enabled, fullIndex, ignored, state])

  return { available: Boolean(api?.getCrmTemplates), state, index, fullIndex, clear }
}
