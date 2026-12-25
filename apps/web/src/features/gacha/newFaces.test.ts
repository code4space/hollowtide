import { expect, it } from 'vitest'
import type { AlmanacEntry, OddsResponse, SpeciesSource, Tier } from '@hollowtide/contracts'
import { species } from '../../test/fixtures'
import { chanceOfNew } from './newFaces'

const odds = [{ tier: 1, chance: 60, speciesCount: 4 }, { tier: 3, chance: 30, speciesCount: 2 }, { tier: 6, chance: 10, speciesCount: 1 }] as OddsResponse['encounter']
const met = (tier: Tier, source: SpeciesSource = 'wild') => ({ source, species: { ...species, tier } }) as AlmanacEntry
const pity = { drawsSinceRare: 0, guaranteedAt: 30, rareTier: 6 as Tier }

it('is certain for a new player', () => expect(chanceOfNew(odds, [], pity)).toBe(100))

it('counts out everybody who was met', () => {
  expect(chanceOfNew(odds, [met(1), met(1), met(3)], pity)).toBeCloseTo(60 * 0.5 + 30 * 0.5 + 10)
})

it('ignores those who never come to the glade', () => expect(chanceOfNew(odds, [met(6, 'branch'), met(6, 'mission')], pity)).toBe(100))

it('only counts the rare when the next one is sure to be rare', () => {
  expect(chanceOfNew(odds, [met(6)], { ...pity, drawsSinceRare: 29 })).toBe(0)
  expect(chanceOfNew(odds, [met(1), met(1)], { ...pity, drawsSinceRare: 29 })).toBe(100)
})
