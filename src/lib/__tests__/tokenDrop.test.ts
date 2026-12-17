import { describe, expect, it } from 'vitest'
import { droppedTokens, placeToken } from '../tokenDrop'

const [tag, , addition] = droppedTokens
const drop = (text: string, offset: number, token = tag) => {
  const { at, before, after } = placeToken(text, offset, token)
  return `${text.slice(0, at)}${before}${token.text}${after}${text.slice(at)}`
}

describe('token dropped in a text', () => {
  it('never cuts a word and keeps it apart', () => {
    expect(drop('Bonjour Claire', 2)).toBe('<TAG> Bonjour Claire')
    expect(drop('Bonjour Claire', 6)).toBe('Bonjour <TAG> Claire')
    expect(drop('Bonjour Claire', 8)).toBe('Bonjour <TAG> Claire')
    expect(drop('Bonjour ,', 8)).toBe('Bonjour <TAG>,')
    expect(drop('Commande #', 10)).toBe('Commande #<TAG>')
  })

  it('never cuts another token, but may fill an addition', () => {
    expect(drop('Le <PRODUCT>', 5)).toBe('Le <TAG> <PRODUCT>')
    expect(drop('Le <PRODUCT>', 11)).toBe('Le <PRODUCT> <TAG>')
    expect(drop('§voir §', 6)).toBe('§voir <TAG>§')
    expect(drop('§voir§', 6)).toBe('§voir§ <TAG>')
    expect(drop('§voir §', 6, addition)).toBe('§voir § §texte§')
  })

  it('accepts an empty text and an offset out of it', () => {
    expect(drop('', 0)).toBe('<TAG>')
    expect(drop('Fin.\n', 99)).toBe('Fin.\n<TAG>')
  })
})
