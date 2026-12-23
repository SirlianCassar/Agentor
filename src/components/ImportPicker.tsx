// Window over the settings that lists what an import brings, grouped, with a
// box per line: checked is imported, unchecked is left out.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { UiIcon } from './UiIcon'

export interface ImportPickerItem {
  id: string
  label: string
  meta?: string
  // Shown, never selectable: already in Agentor.
  disabled?: boolean
}

export interface ImportPickerGroup {
  key: string
  label: string
  badge?: string
  meta?: string
  items: ImportPickerItem[]
}

export interface ImportPickerProps {
  title: string
  groups: ImportPickerGroup[]
  initialSelected: Iterable<string>
  confirmLabel: string
  onConfirm: (selected: Set<string>) => void
  onClose: () => void
}

const fold = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function GroupBox({ checked, mixed, disabled, label, onChange }: {
  checked: boolean
  mixed: boolean
  disabled: boolean
  label: string
  onChange: (checked: boolean) => void
}) {
  // React resets the property on each render of `checked`: set it every time.
  return (
    <input
      ref={(node) => {
        if (node) node.indeterminate = mixed
      }}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={label}
      onChange={(event) => onChange(event.target.checked)}
    />
  )
}

export function ImportPicker({ title, groups, initialSelected, confirmLabel, onConfirm, onClose }: ImportPickerProps) {
  const [selected, setSelected] = useState(() => new Set(initialSelected))
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const filterRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    filterRef.current?.focus()
  }, [])

  const needle = fold(filter.trim())
  const visible = useMemo(() => {
    if (!needle) return groups
    return groups
      .map((group) => {
        if (fold(group.label).includes(needle)) return group
        const items = group.items.filter((item) => fold(`${item.label} ${item.meta ?? ''}`).includes(needle))
        return items.length ? { ...group, items } : null
      })
      .filter((group): group is ImportPickerGroup => group !== null)
  }, [groups, needle])

  const selectable = (items: ImportPickerItem[]) => items.filter((item) => !item.disabled)
  const total = groups.reduce((sum, group) => sum + selectable(group.items).length, 0)
  const chosen = groups.reduce((sum, group) => sum + selectable(group.items).filter((item) => selected.has(item.id)).length, 0)

  const setMany = (items: ImportPickerItem[], checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      for (const item of selectable(items)) {
        if (checked) next.add(item.id)
        else next.delete(item.id)
      }
      return next
    })

  const toggleOpen = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const allVisible = visible.flatMap((group) => group.items)

  return createPortal(
    <div
      className="import-picker-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="import-picker"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          onClose()
        }}
      >
        <header className="import-picker__bar">
          <h2>{title}</h2>
          <input
            ref={filterRef}
            className="import-picker__filter"
            type="search"
            value={filter}
            placeholder="Filtrer"
            aria-label="Filtrer"
            onChange={(event) => setFilter(event.target.value)}
          />
          <button type="button" className="import-picker__icon" title="Tout cocher" aria-label="Tout cocher" onClick={() => setMany(allVisible, true)}>
            <UiIcon name="check" />
          </button>
          <button type="button" className="import-picker__icon" title="Tout décocher" aria-label="Tout décocher" onClick={() => setMany(allVisible, false)}>
            <UiIcon name="close" />
          </button>
        </header>
        <ul className="import-picker__list">
          {visible.map((group) => {
            const items = selectable(group.items)
            const count = items.filter((item) => selected.has(item.id)).length
            const expanded = Boolean(needle) || open.has(group.key)
            return (
              <li key={group.key} className="import-picker__group">
                <div className="import-picker__head">
                  <GroupBox
                    checked={items.length > 0 && count === items.length}
                    mixed={count > 0 && count < items.length}
                    disabled={!items.length}
                    label={group.label}
                    onChange={(checked) => setMany(group.items, checked)}
                  />
                  <button type="button" className="import-picker__name" aria-expanded={expanded} onClick={() => toggleOpen(group.key)}>
                    <UiIcon name="caretRight" className={`import-picker__caret${expanded ? ' is-open' : ''}`} />
                    {group.badge ? <span className="import-picker__badge">{group.badge}</span> : null}
                    <span className="import-picker__label">{group.label}</span>
                  </button>
                  {group.meta ? <span className="import-picker__meta">{group.meta}</span> : null}
                  <span className="import-picker__count">
                    {count}/{items.length}
                  </span>
                </div>
                {expanded ? (
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <label className={`import-picker__item${item.disabled ? ' is-disabled' : ''}`}>
                          <input
                            type="checkbox"
                            checked={!item.disabled && selected.has(item.id)}
                            disabled={item.disabled}
                            onChange={(event) => setMany([item], event.target.checked)}
                          />
                          <span className="import-picker__label">{item.label}</span>
                          {item.meta ? <span className="import-picker__meta">{item.meta}</span> : null}
                        </label>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            )
          })}
          {!visible.length ? <li className="import-picker__none">Rien ne correspond.</li> : null}
        </ul>
        <footer className="import-picker__foot">
          <span className="import-picker__total">
            {chosen}/{total}
          </span>
          <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
            Annuler
          </button>
          <button type="button" className="btn btn--primary btn--small" onClick={() => onConfirm(selected)}>
            {confirmLabel}
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  )
}
