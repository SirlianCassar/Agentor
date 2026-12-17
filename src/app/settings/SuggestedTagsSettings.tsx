// Settings › Tags proposés while typing.
import type { Dispatch, SetStateAction } from 'react'
import { UiIcon } from '../../components/UiIcon'
import { tokenReferenceItems } from '../../lib/settingsNavigation'
import { highlightText } from '../../lib/utils'

export interface SuggestedTagsSettingsProps {
  handleAddPredefinedTag: () => void
  handleRemovePredefinedTag: (tag: string) => void
  predefinedTagDraft: string
  predefinedTags: string[]
  setPredefinedTagDraft: Dispatch<SetStateAction<string>>
}

export function SuggestedTagsSettings({
  handleAddPredefinedTag,
  handleRemovePredefinedTag,
  predefinedTagDraft,
  predefinedTags,
  setPredefinedTagDraft,
}: SuggestedTagsSettingsProps) {
  return (
    <div className="settings-form">
      <section>
        <p className="settings-form__intro">Proposés pendant la saisie d’un mail ou d’une tâche, dès que tu tapes « &lt; ».</p>
        <form
          className="tag-add"
          onSubmit={(event) => {
            event.preventDefault()
            handleAddPredefinedTag()
          }}
        >
          <input
            className="input"
            placeholder="CLIENT"
            aria-label="Nouveau tag"
            value={predefinedTagDraft}
            onChange={(event) => setPredefinedTagDraft(event.target.value)}
          />
          <button className="btn" type="submit">Ajouter</button>
        </form>
        {predefinedTags.length ? (
          <ul className="tag-list">
            {predefinedTags.map((tag) => (
              <li key={tag}>
                <span className="settings-token-preview" dangerouslySetInnerHTML={{ __html: highlightText(tag) }} />
                <button type="button" className="icon-btn-sm danger" title="Supprimer" aria-label={`Supprimer ${tag}`} onClick={() => handleRemovePredefinedTag(tag)}>
                  <UiIcon name="delete" weight="regular" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-state">Aucun tag.</p>
        )}
      </section>
      <section>
        <h3>Écriture dans les textes</h3>
        <ul className="token-legend">
          {tokenReferenceItems.map((item) => (
            <li key={item.token}>
              <span className="settings-token-preview" dangerouslySetInnerHTML={{ __html: highlightText(item.token) }} />
              {item.description}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
