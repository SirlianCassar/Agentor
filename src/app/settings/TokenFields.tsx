// Texts of the settings that take tags: the three tokens to drag into them,
// and the field that offers the known tags while one is typed.
import { useEffect, useId, useRef, type RefObject } from 'react'
import type { TagSuggestionFieldId } from '../../lib/tags'
import { droppedTokens } from '../../lib/tokenDrop'
import { insertTokenAtCursor, startTokenDrag } from '../tokenDrag'

type TextField = HTMLInputElement | HTMLTextAreaElement

// What App provides to suggest tags, the same for every field.
export interface TagFieldHandlers {
  applySuggestedTag: (fieldId: TagSuggestionFieldId, ref: RefObject<TextField>, value: string, setValue: (next: string) => void, tag: string) => void
  renderTagSuggestions: (fieldId: TagSuggestionFieldId, onSelect: (tag: string) => void) => JSX.Element | null
  updateTagSuggestionFromTarget: (fieldId: TagSuggestionFieldId, target: TextField | null, value: string) => void
}

export function TokenChips() {
  const lastField = useRef<TextField | null>(null)
  useEffect(() => {
    const remember = (event: FocusEvent) => {
      const field = (event.target as HTMLElement).closest<TextField>('[data-token-field]')
      if (field) lastField.current = field
    }
    document.addEventListener('focusin', remember)
    return () => document.removeEventListener('focusin', remember)
  }, [])

  return (
    <div className="token-chips" role="group" aria-label="À glisser dans un texte">
      {droppedTokens.map((token) => (
        <button
          key={token.kind}
          type="button"
          className={`token-chip is-${token.kind}`}
          title={`${token.text} : glisser à l’endroit voulu du texte`}
          onPointerDown={(event) => startTokenDrag(event, token)}
          // Keyboard only (a mouse click has a detail): at the last cursor.
          onClick={(event) => {
            if (event.detail === 0 && lastField.current?.isConnected) insertTokenAtCursor(lastField.current, token)
          }}
        >
          {token.label}
        </button>
      ))}
      <span className="token-chips__hint">à glisser dans un texte</span>
    </div>
  )
}

interface TokenFieldProps {
  tagFields: TagFieldHandlers
  fieldId: TagSuggestionFieldId
  label?: string
  ariaLabel?: string
  value: string
  placeholder?: string
  className?: string
  // Class of the field around the input, besides form__field.
  fieldClassName?: string
  multiline?: boolean
  inputRef?: RefObject<TextField>
  onChange: (next: string) => void
}

export function TokenField({
  tagFields,
  fieldId,
  label,
  ariaLabel,
  value,
  placeholder,
  className = '',
  fieldClassName = '',
  multiline = false,
  inputRef,
  onChange,
}: TokenFieldProps) {
  const ownRef = useRef<TextField>(null)
  const ref = inputRef ?? ownRef
  const id = useId()
  const suggest = (target: TextField) => tagFields.updateTagSuggestionFromTarget(fieldId, target, target.value)
  const shared = {
    id,
    value,
    placeholder,
    'aria-label': label ? undefined : ariaLabel,
    'data-token-field': true,
    'data-tag-autocomplete-field': 'true',
    onFocus: (event: { currentTarget: TextField }) => suggest(event.currentTarget),
    onClick: (event: { currentTarget: TextField }) => suggest(event.currentTarget),
    onKeyUp: (event: { currentTarget: TextField }) => suggest(event.currentTarget),
    onChange: (event: { currentTarget: TextField }) => {
      onChange(event.currentTarget.value)
      suggest(event.currentTarget)
    },
  }
  return (
    <div className={`form__field ${fieldClassName}`.trim()}>
      {label ? <label className="form__label" htmlFor={id}>{label}</label> : null}
      {multiline ? (
        <textarea {...shared} ref={ref as RefObject<HTMLTextAreaElement>} className={`textarea ${className}`} />
      ) : (
        <input {...shared} ref={ref as RefObject<HTMLInputElement>} className={`input ${className}`} />
      )}
      {tagFields.renderTagSuggestions(fieldId, (tag) => tagFields.applySuggestedTag(fieldId, ref, value, onChange, tag))}
    </div>
  )
}
