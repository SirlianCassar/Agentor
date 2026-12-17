// Troubleshotgun: the products, and the mail templates of the one chosen.
// Picking a template opens its preview, where it is imported.
import type { Dispatch, SetStateAction } from 'react'
import type { MailTemplate, TroubleshootgunFolder } from '../../lib/types'

export interface TroubleshootgunPanelProps {
  openTemplatePreview: (template: MailTemplate, folderId?: string) => void
  selectedTroubleshootgunFolderId: string | null
  // The template opened last, still marked when coming back to the list.
  selectedTroubleshootgunTemplateId: string | null
  setSelectedTroubleshootgunFolderId: Dispatch<SetStateAction<string | null>>
  setSelectedTroubleshootgunTemplateId: Dispatch<SetStateAction<string | null>>
  troubleshootgunFolders: TroubleshootgunFolder[]
}

export function TroubleshootgunPanel({
  openTemplatePreview,
  selectedTroubleshootgunFolderId,
  selectedTroubleshootgunTemplateId,
  setSelectedTroubleshootgunFolderId,
  setSelectedTroubleshootgunTemplateId,
  troubleshootgunFolders,
}: TroubleshootgunPanelProps) {
  // The first one is the product of the case, when it is known.
  const activeFolder = troubleshootgunFolders.find((folder) => folder.id === selectedTroubleshootgunFolderId) ?? troubleshootgunFolders[0]

  if (!activeFolder) return <p className="tool-empty">Aucun produit. Ils s’ajoutent dans les Paramètres, page Troubleshotgun.</p>
  return (
    <div className="tool-split">
      <div className="tool-split__list">
        {troubleshootgunFolders.map((folder) => (
          <button
            className={`tool-item${activeFolder.id === folder.id ? ' is-active' : ''}`}
            type="button"
            key={folder.id}
            onClick={() => {
              setSelectedTroubleshootgunFolderId(folder.id)
              setSelectedTroubleshootgunTemplateId(null)
            }}
          >
            <span className="tool-item__name">{folder.name}</span>
            <span className="tool-item__count">{folder.templates.length}</span>
          </button>
        ))}
      </div>
      <div className="tool-split__detail template-list">
        {activeFolder.templates.length ? (
          activeFolder.templates.map((template) => (
            <button
              className={`template-row${selectedTroubleshootgunTemplateId === template.id ? ' is-active' : ''}`}
              type="button"
              key={template.id}
              onClick={() => {
                setSelectedTroubleshootgunFolderId(activeFolder.id)
                setSelectedTroubleshootgunTemplateId(template.id)
                openTemplatePreview(template, activeFolder.id)
              }}
            >
              <strong>{template.name}</strong>
              <span>
                {template.description?.trim() || template.content.split(/\r?\n/).find((line) => line.trim())?.trim() || 'Modèle vide'}
              </span>
            </button>
          ))
        ) : (
          <p className="tool-empty">Aucun modèle pour ce produit.</p>
        )}
      </div>
    </div>
  )
}
