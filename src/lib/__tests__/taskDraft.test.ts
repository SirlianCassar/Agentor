import { describe, expect, it } from 'vitest'
import { defaultData } from '../defaults'
import {
  buildStructuredTaskDraft,
  buildStructuredTaskDraftWithTitle,
  buildTaskDraftFromTemplate,
  getTaskTemplateTitle,
  getTemplateTaskTitle,
  ensureStructuredTaskDraft,
  hasMeaningfulTaskContent,
  insertTaskTextInSection,
  normalizeTaskTemplateKind,
  parseStructuredTaskDraft,
  parseStructuredTaskDraftWithLeadingContent,
  structureTaskDraftAtCursor,
  taskSectionHasFragment,
} from '../taskDraft'

const names = defaultData.settings.taskSectionNames

describe('S-Task skeleton', () => {
  it('builds an empty skeleton with two blank lines above the first section', () => {
    const draft = buildStructuredTaskDraft(['', '', '', ''], names)
    expect(draft.startsWith('\n\n─ CASE OVERVIEW ─')).toBe(true)
    expect(draft.trimEnd().endsWith('─ NOTES ─')).toBe(true)
  })

  it('round-trips title and sections', () => {
    const draft = buildStructuredTaskDraftWithTitle('Retour SAV', ['a', 'b\nc', '', 'd'], names)
    const parsed = parseStructuredTaskDraftWithLeadingContent(draft, names)
    expect(parsed.leadingContent).toBe('Retour SAV')
    expect(parsed.contents).toEqual(['a', 'b\nc', '', 'd'])
  })

  it('rebuilds a partial structure without losing text', () => {
    const draft = ensureStructuredTaskDraft('texte libre', names)
    expect(parseStructuredTaskDraft(draft, names)[0]).toBe('texte libre')
  })

  it('writes the titles as they are in the settings', () => {
    const own = ['Résumé', '► Suivi', 'Ensuite', '* Notes *']
    const draft = buildStructuredTaskDraft(['a', 'b', '', ''], own)
    expect(draft).toBe('\n\nRésumé\na\n\n► Suivi\nb\n\nEnsuite\n\n* Notes *\n')
    expect(ensureStructuredTaskDraft(draft, own)).toBe(draft)
  })

  it('removes the triangle of older drafts, and keeps their title and text', () => {
    const old = 'Titre\n\n► ─ CASE OVERVIEW ─\n► à garder\n\n► ─ TIMELINE ─\n\n► ─ NEXT ─\n\n► ─ NOTES ─\n'
    expect(ensureStructuredTaskDraft(old, names)).toBe(
      'Titre\n\n─ CASE OVERVIEW ─\n► à garder\n\n─ TIMELINE ─\n\n─ NEXT ─\n\n─ NOTES ─\n',
    )
  })

  it('inserts a fragment in the requested section', () => {
    const base = buildStructuredTaskDraft(['', 'Data Gathering', '', ''], names)
    const next = insertTaskTextInSection(base, 'RMA créée', 'section-2', names)
    expect(parseStructuredTaskDraft(next, names)[1]).toBe('Data Gathering\nRMA créée')
  })

  it('detects an existing fragment, ignoring a legacy trailing number', () => {
    expect(taskSectionHasFragment('Data Gathering (2)\nRMA', 'Data Gathering')).toBe(true)
    expect(taskSectionHasFragment('RMA', 'Data Gathering')).toBe(false)
  })

  it('treats an empty skeleton as having no content', () => {
    expect(hasMeaningfulTaskContent(buildStructuredTaskDraft(['', '', '', ''], names), names)).toBe(false)
    expect(hasMeaningfulTaskContent(buildStructuredTaskDraft(['x', '', '', ''], names), names)).toBe(true)
  })

  it('normalizes legacy templates without kind to F-Task', () => {
    expect(normalizeTaskTemplateKind({})).toBe('f-task')
    expect(normalizeTaskTemplateKind({ kind: 's-task' })).toBe('s-task')
  })
})

describe('structureTaskDraftAtCursor', () => {
  const names = defaultData.settings.taskSectionNames
  const empty = '\n\n─ CASE OVERVIEW ─\n\n─ TIMELINE ─\n\n─ NEXT ─\n\n─ NOTES ─\n'

  it('gives an empty draft the plain skeleton', () => {
    expect(structureTaskDraftAtCursor('', 0, names)).toEqual({ value: empty, cursor: empty.indexOf('\n\n─ TIMELINE') + 1 })
  })

  it('keeps the empty line the agent typed in a section', () => {
    const typed = empty.replace('OVERVIEW ─\n', 'OVERVIEW ─\n\n')
    const cursor = typed.indexOf('─ TIMELINE') - 1
    expect(structureTaskDraftAtCursor(typed, cursor, names)).toEqual({ value: typed, cursor })
  })

  it('keeps the cursor at the end of a text put in the skeleton', () => {
    const result = structureTaskDraftAtCursor('abc', 3, names)
    expect(result.value).toBe(empty.replace('OVERVIEW ─\n', 'OVERVIEW ─\nabc\n'))
    expect(result.value.slice(0, result.cursor).endsWith('abc')).toBe(true)
  })
})

describe('S-Task title on load', () => {
  const names = ['─ CASE OVERVIEW ─', '─ TIMELINE ─', '─ NEXT ─', '─ NOTES ─']

  it('takes the title field', () => {
    const draft = buildTaskDraftFromTemplate({ kind: 's-task', taskTitle: 'T598 // Bruit', taskSections: ['a', '', '', ''] }, names)
    expect(draft.split('\n')[0]).toBe('T598 // Bruit')
  })

  it('reads the line above the first heading of a template written whole', () => {
    const content = 'T598 // Bruit\n\n─ CASE OVERVIEW ─\nPanne\n\n─ TIMELINE ─\n\n─ NEXT ─\n\n─ NOTES ─'
    const task = { kind: 's-task' as const, content }
    expect(getTaskTemplateTitle(task, names)).toBe('T598 // Bruit')
    expect(buildTaskDraftFromTemplate(task, names)).toBe(
      'T598 // Bruit\n\n─ CASE OVERVIEW ─\nPanne\n\n─ TIMELINE ─\n\n─ NEXT ─\n\n─ NOTES ─\n',
    )
  })

  it('gives the title of the S-Task linked to a mail template', () => {
    const tasks = [{ id: 't1', name: 'x', content: '', kind: 's-task' as const, taskTitle: 'Retour' }]
    expect(getTemplateTaskTitle({ id: 'm', name: 'm', content: '', language: 'fr', taskTemplateId: 't1' }, tasks)).toBe('Retour')
    expect(getTemplateTaskTitle({ id: 'm', name: 'm', content: '', language: 'fr', taskTemplateId: 't1', taskImportMode: 'none' }, tasks)).toBe('')
  })
})
