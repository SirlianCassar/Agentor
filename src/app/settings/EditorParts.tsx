// Pieces shared by the editors of the library.
import type { ReactNode } from 'react'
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
}

// The text on the left; what goes with it on the right, or under it when the
// window is narrow.
export function EditorForm({ main, side }: EditorFormProps) {
  return (
    <div className="form form--split">
      <div className="form__main">{main}</div>
      <div className="form__side">
        <ColumnResizer column="side" edge="left" label="Largeur de la colonne de droite" />
        {side}
      </div>
    </div>
  )
}

export function FavoriteToggle({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={`favorite-toggle${active ? ' is-active' : ''}`}
      title={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      aria-pressed={active}
      onClick={onToggle}
    >
      <span aria-hidden="true">★</span> Favori
    </button>
  )
}
