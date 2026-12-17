import { describe, expect, it } from 'vitest'
import { replaceTagAt } from '../tagDrop'

describe('value dropped on a tag', () => {
  const text = 'Bonjour <CLIENT>, votre <PRODUIT> [a:b] §et <SERIAL>§, <CLIENT>.'

  it('replaces only the tag aimed at', () => {
    expect(replaceTagAt(text, 0, 'Camille')?.text).toBe('Bonjour Camille, votre <PRODUIT> [a:b] §et <SERIAL>§, <CLIENT>.')
    expect(replaceTagAt(text, 2, 'Camille')?.text).toBe('Bonjour <CLIENT>, votre <PRODUIT> [a:b] §et <SERIAL>§, Camille.')
  })

  it('puts the cursor after the value', () => {
    expect(replaceTagAt(text, 0, 'Camille')?.cursor).toBe('Bonjour Camille'.length)
  })

  it('does nothing for a tag that is gone', () => {
    expect(replaceTagAt(text, 3, 'Camille')).toBeNull()
  })
})
