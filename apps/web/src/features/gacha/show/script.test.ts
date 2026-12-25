import { describe, expect, it } from 'vitest'
import type { Tier } from '@hollowtide/contracts'
import { freeAt, momentAt, scriptFor, skipFrom, stageAt, themeAt, type Caller } from './script'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const caller = (tier: Tier, fresh = true, id = `t${tier}`): Caller => ({ id, tier, fresh })
const alone = (tier: Tier, fresh = true, lowest: Tier = 1) => scriptFor([caller(tier, fresh)], lowest)

describe('the script of a reveal', () => {
  it('climbs to the true tier and never past it', () => {
    for (const tier of TIERS) {
      const script = alone(tier)
      for (let t = 0; t <= script.end + 1; t += 0.05) expect(momentAt(script, t).reached).toBeLessThanOrEqual(tier)
      expect(momentAt(script, script.told).reached).toBe(tier)
    }
  })

  it.each([true, false])('tells everything in order, fresh %s', (fresh) => {
    for (const tier of TIERS) {
      const { climb, told, turned, entrances, named, end } = alone(tier, fresh)
      const order = [...climb, told, turned, ...entrances.flatMap(({ shape, leap, land }) => [shape, leap, land]), named, end]
      expect(order).toEqual([...order].sort((a, b) => a - b))
      expect(stageAt(alone(tier, fresh), told - 0.01)).toBe('climbing')
    }
  })

  it('is short for the many, long for the few, shorter for the known', () => {
    const ends = TIERS.map((tier) => alone(tier).end)
    expect(ends).toEqual([...ends].sort((a, b) => a - b))
    expect(ends[1]).toBeLessThan(2)
    expect(ends[7]).toBeGreaterThan(10)
    for (const tier of TIERS) expect(alone(tier, false).end).toBeLessThan(alone(tier).end)
    expect(alone(2, false).end).toBeLessThan(1.1)
  })

  it('shows no lower colour when the rare guest was promised', () => {
    expect(momentAt(alone(6, true, 6), 0).reached).toBe(6)
    expect(momentAt(alone(8, true, 6), 0).reached).toBe(6)
    expect(momentAt(alone(8), 0).reached).toBe(1)
  })

  it('lets the rare step out last and one by one', () => {
    const party = scriptFor([caller(7), caller(1, false), caller(6), caller(4), caller(2)])
    expect(party.tier).toBe(7)
    expect(party.entrances.map(({ id }) => id)).toEqual(['t1', 't2', 't4', 't6', 't7'])
    const [first, second, , sixth, last] = party.entrances
    expect(second!.leap).toBeLessThan(first!.land)
    expect(last!.shape).toBeGreaterThanOrEqual(sixth!.land)
    expect(party.named).toBeGreaterThan(last!.land)
  })

  it('welcomes five common guests in less time than two', () => {
    const party = scriptFor(TIERS.slice(0, 5).map((tier) => caller(tier, false)))
    expect(party.end).toBeLessThan(3.5)
  })

  it.each([true, false])('opens the oldest theme on the landing, fresh %s, skipped or not', (fresh) => {
    const script = alone(8, fresh)
    const land = script.entrances[0]!.land
    expect(land - themeAt(script)).toBeCloseTo(4.34, 1)
    expect(land - Math.max(themeAt(script), skipFrom(script, 0))).toBeCloseTo(4.34, 1)
  })

  it('gives the page back after the name, but later for the greatest', () => {
    for (const tier of TIERS) expect(freeAt(alone(tier))).toBe(tier < 7 ? alone(tier).named : alone(tier).end)
  })

  it('never skips past the entrance of somebody rare', () => {
    for (const tier of TIERS) {
      const script = alone(tier)
      const once = skipFrom(script, 0)
      const { leap } = script.entrances[0]!
      expect(once).toBe(tier < 6 ? script.end : tier < 8 ? leap - 0.1 : themeAt(script))
      expect(tier < 6 || (once > script.told && once < leap)).toBe(true)
      expect(skipFrom(script, script.entrances[0]!.leap)).toBe(script.end)
    }
  })
})
