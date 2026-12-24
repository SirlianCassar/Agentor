// The left panel always displays snippets and stays expanded. Its field
// filters the snippets only, in place.
import { useMemo, useState, type CSSProperties, type MouseEvent } from 'react'
import { UiIcon } from '../../components/UiIcon'
import type { Category, Snippet } from '../../lib/types'
import { searchLibrary, snippetSearchEntry } from '../../lib/unifiedSearch'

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
  const [query, setQuery] = useState('')
  const shownSnippets = useMemo(() => {
    if (!query.trim()) return snippets
    const found = new Set(
      searchLibrary(snippets.map(snippetSearchEntry), query, { limit: snippets.length })
        .flatMap((group) => group.items)
        .map((entry) => entry.id),
    )
    return snippets.filter((snippet) => found.has(snippet.id))
  }, [query, snippets])
  const groups = useMemo(() => {
    const categories = snippetCategories.map((category) => ({
      ...category, items: shownSnippets.filter((snippet) => snippet.categoryId === category.id),
    }))
    const other = shownSnippets.filter((snippet) => !snippetCategories.some((category) => category.id === snippet.categoryId))
    return [...categories, { id: '', name: 'Sans catégorie', items: other }].filter((group) => group.items.length)
  }, [shownSnippets, snippetCategories])
  return (
    <aside className="sidebar library" aria-label="Snippets">
      <div className="library__top">
        <span className="library__heading">Snippets</span>
        {query.trim() ? <span className="library__count">{shownSnippets.length}/{snippets.length}</span> : null}
      </div>
      <div className="section-search section-search--snippets">
        <UiIcon name="search" className="section-search__icon" />
        <input
          value={query}
          placeholder="Chercher un snippet"
          aria-label="Chercher dans les snippets"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !query) return
            event.stopPropagation()
            setQuery('')
          }}
        />
        {query ? (
          <button type="button" className="section-search__clear" title="Effacer la recherche" aria-label="Effacer la recherche" onClick={() => setQuery('')}>
            <UiIcon name="close" />
          </button>
        ) : null}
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
          {!groups.length ? <p className="library__empty">{query.trim() ? `Aucun snippet pour « ${query.trim()} ».` : 'Aucun snippet.'}</p> : null}
        </div>
    </aside>
  )
}
