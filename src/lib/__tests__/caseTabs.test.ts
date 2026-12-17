import { describe, expect, it } from 'vitest'
import type { CaseContext } from '../../context/caseContext'
import {
  activeCaseTab,
  caseForTab,
  caseTabLabel,
  CLOSED_TABS_LIMIT,
  closeCaseTab,
  createCaseTabsState,
  openBlankTab,
  parseCaseTabs,
  rememberCaseContext,
  reopenClosedTab,
  saveTabWorkspace,
  serializeCaseTabs,
  setActiveCaseTab,
  shouldShowCase,
  showCaseTab,
  togglePinnedTab,
  type CaseTabsState,
} from '../caseTabs'
import { createEmptyDraftBoxSlot, type DraftBoxSlot } from '../taskDraft'

const context = (id: string, number: string, customer = 'Client Fictif', openedAt = '2026-10-30T00:00:00Z'): CaseContext =>
  ({
    schema: 'agentor.case-context/1',
    caseKey: { system: 'dynamics', entity: 'incident', id, number },
    fields: { customerName: { value: customer, status: 'auto', source: 'crm', updatedAt: '2026-10-30T00:00:00Z' } },
    lastTask: null,
    openedAt,
    updatedAt: '2026-10-30T00:00:00Z',
  }) as unknown as CaseContext

const withMail = (email: string) => ({ ...createEmptyDraftBoxSlot(), email })
const isFilled = (slot: DraftBoxSlot) => Boolean(slot.email.trim())
const show = (state: CaseTabsState, id: string) => showCaseTab(state, { id, number: `RQT-${id}` }, isFilled)
const write = (state: CaseTabsState, email: string) => saveTabWorkspace(state, state.activeId, withMail(email))
const close = (state: CaseTabsState, id: string, now?: string) =>
  closeCaseTab(state, state.tabs.find((tab) => tab.caseKey?.id === id)!.id, isFilled, now)
const ids = (items: Array<{ caseKey: { id: string } | null }>) => items.map((item) => item.caseKey?.id ?? null)
const activeCaseId = (state: CaseTabsState) => activeCaseTab(state).caseKey?.id ?? null

describe('case tabs', () => {
  it('starts with one waiting tab, given to the first case', () => {
    const state = createCaseTabsState()
    expect(ids(state.tabs)).toEqual([null])
    const shown = show(state, '1')
    expect(ids(shown.tabs)).toEqual(['1'])
    expect(shown.activeId).toBe(state.activeId)
  })

  it('opens each other case in a new tab and leaves the others alone', () => {
    let state = write(show(createCaseTabsState(), 'a'), 'Mail pour A')
    state = show(show(state, 'b'), 'c')
    expect(ids(state.tabs)).toEqual(['a', 'b', 'c'])
    expect(activeCaseId(state)).toBe('c')
    expect(state.tabs[0].workspace.email).toBe('Mail pour A')
    // A case already open: its tab is shown, nothing is added.
    const back = show(state, 'a')
    expect(ids(back.tabs)).toEqual(['a', 'b', 'c'])
    expect(activeCaseId(back)).toBe('a')
  })

  it('never puts a case over a draft without a case', () => {
    const state = show(write(createCaseTabsState(), 'Note libre'), 'a')
    expect(ids(state.tabs)).toEqual([null, 'a'])
    expect(state.tabs[0].workspace.email).toBe('Note libre')
  })

  it('closes a tab into the closed ones and shows its neighbour', () => {
    let state = show(show(show(createCaseTabsState(), 'a'), 'b'), 'c')
    state = close(setActiveCaseTab(state, state.tabs[1].id), 'b')
    expect(ids(state.tabs)).toEqual(['a', 'c'])
    expect(activeCaseId(state)).toBe('c')
    expect(ids(state.closed)).toEqual(['b'])
    // The last one on the right gives way to the left.
    expect(activeCaseId(close(state, 'c'))).toBe('a')
    // Closing a tab in the background keeps the active one.
    expect(activeCaseId(close(state, 'a'))).toBe('c')
  })

  it('leaves a waiting tab when the last one is closed, without bringing a case back', () => {
    const state = close(show(close(show(createCaseTabsState(), 'a'), 'a'), 'b'), 'b')
    expect(ids(state.tabs)).toEqual([null])
    expect(ids(state.closed)).toEqual(['b', 'a'])
    // An empty tab is not worth keeping.
    expect(ids(closeCaseTab(state, state.activeId, isFilled).closed)).toEqual(['b', 'a'])
  })

  it('locks a pinned tab', () => {
    let state = show(createCaseTabsState(), 'a')
    state = togglePinnedTab(state, state.activeId)
    expect(close(state, 'a')).toBe(state)
    expect(ids(close(togglePinnedTab(state, state.activeId), 'a').closed)).toEqual(['a'])
  })

  it('opens a closed case again with its draft, beside the others', () => {
    let state = write(show(createCaseTabsState(), 'a'), 'Brouillon A')
    state = show(show(close(show(state, 'b'), 'a'), 'c'), 'b')
    const reopened = reopenClosedTab(state, 0, isFilled)
    expect(ids(reopened.tabs)).toEqual(['b', 'c', 'a'])
    expect(activeCaseTab(reopened).workspace.email).toBe('Brouillon A')
    expect(reopened.closed).toEqual([])
    expect(reopenClosedTab(state, 9, isFilled)).toBe(state)
    // Opened again from the CRM: the same draft.
    expect(activeCaseTab(show(state, 'a')).workspace.email).toBe('Brouillon A')
  })

  it('keeps the last closed tabs only', () => {
    let state = createCaseTabsState()
    for (let index = 0; index <= CLOSED_TABS_LIMIT; index += 1) state = close(show(state, `c${index}`), `c${index}`)
    expect(state.closed).toHaveLength(CLOSED_TABS_LIMIT)
    expect(ids(state.closed)[0]).toBe('c10')
    expect(ids(state.closed)).not.toContain('c0')
  })

  it('uses the waiting tab again for a new draft', () => {
    const state = createCaseTabsState()
    expect(openBlankTab(state, isFilled).tabs).toHaveLength(1)
    const draft = openBlankTab(show(state, 'a'), isFilled)
    expect(ids(draft.tabs)).toEqual(['a', null])
    expect(draft.activeId).toBe(draft.tabs[1].id)
  })

  it('does not bring back a closed case until it is opened again in the CRM', () => {
    const state = close(show(createCaseTabsState(), 'a'), 'a', '2026-10-30T10:00:00Z')
    const before = context('a', 'RQT-1', 'X', '2026-10-30T09:00:00Z')
    const after = context('a', 'RQT-1', 'X', '2026-10-30T11:00:00Z')
    expect(shouldShowCase(state, before, 'live', isFilled)).toBe(false)
    expect(shouldShowCase(state, before, 'stored', isFilled)).toBe(false)
    expect(shouldShowCase(state, after, 'live', isFilled)).toBe(true)
  })

  it('gives the case of the last session to a waiting tab only', () => {
    const saved = context('a', 'RQT-1')
    const state = createCaseTabsState()
    expect(shouldShowCase(state, saved, 'stored', isFilled)).toBe(true)
    const busy = write(state, 'Mail en cours')
    expect(shouldShowCase(busy, saved, 'stored', isFilled)).toBe(false)
    expect(shouldShowCase(busy, saved, 'live', isFilled)).toBe(true)
    expect(shouldShowCase(show(state, 'a'), saved, 'stored', isFilled)).toBe(false)
  })

  it('uses the live case only for its own tab, else the last values seen', () => {
    const liveA = context('a', 'RQT-1')
    const liveB = context('b', 'RQT-2')
    expect(caseForTab({ caseKey: { id: 'a' } }, liveA)).toBe(liveA)
    expect(caseForTab({ caseKey: { id: 'a' } }, liveB)).toBeNull()
    expect(caseForTab({ caseKey: { id: 'a' }, context: liveA }, liveB)).toBe(liveA)
    expect(caseForTab({ caseKey: null }, liveA)).toBeNull()
  })

  it('remembers the values of a case in its tab, open or closed', () => {
    const open = rememberCaseContext(showCaseTab(createCaseTabsState(), { id: 'a' }, isFilled), context('a', 'RQT-7', 'Client A'))
    expect(open.tabs[0].caseKey?.number).toBe('RQT-7')
    const closed = rememberCaseContext(close(open, 'a'), context('a', 'RQT-7', 'Client B'))
    expect(closed.closed[0].context?.fields.customerName?.value).toBe('Client B')
    expect(activeCaseTab(reopenClosedTab(closed, 0, isFilled)).context?.fields.customerName?.value).toBe('Client B')
    expect(rememberCaseContext(open, context('z', 'RQT-9'))).toBe(open)
  })

  it('saves the tabs and the closed ones, case values only for open tabs', () => {
    let state = rememberCaseContext(show(createCaseTabsState(), '1'), context('1', 'RQT-1', 'Nom Client Secret'))
    state = close(write(state, 'Texte'), '1', '2026-10-30T10:00:00Z')
    state = rememberCaseContext(show(state, '2'), context('2', 'RQT-2', 'Client Ouvert'))
    state = togglePinnedTab(state, state.activeId)
    const text = serializeCaseTabs(state)
    expect(text).not.toContain('Nom Client Secret')
    const back = parseCaseTabs(JSON.parse(text))
    expect(back.activeId).toBe(state.activeId)
    expect(back.tabs[0].pinned).toBe(true)
    expect(back.tabs[0].context?.fields.customerName?.value).toBe('Client Ouvert')
    expect(back.closed).toEqual([
      { caseKey: { id: '1', number: 'RQT-1' }, workspace: withMail('Texte'), closedAt: '2026-10-30T10:00:00Z' },
    ])
    // A saved context that does not belong to the tab's case is ignored.
    const wrong = JSON.parse(text)
    wrong.tabs[0].context.caseKey.id = 'other'
    expect(parseCaseTabs(wrong).tabs[0].context).toBeUndefined()
  })

  it('reads the main tab and the pinned tabs of version 2', () => {
    const state = parseCaseTabs({
      version: 2,
      activeId: 'pin',
      tabs: [
        {
          id: 'main',
          main: true,
          caseKey: { id: 'a' },
          workspace: { email: 'A' },
          history: [{ caseKey: { id: 'h', number: 'RQT-8' }, workspace: { email: 'H' }, viewedAt: '2026-10-30T10:00:00Z' }, { caseKey: { id: 'b' } }],
        },
        { id: 'pin', caseKey: { id: 'b' }, workspace: { email: 'B' } },
        { id: 'draft', caseKey: null, workspace: { email: 'C' } },
      ],
    })
    expect(state.tabs.map((tab) => [tab.id, tab.workspace.email, tab.pinned === true])).toEqual([
      ['main', 'A', false],
      ['pin', 'B', true],
      ['draft', 'C', false],
    ])
    expect(state.activeId).toBe('pin')
    expect(ids(state.closed)).toEqual(['h'])
    expect(state.closed[0]).toMatchObject({ closedAt: '2026-10-30T10:00:00Z', workspace: { email: 'H' } })
  })

  it('keeps the locked tabs of version 1 pinned', () => {
    const state = parseCaseTabs({ version: 1, activeId: 'two', tabs: [{ id: 'one', caseKey: { id: 'a' }, locked: true }, { id: 'two' }] })
    expect(state.tabs.map((tab) => tab.pinned === true)).toEqual([true, false])
    expect(state.activeId).toBe('two')
  })

  it('names a tab by its RQT number only', () => {
    expect(caseTabLabel({ id: 'a', number: 'RQT-9' }, false)).toBe('RQT-9')
    expect(caseTabLabel({ id: 'a' }, false)).toBe('RQT sans numéro')
    expect(caseTabLabel(null, true)).toBe('Brouillon')
    expect(caseTabLabel(null, false)).toBe('En attente')
  })

  it('reads damaged saved tabs without failing', () => {
    expect(parseCaseTabs(null).tabs).toHaveLength(1)
    expect(parseCaseTabs({ tabs: 'x' }).tabs).toHaveLength(1)
    const parsed = parseCaseTabs({
      version: 3,
      activeId: 'gone',
      tabs: [{ id: 'a', workspace: { email: 3, taskBoxes: [{ task: 'T' }] } }, { id: 'a' }, null],
      closed: [null, { caseKey: { id: 'h' } }, { caseKey: { id: 'h' } }],
    })
    expect(parsed.tabs).toHaveLength(1)
    expect(parsed.activeId).toBe('a')
    expect(parsed.tabs[0].workspace.email).toBe('')
    expect(parsed.tabs[0].workspace.taskBoxes[0].task).toBe('T')
    expect(parsed.tabs[0].workspace.taskBoxes).toHaveLength(2)
    expect(ids(parsed.closed)).toEqual(['h'])
  })

  it('keeps the CRM link of open and closed tabs', () => {
    const id = '11111111-2222-4333-8444-555555555555'
    const url = `https://exemple.crm4.dynamics.com/main.aspx?pagetype=entityrecord&etn=incident&id=${id}`
    const received = context(id, 'RQT-1')
    received.caseKey.url = url
    let state = rememberCaseContext(show(createCaseTabsState(), id), received)
    expect(activeCaseTab(state).caseKey?.url).toBe(url)
    // An older extension does not send it.
    state = rememberCaseContext(state, context(id, 'RQT-1'))
    expect(parseCaseTabs(JSON.parse(serializeCaseTabs(state))).tabs[0].caseKey?.url).toBe(url)
    const closed = parseCaseTabs(JSON.parse(serializeCaseTabs(close(state, id)))).closed[0]
    expect(closed.caseKey?.url).toBe(url)
  })
})
