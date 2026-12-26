import { describe, expect, it } from 'vitest'
import { overShelf, standClear } from './target'

const card = { left: 10, top: 600, width: 80, height: 70 }

it('stands at its thing, and points at it', () => {
  expect(overShelf(card, null)).toEqual({ points: true, area: card })
  expect(overShelf(card, 594)).toEqual({ points: true, area: card })
})

it('makes room for the row above, and lets the ring do the pointing', () => {
  const guard = { ...card, top: 700 }
  expect(overShelf(guard, 600)).toEqual({ points: false, area: { ...card, height: 170 } })
})

describe('a hint beside somebody who must stay in sight', () => {
  const guest = { left: 600, top: 500, width: 200, height: 200 }
  const baits = { left: 300, top: 760, width: 700, height: 100 }
  const tip = { left: 560, top: 620, width: 280, height: 130 }
  const words = { left: 550, top: 250, width: 300, height: 180 }
  const covers = (spot: { left: number; top: number }, { left, top, width, height }: typeof guest) =>
    spot.left < left + width && left < spot.left + tip.width && spot.top < top + height && top < spot.top + tip.height

  it('stays where it is when it covers nobody', () => {
    expect(standClear(baits, { ...tip, left: 40 }, { width: 1440, height: 900 }, [[guest]])).toBeNull()
    expect(standClear(baits, tip, { width: 1440, height: 900 }, [])).toBeNull()
  })

  it('moves to the side where the page is wide', () => {
    const spot = standClear(baits, tip, { width: 1440, height: 900 }, [[guest, words], [guest]])!
    for (const thing of [guest, words, baits]) expect(covers(spot, thing)).toBe(false)
  })

  it('would rather cover words than the guest', () => {
    const phone = { width: 360, height: 640 }
    const [small, board, belt] = [{ left: 110, top: 300, width: 140, height: 120 }, { left: 40, top: 100, width: 280, height: 180 }, { left: 10, top: 440, width: 340, height: 120 }]
    const strip = { left: 12, top: 350, width: 336, height: 80 }
    const spot = standClear(belt, strip, phone, [[small, board, { left: 0, top: 0, width: 360, height: 70 }], [small]])!
    expect(spot.top + strip.height).toBeLessThanOrEqual(small.top)
  })
})
