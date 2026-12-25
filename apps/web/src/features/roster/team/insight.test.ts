import { describe, expect, it } from 'vitest'
import type { CreatureView, SpeciesView, TeamView } from '@hollowtide/contracts'
import { creature } from '../../../test/fixtures'
import { changeBetween, placeFor, warningsOf, weaknessesOf } from './insight'
import { guessOf, reasonFor, triosOf } from './suggest'

let count = 100
const kin = (name: string, species: Partial<SpeciesView>, patch: Partial<CreatureView> = {}): CreatureView => ({
  ...creature, id: name, ...patch, species: { ...creature.species, id: ++count, name, ...species },
})
const tank = kin('Tank', { role: 'Tanker', weakTo: ['stone'] })
const hitter = kin('Hitter', { role: 'Combat', weakTo: ['stone', 'tide'] })
const nurse = kin('Nurse', { role: 'Support', weakTo: ['gloom'] })
const view = (bonuses: string[], bonds: string[] = []): TeamView => ({
  bonuses, gap: null, bonds: bonds.map((name) => ({ id: name, kind: 'weather', icon: 'kilnHeat', name, from: [], to: [], status: null })),
})

describe('weaknessesOf', () => {
  it('lists the most shared weakness first', () => {
    expect(weaknessesOf([nurse, tank, hitter])).toEqual([['stone', ['Tank', 'Hitter']], ['gloom', ['Nurse']], ['tide', ['Hitter']]])
  })
})

describe('what a team should mind', () => {
  it('nothing, for one of each role', () => expect(warningsOf([tank, hitter, nurse])).toEqual([]))

  it('a missing Tanker, with the filter that helps', () => {
    expect(warningsOf([hitter, nurse, { ...hitter, id: 'other' }])).toEqual([{ id: 'noTanker', text: 'No Tanker. Nobody stands in front.', seek: 'Tanker' }])
  })

  it('an element all of them fear, and somebody far behind', () => {
    const young = kin('Young', { role: 'Support', weakTo: ['stone'] }, { level: 0 })
    expect(warningsOf([tank, hitter, young]).map(({ text }) => text)).toEqual(['All three fear stone.', 'Young is 12 levels behind.'])
  })

  it('is quiet while places are free', () => expect(warningsOf([hitter])).toEqual([]))
})

describe('what a pick changes', () => {
  it('names what is gained and lost', () => {
    expect(changeBetween(view(['Full Crew: all stats +8%'], ['Conduct']), view(['Kindred: attack +8%'], ['Conduct']))).toEqual({ gained: ['Kindred'], lost: ['Full Crew'] })
  })

  it('takes the place of a twin, then a free one, then the weakest of its role', () => {
    const rival = kin('Rival', { role: 'Combat' })
    expect(placeFor([tank, hitter], { ...hitter, id: 'twin' })).toBe(1)
    expect(placeFor([tank, hitter], rival)).toBe(2)
    expect(placeFor([tank, hitter, nurse], rival)).toBe(1)
    expect(placeFor([hitter, nurse, rival], tank)).toBe(0)
  })
})

describe('a suggestion', () => {
  it('starts from the strongest of each role', () => {
    const strong = kin('Strong', { role: 'Combat', weakTo: [] }, { power: 900 })
    const [first] = triosOf([[tank], [hitter, strong], [nurse]])
    expect(first!.map(({ species }) => species.name)).toEqual(['Tank', 'Strong', 'Nurse'])
  })

  it('works without one of the roles', () => expect(triosOf([[], [hitter], [nurse]])[0]).toHaveLength(2))

  it('prefers a team that helps each other, and says why', () => {
    const trio = [tank, hitter, nurse]
    expect(guessOf(trio, view(['Full Crew: all stats +8%']))).toBeGreaterThan(guessOf(trio, view([])))
    expect(reasonFor(trio, view(['Full Crew: all stats +8%'], ['Conduct']))).toBe('One of each role, and strong ones. Together they have Full Crew, Conduct. No element hurts all of them.')
  })
})
