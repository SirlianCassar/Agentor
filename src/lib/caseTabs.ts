/* Case tabs: one tab per case opened in the CRM. A tab stays until the user
   closes it; a pinned tab is locked and cannot be closed. The last closed tabs
   can be opened again with their drafts. Pure state logic; App holds the live
   working set of the active tab and swaps it in and out. */
import { normalizeRqtNumber, onlyRqtContext, type CaseContext } from '../context/caseContext'
import { caseLink } from '../context/caseLink'
import { createEmptyDraftBoxSlot, type DraftBoxSlot } from './taskDraft'
import { normalizeMarks } from './textMarks'

export const CLOSED_TABS_LIMIT = 10

export interface CaseTabKey {
  id: string
  number?: string
  // Page of the case in the CRM.
  url?: string
}

export interface CaseTab {
  id: string
  caseKey: CaseTabKey | null
  // Saved working set; stale for the active tab, whose content lives in App.
  workspace: DraftBoxSlot
  createdAt: string
  // Last case values seen for this tab.
  context?: CaseContext | null
  // Locked: the tab cannot be closed.
  pinned?: boolean
}

export interface ClosedCaseTab {
  caseKey: CaseTabKey | null
  workspace: DraftBoxSlot
  // Last case values seen. Kept in memory only.
  context?: CaseContext | null
  closedAt: string
}

export interface CaseTabsState {
  // Never empty.
  tabs: CaseTab[]
  activeId: string
  // Newest first.
  closed: ClosedCaseTab[]
}

// Tells whether a working set holds a draft worth keeping (App knows the task skeletons).
export type WorkspaceFilled = (workspace: DraftBoxSlot) => boolean

let counter = 0
const newTabId = () => `case-tab-${Date.now().toString(36)}-${(counter += 1)}`

export const createCaseTab = (caseKey: CaseTabKey | null = null, now = new Date().toISOString()): CaseTab => ({
  id: newTabId(),
  caseKey,
  workspace: createEmptyDraftBoxSlot(),
  createdAt: now,
})

export const createCaseTabsState = (): CaseTabsState => {
  const tab = createCaseTab()
  return { tabs: [tab], activeId: tab.id, closed: [] }
}

export const activeCaseTab = (state: CaseTabsState) =>
  state.tabs.find((tab) => tab.id === state.activeId) ?? state.tabs[0]

export const findCaseTab = (state: CaseTabsState, caseId: string) =>
  state.tabs.find((tab) => tab.caseKey?.id === caseId)

export const caseTabLabel = (caseKey: CaseTabKey | null, filled: boolean) =>
  normalizeRqtNumber(caseKey?.number) || (caseKey ? 'RQT sans numéro' : filled ? 'Brouillon' : 'En attente')

// Stores the working set of a tab (the one being left).
export const saveTabWorkspace = (state: CaseTabsState, tabId: string, workspace: DraftBoxSlot): CaseTabsState => ({
  ...state,
  tabs: state.tabs.map((tab) => (tab.id === tabId ? { ...tab, workspace } : tab)),
})

export const setActiveCaseTab = (state: CaseTabsState, tabId: string): CaseTabsState =>
  state.tabs.some((tab) => tab.id === tabId) ? { ...state, activeId: tabId } : state

// A tab without a case or a draft, waiting for one. The active one first.
const findBlankTab = (state: CaseTabsState, isFilled: WorkspaceFilled) => {
  const isBlank = (tab: CaseTab) => !tab.caseKey && !isFilled(tab.workspace)
  const active = activeCaseTab(state)
  return isBlank(active) ? active : state.tabs.find(isBlank)
}

// The functions below need the live working set of the active tab in the state.

// Shows a content in the waiting tab when there is one, else in a new last
// tab, and activates it. The other tabs are never replaced.
const openContent = (
  state: CaseTabsState,
  content: Pick<ClosedCaseTab, 'caseKey' | 'workspace' | 'context'>,
  isFilled: WorkspaceFilled,
): CaseTabsState => {
  const { caseKey, workspace, context } = content
  const blank = findBlankTab(state, isFilled)
  const tab = { ...(blank ?? createCaseTab()), caseKey, workspace, context: context ?? null }
  return {
    ...state,
    tabs: blank ? state.tabs.map((item) => (item.id === blank.id ? tab : item)) : [...state.tabs, tab],
    activeId: tab.id,
  }
}

// « + »: a draft without a case. The waiting tab is used again.
export const openBlankTab = (state: CaseTabsState, isFilled: WorkspaceFilled): CaseTabsState =>
  openContent(state, { caseKey: null, workspace: createEmptyDraftBoxSlot() }, isFilled)

// Opens an entry of the closed tabs again (0 = the last closed one).
export const reopenClosedTab = (state: CaseTabsState, index: number, isFilled: WorkspaceFilled): CaseTabsState => {
  const entry = state.closed[index]
  if (!entry) return state
  return openContent({ ...state, closed: state.closed.filter((item) => item !== entry) }, entry, isFilled)
}

// A case opened in the CRM: its tab when it has one, else its closed tab with
// the draft, else a new tab.
export const showCaseTab = (state: CaseTabsState, caseKey: CaseTabKey, isFilled: WorkspaceFilled): CaseTabsState => {
  const existing = findCaseTab(state, caseKey.id)
  if (existing) return { ...state, activeId: existing.id }
  const closedIndex = state.closed.findIndex((item) => item.caseKey?.id === caseKey.id)
  if (closedIndex !== -1) return reopenClosedTab(state, closedIndex, isFilled)
  return openContent(state, { caseKey, workspace: createEmptyDraftBoxSlot() }, isFilled)
}

// Closes a tab; a case or a draft joins the closed tabs. The next tab on the
// right takes over, else the one on the left, else a new waiting tab.
export const closeCaseTab = (
  state: CaseTabsState,
  tabId: string,
  isFilled: WorkspaceFilled,
  now = new Date().toISOString(),
): CaseTabsState => {
  const index = state.tabs.findIndex((item) => item.id === tabId)
  const tab = state.tabs[index]
  if (!tab || tab.pinned) return state
  const { caseKey, workspace, context } = tab
  const closed =
    caseKey || isFilled(workspace)
      ? [{ caseKey, workspace, context: context ?? null, closedAt: now }, ...state.closed].slice(0, CLOSED_TABS_LIMIT)
      : state.closed
  const rest = state.tabs.filter((item) => item.id !== tabId)
  const tabs = rest.length ? rest : [createCaseTab(null, now)]
  return {
    tabs,
    activeId: state.activeId === tabId ? (tabs[index] ?? tabs[tabs.length - 1]).id : state.activeId,
    closed,
  }
}

export const togglePinnedTab = (state: CaseTabsState, tabId: string): CaseTabsState => ({
  ...state,
  tabs: state.tabs.map((tab) => (tab.id === tabId ? { ...tab, pinned: !tab.pinned } : tab)),
})

// Keeps the last values seen for the case in its tab, open or closed.
export const rememberCaseContext = (state: CaseTabsState, context: CaseContext): CaseTabsState => {
  let changed = false
  const remember = <T extends { caseKey: CaseTabKey | null; context?: CaseContext | null }>(item: T): T => {
    if (!item.caseKey || item.caseKey.id !== context.caseKey.id) return item
    changed = true
    const number = normalizeRqtNumber(context.caseKey.number) ?? normalizeRqtNumber(item.caseKey.number)
    const url = context.caseKey.url ?? item.caseKey.url
    return { ...item, context, caseKey: { id: item.caseKey.id, ...(number ? { number } : {}), ...(url ? { url } : {}) } }
  }
  const tabs = state.tabs.map(remember)
  const closed = state.closed.map(remember)
  return changed ? { ...state, tabs, closed } : state
}

// Whether the case received must be shown. Closing its tab holds until the case
// is opened again in the CRM. The case kept from the last session only takes a
// waiting tab: it never moves away from the tab in use.
export const shouldShowCase = (
  state: CaseTabsState,
  context: CaseContext,
  origin: 'stored' | 'live',
  isFilled: WorkspaceFilled,
) => {
  const caseId = context.caseKey.id
  const closed = state.closed.find((item) => item.caseKey?.id === caseId)
  if (closed && !(Date.parse(context.openedAt) > Date.parse(closed.closedAt))) return false
  return origin === 'live' || (!findCaseTab(state, caseId) && Boolean(findBlankTab(state, isFilled)))
}

// The case a tab works on: the live case when it is the same one, else the
// last values seen for it. A tab without a case has none.
export const caseForTab = (
  tab: Pick<CaseTab, 'caseKey' | 'context'> | undefined,
  live: CaseContext | null,
): CaseContext | null => {
  if (!tab?.caseKey) return null
  if (live && live.caseKey.id === tab.caseKey.id) return live
  return tab.context ?? null
}

// Saved form: the drafts and the case keys. The case values only for an open tab.
export const serializeCaseTabs = (state: CaseTabsState) =>
  JSON.stringify({
    version: 3,
    activeId: state.activeId,
    tabs: state.tabs.map(({ id, caseKey, workspace, createdAt, context, pinned }) => ({
      id,
      caseKey,
      workspace,
      createdAt,
      ...(pinned ? { pinned } : {}),
      ...(context ? { context } : {}),
    })),
    closed: state.closed.map(({ caseKey, workspace, closedAt }) => ({ caseKey, workspace, closedAt })),
  })

const parseContext = (raw: unknown, caseId: string | undefined): CaseContext | null => {
  if (!raw || typeof raw !== 'object' || !caseId) return null
  const context = raw as CaseContext
  return context.schema === 'agentor.case-context/1' &&
    context.caseKey?.id === caseId &&
    context.fields &&
    typeof context.fields === 'object'
    ? onlyRqtContext(context)
    : null
}

const asString = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback)

const parseWorkspace = (raw: unknown): DraftBoxSlot => {
  const empty = createEmptyDraftBoxSlot()
  if (!raw || typeof raw !== 'object') return empty
  const item = raw as Partial<DraftBoxSlot>
  const taskBoxes = Array.isArray(item.taskBoxes)
    ? empty.taskBoxes.map((box, index) => {
        const source = item.taskBoxes?.[index] as Partial<typeof box> | undefined
        return { task: asString(source?.task), savedAt: asString(source?.savedAt) }
      })
    : empty.taskBoxes
  const email = asString(item.email)
  const emailMarks = normalizeMarks(item.emailMarks, email.length)
  return {
    email,
    ...(emailMarks.length ? { emailMarks } : {}),
    notes: asString(item.notes),
    task: asString(item.task),
    taskSkeletonEnabled: item.taskSkeletonEnabled !== false,
    taskBoxes,
    activeTaskBoxIndex: item.activeTaskBoxIndex === 1 ? 1 : 0,
    savedAt: asString(item.savedAt),
  }
}

const parseCaseKey = (raw: unknown): CaseTabKey | null => {
  const key = raw as Record<string, unknown> | null | undefined
  if (!key || typeof key !== 'object' || !asString(key.id)) return null
  const number = normalizeRqtNumber(key.number)
  const url = caseLink(key.url, key.id)
  return { id: asString(key.id), ...(number ? { number } : {}), ...(url ? { url } : {}) }
}

const parseClosed = (raw: unknown, taken: Set<string>): ClosedCaseTab[] => {
  if (!Array.isArray(raw)) return []
  const closed: ClosedCaseTab[] = []
  for (const entry of raw) {
    if (closed.length >= CLOSED_TABS_LIMIT) break
    if (!entry || typeof entry !== 'object') continue
    const item = entry as Record<string, unknown>
    const caseKey = parseCaseKey(item.caseKey)
    if (caseKey && taken.has(caseKey.id)) continue
    if (caseKey) taken.add(caseKey.id)
    // `viewedAt`: the last cases of version 2.
    closed.push({ caseKey, workspace: parseWorkspace(item.workspace), closedAt: asString(item.closedAt) || asString(item.viewedAt) })
  }
  return closed
}

// Reads the saved tabs. Version 1 had locked tabs. Version 2 had a main tab
// that followed the CRM and kept its last cases: it becomes an ordinary tab,
// those cases become closed tabs, and the other tabs, all pinned, stay pinned.
export const parseCaseTabs = (raw: unknown): CaseTabsState => {
  if (!raw || typeof raw !== 'object') return createCaseTabsState()
  const source = raw as { activeId?: unknown; tabs?: unknown; closed?: unknown; version?: unknown }
  if (!Array.isArray(source.tabs)) return createCaseTabsState()
  const seen = new Set<string>()
  const taken = new Set<string>()
  const tabs: CaseTab[] = []
  let closedRaw = source.closed
  for (const entry of source.tabs) {
    if (!entry || typeof entry !== 'object') continue
    const item = entry as Record<string, unknown>
    const id = asString(item.id)
    if (!id || seen.has(id)) continue
    seen.add(id)
    const caseKey = parseCaseKey(item.caseKey)
    if (caseKey) taken.add(caseKey.id)
    if (source.version === 2 && item.main === true) closedRaw = item.history
    const pinned = source.version === 2 ? item.main !== true && Boolean(caseKey) : item.pinned === true || item.locked === true
    const context = parseContext(item.context, caseKey?.id)
    tabs.push({
      id,
      caseKey,
      workspace: parseWorkspace(item.workspace),
      createdAt: asString(item.createdAt),
      ...(pinned ? { pinned } : {}),
      ...(context ? { context } : {}),
    })
  }
  const closed = parseClosed(closedRaw, taken)
  if (!tabs.length) return { ...createCaseTabsState(), closed }
  const activeId = tabs.some((tab) => tab.id === source.activeId) ? asString(source.activeId) : tabs[0].id
  return { tabs, activeId, closed }
}
