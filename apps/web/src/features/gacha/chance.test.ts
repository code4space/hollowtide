import { describe, expect, it } from 'vitest'
import type { ChancePart, Charm, Tier } from '@hollowtide/contracts'
import { balances } from '../../test/fixtures'
import { makeGuest, makeOdds, makeRing } from '../../test/guests'
import { adviceFor, chanceAt, qualitySoFar } from './chance'

const odds = makeOdds()
const part = (id: ChancePart['id'], factor: number): ChancePart => ({ id, name: id, factor })
// As the server told them for a guest of tier 6 with trust and company
const guest = makeGuest(6, {
  base: 12, parts: [part('base', 1), part('trust', 1.25), part('standing', 1.09), part('company', 1.1)],
  chances: { reed: { least: 18, best: 45 }, shell: { least: 22.5, best: 56.2 }, pearl: { least: 50.4, best: 71.9 }, moon: { least: 100, best: 100 } },
})

describe('the chance on the way', () => {
  it.each(['reed', 'shell', 'pearl', 'moon'] as Charm[])('begins and ends where the server says: %s', (charm) => {
    const { least, best } = guest.chances[charm]
    expect(chanceAt(guest, charm, charm === 'pearl' ? 0.5 : 0, odds)).toBeCloseTo(least, 0)
    expect(chanceAt(guest, charm, 1, odds)).toBeCloseTo(best, 0)
  })

  it('climbs with the approach', () => {
    const steps = [0, 0.25, 0.5, 0.75, 1].map((quality) => chanceAt(guest, 'reed', quality, odds))
    expect(steps).toEqual([...steps].sort((a, b) => a - b))
    expect(new Set(steps).size).toBe(steps.length)
  })

  it('stays inside what a newcomer or the limit allows', () => {
    const lucky = { ...guest, parts: [part('base', 1), part('newcomer', 1)], chances: { ...guest.chances, reed: { least: 60, best: 90 } } }
    expect([0, 0.5, 1].map((quality) => chanceAt(lucky, 'reed', quality, odds))).toEqual([60, 75, 90])
    const capped = { ...guest, parts: [part('base', 1), part('trust', 8)], chances: { ...guest.chances, reed: { least: 95, best: 95 } } }
    expect(chanceAt(capped, 'reed', 1, odds)).toBe(95)
  })

  it('promises no more than the least while the rules are unknown', () => expect(chanceAt(guest, 'reed', 1, undefined)).toBe(18))

  it('counts every ring ahead as missed, so it never falls for nothing', () => {
    const rings = [makeRing(700), makeRing(1400, { decoy: true }), makeRing(2100)]
    expect(qualitySoFar(rings, [], 'reed')).toBe(0)
    expect(qualitySoFar(rings, ['perfect'], 'reed')).toBe(0.5)
    expect(qualitySoFar(rings, ['perfect', 'ignored'], 'reed')).toBe(0.5)
    expect(qualitySoFar(rings, ['perfect', 'startled'], 'reed')).toBe(0.25)
    expect(qualitySoFar(rings, ['perfect', 'ignored', 'good'], 'reed')).toBe(0.75)
  })
})

describe('the advice', () => {
  const full = { ...balances, reed: 9, shell: 9, pearl: 9, moon: 9 }
  const of = (tier: Tier, purse = full) => adviceFor(makeGuest(tier), purse)

  it('goes with the rarity and never spends a moon', () => {
    expect(([1, 2, 3, 4, 5, 6, 7, 8] as Tier[]).map((tier) => of(tier))).toEqual(['reed', 'reed', 'shell', 'shell', 'shell', 'pearl', 'pearl', 'pearl'])
    expect(of(8, { ...full, reed: 0, shell: 0, pearl: 0 })).toBeNull()
  })

  it('takes the nearest one that is left', () => {
    expect(of(6, { ...full, pearl: 0 })).toBe('shell')
    expect(of(1, { ...full, reed: 0 })).toBe('shell')
  })

  it('never names a dearer one that changes nothing', () => {
    const even = { least: 60, best: 60 }
    expect(adviceFor(makeGuest(6, { chances: { reed: even, shell: even, pearl: even, moon: { least: 100, best: 100 } } }), full)).toBe('reed')
  })
})
