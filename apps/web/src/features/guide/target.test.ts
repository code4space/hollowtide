import { expect, it } from 'vitest'
import { overShelf } from './target'

const card = { left: 10, top: 600, width: 80, height: 70 }

it('stands at its thing, and points at it', () => {
  expect(overShelf(card, null)).toEqual({ points: true, area: card })
  expect(overShelf(card, 594)).toEqual({ points: true, area: card })
})

it('makes room for the row above, and lets the ring do the pointing', () => {
  const guard = { ...card, top: 700 }
  expect(overShelf(guard, 600)).toEqual({ points: false, area: { ...card, height: 170 } })
})
