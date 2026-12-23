import type { TrashEntry } from './contents'
import type { TextMark } from './textMarks'

export type Language = 'fr' | 'en'
export type InsertMode = 'line' | 'cursor'
export type SnippetCategoryDisplay = 'buttons' | 'dropdown'
export type PortalQuickLinkId = 'crm' | 'share' | 'global' | 'portal' | 'assist'
export type TaskSectionId = 'section-1' | 'section-2' | 'section-3' | 'section-4'
export type TaskTemplateKind = 's-task' | 'f-task'

export type CategoryColor =
  | 'rouge'
  | 'orange'
  | 'jaune'
  | 'jaune-vert'
  | 'vert-clair'
  | 'vert'
  | 'cyan'
  | 'turquoise'
  | 'bleu-clair'
  | 'bleu'
  | 'bleu-nuit'
  | 'violet'
  | 'magenta'
  | 'indigo'
  | 'rose'
  | 'fuchsia'

export interface Category {
  id: string
  name: string
  color: CategoryColor
}

export interface Snippet {
  id: string
  title: string
  content: string
  insertMode: InsertMode
  taskText?: string
  taskSectionId?: TaskSectionId
  taskOptional?: boolean
  categoryId: string
}

export interface MailTemplate {
  id: string
  name: string
  description?: string
  content: string
  language: Language
  categoryId?: string
  favorite?: boolean
  taskText?: string
  taskSectionId?: TaskSectionId
  taskOptional?: boolean
  taskTemplateId?: string
  taskCustom?: boolean
  taskImportMode?: 'none' | 'custom' | 'sections' | 'template'
  taskSections?: string[]
  // Same mail in other languages; `language` and `content` stay the main version.
  translations?: MailTemplateTranslation[]
}

export interface MailTemplateTranslation {
  language: string
  content: string
}

export interface TroubleshootgunFolder {
  id: string
  name: string
  templates: MailTemplate[]
}

export interface RqtReminder {
  id: string
  rqt: string
  dueAt: string
  durationHours: 0.25 | 1 | 24 | 48
  notifiedAt?: string
}

export interface TaskTemplate {
  id: string
  name: string
  hiddenFromLists?: boolean
  content: string
  kind?: TaskTemplateKind
  taskTitle?: string
  taskSectionId?: TaskSectionId
  taskSections?: string[]
  categoryId?: string
  favorite?: boolean
}

export type ProcedureBrand = 'hercules' | 'thrustmaster'
export type ProcedureCoverage = 'oow' | 'uw'

export interface Procedure {
  id: string
  name: string
  productName?: string
  language: Language
  brand: ProcedureBrand
  coverage: ProcedureCoverage
  infoText: string
  optionalNotes?: string
  steps: string
  taskTemplateId?: string
  taskCustom?: boolean
  taskText?: string
  taskSectionId?: TaskSectionId
}

export interface HistoryItem {
  id: string
  content: string
  createdAt: string
}

export interface CustomerPortalCode {
  id: string
  procedureName: string
  showForward?: boolean
  forwardTarget?: string
  codes: CustomerPortalCodeLine[]
  hasVariant?: boolean
  mainVersionName?: string
  variantVersionName?: string
  variantCodes?: CustomerPortalCodeLine[]
}

export interface CustomerPortalCodeLine {
  id: string
  title?: string
  code: string
  showDraft?: boolean
  quickLinkUrl?: string
  quickCopyText?: string
  quickMailtoTemplateId?: string
  quickMailtoLabel?: string
  quickMailtoHref?: string
  infoNote?: string
}

export interface CustomQuickLink {
  id: string
  label: string
  url: string
}

export interface ProcedureMailtoLink {
  id: string
  label: string
  to: string
  cc?: string
  subject?: string
  body?: string
}

export type DashboardProductCategory = 'software' | 'firmware' | 'driver' | 'product'

export interface DashboardProduct {
  id: string
  name: string
  category: DashboardProductCategory
  latestVersion: string
  sheet: string
  supportUrl?: string
  compatibleProductIds?: string[]
  softwareIds?: string[]
  driverIds?: string[]
}

export interface SparePart {
  id: string
  name: string
  sku: string
  guideAvailable: boolean
}

export type ProductEditionPlatform = 'pc' | 'xbox' | 'playstation' | 'custom'

export interface ProductEdition {
  id: string
  platform: ProductEditionPlatform
  name: string
  firmwareIds: string[]
  compatibleProductIds: string[]
  supportUrl?: string
  shareUrl?: string
  portalUrl?: string
  note?: string
}

export interface ProductCatalogItem {
  id: string
  name: string
  productType?: string
  note?: string
  tags?: string[]
  packingGuideAvailable?: boolean
  compatibleProductIds?: string[]
  softwareIds?: string[]
  driverIds?: string[]
  firmwareIds?: string[]
  editions?: ProductEdition[]
  spareParts: SparePart[]
}

// Entries of the Notes dashboard (the former News).
export type DashboardNoteKind = 'note' | 'link' | 'copy'

export interface DashboardNewsItem {
  id: string
  // A note without it; the content of a link is its address.
  kind?: DashboardNoteKind
  date: string
  title: string
  content: string
}

export interface DashboardDecorationItem {
  id: string
  title: string
  content: string
}

export interface MailTemplateCategory {
  id: string
  name: string
}

export interface TaskTemplateCategory extends MailTemplateCategory {
  kind?: TaskTemplateKind
}

export interface AppSettings {
  language: Language
  zoom: number
  textScale: number
  editorLineHeight: number
  exportFont: string
  exportFontSize: number
  historyOnCopy: boolean
  historyLimit: number
  callTemplate: string
  autoFocusEditor: boolean
  defaultSnippetInsertMode: InsertMode
  snippetCategoryDisplay: SnippetCategoryDisplay
  quickLinkUrls: Record<string, string>
  // Names given to the five shipped links, by id.
  quickLinkLabels: Record<string, string>
  customQuickLinks: CustomQuickLink[]
  procedureMailtoLinks: ProcedureMailtoLink[]
  predefinedTags: string[]
  customerPortalCodes: CustomerPortalCode[]
  dashboardProducts: DashboardProduct[]
  products: ProductCatalogItem[]
  dashboardNews: DashboardNewsItem[]
  dashboardDecorations: DashboardDecorationItem[]
  dashboardReminders: string
  rqtReminders: RqtReminder[]
  troubleshootgunFolders: TroubleshootgunFolder[]
  taskSectionNames: string[]
  mailTemplateCategories: MailTemplateCategory[]
  taskTemplateCategories: TaskTemplateCategory[]
  // Tag used for each piece of information of the active case (see caseTags.ts).
  caseTags?: Partial<Record<string, string>>
  // Fill the case tags when a template, task or snippet is loaded. On by default.
  caseAutoFill?: boolean
  // CRM product name -> name used in the mails (see productAliases.ts).
  productAliases?: Array<{ id: string; crm: string; alias: string }>
  // The launcher's references open in the contextual panel.
  referencesInPanel?: boolean
  // Case values kept from what Agentor Bridge sends, by field (see caseContext.ts).
  caseImport?: Partial<Record<string, boolean>>
  // Which `***` of a CRM template family takes which value, by family key
  // (see crmTemplateHoles.ts). Added to the families shipped with the app.
  crmTemplateHoles?: Record<string, Array<{ marker?: string; line?: string; source: string }>>
  // Brand of the CRM templates when the case does not name one, which is the
  // usual case: a CRM product is named after its model. 'TM' or 'HR'; empty
  // leaves the brand open and the agent picks the variant.
  crmTemplateBrand?: string
  // The CRM templates in the mail search. On by default.
  crmTemplatesEnabled?: boolean
  // CRM templates left out of the search, by template id. A template the CRM
  // adds later is in, until it is unchecked.
  crmTemplateIgnored?: string[]
}

export interface AppData {
  version: number
  categories: Category[]
  snippets: Snippet[]
  templates: MailTemplate[]
  taskTemplates: TaskTemplate[]
  procedures: Procedure[]
  notes: string
  emailDraft: string
  // Gras, italique, souligné et couleur du mail, en plages du texte.
  emailMarks?: TextMark[]
  taskDraft: string
  history: HistoryItem[]
  callHistory: HistoryItem[]
  settings: AppSettings
  // Contents deleted from the Contents screen, until the trash is emptied.
  trash?: TrashEntry[]
}
