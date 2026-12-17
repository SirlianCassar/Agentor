// The left panel always displays snippets and stays expanded.
import { useMemo, type CSSProperties, type MouseEvent } from 'react'
import type { Category, Snippet } from '../../lib/types'

export interface LibrarySidebarProps {
  snippets: Snippet[]
  snippetCategories: Category[]
  categoryColorById: Map<string, string>
  onSnippet: (snippet: Snippet) => void
  showSnippetTooltip: (snippet: Snippet, event: MouseEvent<HTMLElement>) => void
  hideSnippetTooltip: () => void
}

export function LibrarySidebar({ snippets, snippetCategories, categoryColorById,
  onSnippet, showSnippetTooltip, hideSnippetTooltip }: LibrarySidebarProps) {
  const groups = useMemo(() => {
    const categories = snippetCategories.map((category) => ({
      ...category, items: snippets.filter((snippet) => snippet.categoryId === category.id),
    }))
    const other = snippets.filter((snippet) => !snippetCategories.some((category) => category.id === snippet.categoryId))
    return [...categories, { id: '', name: 'Sans catégorie', items: other }].filter((group) => group.items.length)
  }, [snippets, snippetCategories])
  return (
    <aside className="sidebar library" aria-label="Snippets">
      <div className="library__top">
        <span className="library__heading">Snippets</span>
      </div>
        <div className="library__list">
          {groups.map((group) => <section key={group.id} className="library__group">
            <p className="library__category" style={categoryColorById.get(group.id) ? ({ '--item-color': categoryColorById.get(group.id) } as CSSProperties) : undefined}><span>{group.name}</span></p>
            {group.items.map((snippet) => {
              const color = categoryColorById.get(snippet.categoryId)
              return <button key={snippet.id} type="button" className={`library-item library-item--snippet${color ? ' library-item--tinted' : ''}`}
                style={color ? ({ '--item-color': color } as CSSProperties) : undefined}
                onMouseEnter={(event) => showSnippetTooltip(snippet, event)} onMouseLeave={hideSnippetTooltip}
                onClick={() => { hideSnippetTooltip(); onSnippet(snippet) }}>
                {color ? <span className="library-item__dot" style={{ background: color }} /> : null}
                <span className="library-item__text">
                  <span className="library-item__name">{snippet.title}</span>
                  {snippet.content.trim() ? <span className="library-item__preview">{snippet.content.replace(/\s+/g, ' ').trim()}</span> : null}
                </span>
              </button>
            })}
          </section>)}
          {!groups.length ? <p className="library__empty">Aucun snippet.</p> : null}
        </div>
    </aside>
  )
}
