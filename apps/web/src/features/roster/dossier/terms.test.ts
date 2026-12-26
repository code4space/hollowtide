import { describe, expect, it } from 'vitest'
import { piecesOf } from './terms'

const wordsIn = (text: string) => piecesOf(text).flatMap((piece) => (typeof piece === 'string' ? [] : [[piece.word, piece.term.id]]))

describe('words of the game', () => {
  it('finds them in any form, and loses no letter', () => {
    const text = 'Burns a foe. Weakness hits chip away its Guard, and a critical hit adds momentum.'
    expect(wordsIn(text)).toEqual([['Burns', 'burn'], ['Weakness hits', 'weakSpot'], ['Guard', 'guard'], ['critical hit', 'critical'], ['momentum', 'momentum']])
    expect(piecesOf(text).map((piece) => (typeof piece === 'string' ? piece : piece.word)).join('')).toBe(text)
  })

  it('explains each once, where it comes up first', () => {
    expect(wordsIn('Poisons a foe. Poisoned foes take more.')).toEqual([['Poisons', 'poison']])
    expect(wordsIn('For every foe. Waits for a full wave.')).toEqual([['full wave', 'momentum']])
  })

  it('leaves ordinary words alone', () => {
    expect(wordsIn('It guards the harbour, remarks on nothing and is unshocked.')).toEqual([])
    expect(piecesOf('')).toEqual([])
  })
})
