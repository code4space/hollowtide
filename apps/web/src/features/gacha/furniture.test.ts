import { expect, it } from 'vitest'
import { player } from '../../test/fixtures'
import { makeGlade } from '../../test/guests'
import { furnitureFor } from './furniture'

const glade = (kinds: number, draw = 5) => makeGlade(null, { standing: { kinds, tier: 5, next: null, newcomer: 0 }, balances: { ...player.balances, draw } })

it('grows with every friend', () => {
  expect(furnitureFor(glade(1), true)).toEqual({ knows: false, scatters: false })
  expect(furnitureFor(glade(2), true)).toEqual({ knows: true, scatters: false })
  expect(furnitureFor(glade(4), true)).toEqual({ knows: true, scatters: true })
})

it('hides nothing from those who have the guide behind them', () => {
  expect(furnitureFor(glade(1), false)).toEqual({ knows: true, scatters: true })
})

it('offers bait to whoever is out of searches', () => {
  expect(furnitureFor(glade(1, 0), true)).toEqual({ knows: false, scatters: true })
})
