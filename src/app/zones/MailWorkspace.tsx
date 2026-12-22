// Centre column: search over the mail templates, mail editor, then the tools.
import type { Dispatch, ReactNode, RefObject, SetStateAction } from 'react'
import { DeleteIcon } from '../../components/AppIcons'
import { UiIcon } from '../../components/UiIcon'
import { TextEditor, type TextEditorHandle } from '../../components/TextEditor'
import type { TextMark } from '../../lib/textMarks'
import type { AppData, InsertMode } from '../../lib/types'

export interface MailWorkspaceProps {
  clearArmed: boolean
  data: AppData
  emailClearPulse: boolean
  emailCopied: boolean
  emailCopyPulse: boolean
  emailEditorRef: RefObject<TextEditorHandle>
  emailTags: number
  handleClearEmail: () => void
  handleCopyEmail: () => Promise<void>
  mailInsertMode: InsertMode
  mailInsertModeLabel: 'À la ligne' | 'Au curseur'
  setEmailClearPulse: Dispatch<SetStateAction<boolean>>
  setEmailCopyPulse: Dispatch<SetStateAction<boolean>>
  triggerPulse: (setPulse: (value: boolean) => void) => void
  updateEmailDraft: (next: string, cursor?: number) => void
  updateEmailMarks: (marks: TextMark[]) => void
  onOpenTroubleshootgun: () => void
  troubleshootgunOpen: boolean
  // Search over the mail and Troubleshotgun templates.
  search?: ReactNode
  // Tools under the mail (ToolsDrawer).
  tools?: ReactNode
}

export function MailWorkspace({
  clearArmed,
  data,
  emailClearPulse,
  emailCopied,
  emailCopyPulse,
  emailEditorRef,
  emailTags,
  handleClearEmail,
  handleCopyEmail,
  mailInsertMode,
  mailInsertModeLabel,
  setEmailClearPulse,
  setEmailCopyPulse,
  triggerPulse,
  updateEmailDraft,
  updateEmailMarks,
  onOpenTroubleshootgun,
  troubleshootgunOpen,
  search,
  tools,
}: MailWorkspaceProps) {
  return (
    <main className="workspace">
      <div className="workspace-search">
        {search}
        <button
          type="button"
          className={`accent-btn${troubleshootgunOpen ? ' is-open' : ''}`}
          title="Troubleshotgun"
          aria-label="Troubleshotgun"
          aria-pressed={troubleshootgunOpen}
          onClick={onOpenTroubleshootgun}
        >
          <UiIcon name="target" weight="bold" />
        </button>
      </div>

      <div className="workspace-content">
        <section className="composer">
          <TextEditor
            ref={emailEditorRef}
            value={data.emailDraft}
            onChange={(value) => updateEmailDraft(value)}
            marks={data.emailMarks}
            onMarksChange={updateEmailMarks}
            placeholder="Rédigez votre email..."
            className={`editor--email editor--email--${mailInsertMode}`}
          />
          <div className="composer-actions">
            <div className="actions">
              <span
                className={`composer-insert-mode composer-insert-mode--${mailInsertMode}`}
                title="Clic droit dans l’éditeur mail pour changer le mode d’insertion"
              >
                {mailInsertModeLabel}
              </span>
              <button
                className={`primary copy-btn${emailCopied ? ' is-success' : ''}${
                  emailCopyPulse ? ' btn-pulse' : ''
                }${emailTags ? ' has-tag-warning' : ''}`}
                onClick={() => {
                  triggerPulse(setEmailCopyPulse)
                  void handleCopyEmail()
                }}
                onAnimationEnd={() => setEmailCopyPulse(false)}
              >
                {emailCopied ? 'Copié !' : 'Copy Email'}
              </button>
              <button
                className={`ghost clear-btn${clearArmed ? ' confirm' : ''}${
                  emailClearPulse ? ' btn-pulse' : ''
                }`}
                type="button"
                onClick={() => {
                  triggerPulse(setEmailClearPulse)
                  handleClearEmail()
                }}
                onAnimationEnd={() => setEmailClearPulse(false)}
                title={clearArmed ? 'Confirmer' : 'Clear'}
                aria-label={clearArmed ? 'Confirmer' : 'Clear'}
              >
                <DeleteIcon />
                <span>{clearArmed ? 'Confirmer' : 'Clear'}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
      {tools}
    </main>
  )
}
