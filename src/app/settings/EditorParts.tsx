// Pieces shared by the editors of the library.
import type { ReactNode } from 'react'
import { CloseIcon } from '../../components/AppIcons'
import { TEMPLATE_LANGUAGES, templateLanguageLabel } from '../../lib/templateLanguages'
import { ColumnResizer } from './ColumnResizer'
import { TokenChips } from './TokenFields'

interface EditorHeaderProps {
  // Shows the tokens to drag; off when there is no text to drop them in.
  tokens: boolean
  children: ReactNode
}

export function EditorHeader({ tokens, children }: EditorHeaderProps) {
  return (
    <div className="list-card__header">
      {tokens ? <TokenChips /> : null}
      <div className="list-card__tools">{children}</div>
    </div>
  )
}

interface EditorFormProps {
  main: ReactNode
  side: ReactNode
  // Extra class of the form, such as form--mail for the text filling the height.
  className?: string
}

// The text on the left; what goes with it on the right, or under it when the
// window is narrow.
export function EditorForm({ main, side, className = '' }: EditorFormProps) {
  return (
    <div className={`form form--split ${className}`.trim()}>
      <div className="form__main">{main}</div>
      <div className="form__side">
        <ColumnResizer column="side" edge="left" label="Largeur de la colonne de droite" />
        {side}
      </div>
    </div>
  )
}

export function FavoriteToggle({ active, onToggle, compact = false }: { active: boolean; onToggle: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      className={`favorite-toggle${compact ? ' favorite-toggle--compact' : ''}${active ? ' is-active' : ''}`}
      title={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      aria-label={compact ? (active ? 'Retirer des favoris' : 'Ajouter aux favoris') : undefined}
      aria-pressed={active}
      onClick={onToggle}
    >
      <span aria-hidden="true">★</span>{compact ? null : ' Favori'}
    </button>
  )
}

interface LanguageTabsProps {
  main: string
  others: string[]
  active: string
  onSelect: (language: string) => void
  onAdd: (language: string) => void
  onRemove: (language: string) => void
}

// The versions of a mail, one tab each, above its text. The first is the
// template's own language; the others are its translations.
export function LanguageTabs({ main, others, active, onSelect, onAdd, onRemove }: LanguageTabsProps) {
  const used = new Set([main, ...others])
  const free = TEMPLATE_LANGUAGES.filter((option) => !used.has(option.code))
  return (
    <div className="lang-tabs" role="tablist" aria-label="Langues du mail">
      {[main, ...others].map((language) => (
        <span key={language} className={`lang-tabs__tab${language === active ? ' is-active' : ''}`}>
          <button
            type="button"
            role="tab"
            aria-selected={language === active}
            title={language === main ? `${templateLanguageLabel(language)} (langue du modèle)` : templateLanguageLabel(language)}
            onClick={() => onSelect(language)}
          >
            {language.toUpperCase()}
          </button>
          {language !== main ? (
            <button
              type="button"
              className="lang-tabs__remove"
              title={`Retirer ${templateLanguageLabel(language).toLowerCase()}`}
              aria-label={`Retirer ${templateLanguageLabel(language).toLowerCase()}`}
              onClick={() => onRemove(language)}
            >
              <CloseIcon />
            </button>
          ) : null}
        </span>
      ))}
      {free.length ? (
        <select
          className="lang-tabs__add"
          aria-label="Ajouter une langue"
          title="Ajouter une langue"
          value=""
          onChange={(event) => {
            if (event.target.value) onAdd(event.target.value)
          }}
        >
          <option value="">+ Langue</option>
          {free.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  )
}
