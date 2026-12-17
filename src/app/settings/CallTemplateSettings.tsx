// Settings › Call template.
import { PHONE_CALL_TEMPLATE } from '../../lib/constants'
import { EditorHeader } from './EditorParts'
import { TokenField, type TagFieldHandlers } from './TokenFields'

export interface CallTemplateSettingsProps {
  callTemplate: string
  tagFields: TagFieldHandlers
  updateCallTemplate: (next: string) => void
}

export function CallTemplateSettings({ callTemplate, tagFields, updateCallTemplate }: CallTemplateSettingsProps) {
  return (
    <div className="modal__grid modal__grid--single modal__grid--page">
      <div className="list-card list-card--form">
        <EditorHeader tokens>
          <button className="btn btn--small" type="button" onClick={() => updateCallTemplate(PHONE_CALL_TEMPLATE)}>
            Réinitialiser
          </button>
        </EditorHeader>
        <div className="list-card__body">
          <div className="form">
            <TokenField
              tagFields={tagFields}
              fieldId="call-template"
              label="Texte au début d’un appel"
              multiline
              className="textarea--main"
              value={callTemplate}
              onChange={updateCallTemplate}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
