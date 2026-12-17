// Constants, local types and small helpers shared by the main window and its zones.
import { categoryColors } from '../lib/utils'
import type { AppIconName } from '../lib/iconTypes'
import { CRM_LIBRARY_FOLDER_ID } from '../lib/crmTemplateLibrary'
import type {
  DashboardProductCategory,
  MailTemplate,
  ProductCatalogItem,
  TroubleshootgunFolder,
} from '../lib/types'
import type { DashboardWindowKind } from '../windows/windowLayout'
import { createCaseTabsState, parseCaseTabs, serializeCaseTabs, type CaseTabsState } from '../lib/caseTabs'

export const TAG_TOKEN = '<TAG>'
export const SELECTOR_TOKEN = '[Option1/Option2]'
export const ADDITION_TOKEN = '§texte§'
export const PROCEDURE_CHANNEL = 'agentor-procedure'
export const APP_VERSION = (import.meta.env.VITE_APP_VERSION || '2.0.0').trim()
export const APP_VERSION_LABEL = APP_VERSION.replace(/\.0$/, '')
export const DATA_HISTORY_LIMIT = 160
export const dashboardProductCategoryLabels: Record<DashboardProductCategory, string> = {
  software: 'Logiciel',
  driver: 'Driver',
  firmware: 'Firmware',
  product: 'Legacy',
}

export type DraftBoxTooltipState = {
  index: number
  x: number
  y: number
  previewHtml: string
}


export type TemplatePreviewState = {
  templateId: string
  folderId?: string
  language: string
  selectedEmailLines: boolean[]
  selectedTaskSections: boolean[]
  importTask: boolean
}

export interface PreviewTemplateSources {
  templates: MailTemplate[]
  troubleshootgunFolders: TroubleshootgunFolder[]
  // The CRM template merged for this case: held for the length of the draft,
  // never saved, since its body lives in the CRM.
  crmTemplate?: MailTemplate | null
}

/** The template a preview stands for, wherever it comes from. */
export function resolvePreviewTemplate(
  preview: TemplatePreviewState | null | undefined,
  sources: PreviewTemplateSources,
): MailTemplate | undefined {
  if (!preview) return undefined
  if (preview.folderId === CRM_LIBRARY_FOLDER_ID) {
    return sources.crmTemplate?.id === preview.templateId ? sources.crmTemplate : undefined
  }
  if (preview.folderId) {
    return sources.troubleshootgunFolders
      .find((folder) => folder.id === preview.folderId)
      ?.templates.find((item) => item.id === preview.templateId)
  }
  return sources.templates.find((item) => item.id === preview.templateId)
}

// Titles of the bar under the mail, in this order.
export const dashboardWindowOptions: Array<{ id: DashboardWindowKind; title: string; icon: AppIconName }> = [
  { id: 'reminders', title: 'Rappels', icon: 'timer' },
  { id: 'portal', title: 'Procédures', icon: 'list' },
  { id: 'calculator', title: 'Calculateur', icon: 'money' },
  { id: 'parts', title: 'SKU', icon: 'maintenance' },
  { id: 'news', title: 'Notes', icon: 'notes' },
  { id: 'decorations', title: 'Ascii Wall', icon: 'asciiWall' },
]

export const TEMPLATE_LANGUAGE_STORAGE_KEY = 'agentor:template-language'
// Last language picked when loading a template, offered first next time.
export const readStoredTemplateLanguage = () => {
  try {
    return window.localStorage.getItem(TEMPLATE_LANGUAGE_STORAGE_KEY)
  } catch {
    return null
  }
}

export const writeStoredTemplateLanguage = (language: string) => {
  try {
    window.localStorage.setItem(TEMPLATE_LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Only a convenience.
  }
}

const CASE_TABS_STORAGE_KEY = 'agentor:case-tabs:v1'

// Case tabs are kept on this computer only, outside the exported data.
export const readStoredCaseTabs = (): CaseTabsState => {
  try {
    const raw = window.localStorage.getItem(CASE_TABS_STORAGE_KEY)
    return raw ? parseCaseTabs(JSON.parse(raw)) : createCaseTabsState()
  } catch {
    return createCaseTabsState()
  }
}

export const writeStoredCaseTabs = (state: CaseTabsState) => {
  try {
    window.localStorage.setItem(CASE_TABS_STORAGE_KEY, serializeCaseTabs(state))
  } catch {
    // The live drafts are still saved with the data; only the other tabs are lost.
  }
}

export const categoryColorMap = new Map(categoryColors.map((color) => [color.id, color.hex]))
export const exportFontOptions = [
  { label: 'Calibri', value: 'Calibri, "Segoe UI", Arial, sans-serif' },
  { label: 'Segoe UI', value: '"Segoe UI", Arial, sans-serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
]
export const EXPORT_FONT_SIZE_MIN = 10
export const EXPORT_FONT_SIZE_MAX = 22
export const reminderDurationOptions = [0.25, 1, 24, 48] as const
export type ReminderDuration = (typeof reminderDurationOptions)[number]

export const normalizeReminderDuration = (duration: number): ReminderDuration =>
  reminderDurationOptions.includes(duration as ReminderDuration)
    ? (duration as ReminderDuration)
    : 48

// A catalog product once its links to the other products are filled in both ways.
export type LinkedProduct = ProductCatalogItem &
  Required<
    Pick<
      ProductCatalogItem,
      'compatibleProductIds' | 'softwareIds' | 'driverIds' | 'firmwareIds' | 'note' | 'packingGuideAvailable' | 'editions'
    >
  >
