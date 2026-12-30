import { describe, expect, it } from 'vitest'
import type { Tier } from '@hollowtide/contracts'
import { closeUpOf, freeAt, momentAt, scriptFor, skipFrom, stageAt, themeAt, type Script } from './script'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const revealOf = (tier: Tier, fresh = true, lowest: Tier = 1) => scriptFor({ tier, fresh }, lowest)

describe('somebody grown', () => {
  it.each([true, false])('is seen in the water first, fresh %s', (fresh) => {
    for (const tier of TIERS) {
      const [plain, grown] = [revealOf(tier, fresh), scriptFor({ tier, fresh, grown: true })]
      expect(plain.mirror).toBeNull()
      expect(grown.mirror).toBe(grown.turned)
      expect(grown.entrance.shape - grown.mirror!).toBeGreaterThan(1.5)
      expect(grown.entrance.land - grown.entrance.leap).toBeGreaterThan(0.99)
      // Nothing gives it away before the tier is told
      expect([grown.climb, grown.told]).toEqual([plain.climb, plain.told])
    }
  })
  it('lets nobody skip past the reflection and the entrance at once', () => {
    for (const tier of TIERS) {
      const script = scriptFor({ tier, fresh: true, grown: true })
      expect(skipFrom(script, 0)).toBeLessThan(script.entrance.leap)
      expect(skipFrom(script, script.entrance.leap)).toBe(script.end)
    }
  })
  it('is not looked at from too close', () => {
    for (const beat of closeUpOf(scriptFor({ tier: 6, fresh: true, grown: true }))!.beats) expect(beat).toBeLessThan(scriptFor({ tier: 6, fresh: true, grown: true }).mirror!)
  })
})

describe('the script of a reveal', () => {
  it('climbs to the true tier and never past it', () => {
    for (const tier of TIERS) {
      const script = revealOf(tier)
      for (let t = 0; t <= script.end + 1; t += 0.05) expect(momentAt(script, t).reached).toBeLessThanOrEqual(tier)
      expect(momentAt(script, script.told).reached).toBe(tier)
    }
  })

  it.each([true, false])('tells everything in order, fresh %s', (fresh) => {
    for (const tier of TIERS) {
      const script = revealOf(tier, fresh)
      const { climb, told, turned, entrance: { shape, leap, land }, named, end } = script
      const order = [...climb, told, turned, shape, leap, land, named, end]
      expect(order).toEqual([...order].sort((a, b) => a - b))
      expect(stageAt(script, told - 0.01)).toBe('climbing')
    }
  })

  it('is short for the many, long for the few, shorter for the known', () => {
    const ends = TIERS.map((tier) => revealOf(tier).end)
    expect(ends).toEqual([...ends].sort((a, b) => a - b))
    expect(ends[1]).toBeLessThan(2)
    expect(ends[7]).toBeGreaterThan(10)
    for (const tier of TIERS) expect(revealOf(tier, false).end).toBeLessThan(revealOf(tier).end)
    expect(revealOf(2, false).end).toBeLessThan(1.1)
  })

  it('shows no lower colour when the rare guest was promised', () => {
    const first = (script: Script) => momentAt(script, script.climb[0]!).reached
    expect(first(revealOf(6, true, 6))).toBe(6)
    expect(first(revealOf(8, true, 6))).toBe(6)
    expect(first(revealOf(8))).toBe(1)
  })

  it('leans forward for the rare, while there still is something to guess', () => {
    for (const tier of TIERS) {
      const script = revealOf(tier)
      const shot = closeUpOf(script)
      expect(shot !== null).toBe(tier === 6 || tier === 7)
      for (const beat of shot?.beats ?? []) expect(beat > script.told && beat < script.entrance.leap).toBe(true)
    }
  })

  it.each([true, false])('opens the oldest theme on the landing, fresh %s, skipped or not', (fresh) => {
    const script = revealOf(8, fresh)
    const { land } = script.entrance
    expect(land - themeAt(script)).toBeCloseTo(4.34, 1)
    expect(land - Math.max(themeAt(script), skipFrom(script, 0))).toBeCloseTo(4.34, 1)
  })

  it('gives the page back after the name, but later for the greatest', () => {
    for (const tier of TIERS) expect(freeAt(revealOf(tier))).toBe(tier < 7 ? revealOf(tier).named : revealOf(tier).end)
  })

  it('never skips past the entrance of somebody rare', () => {
    for (const tier of TIERS) {
      const script = revealOf(tier)
      const once = skipFrom(script, 0)
      const { leap } = script.entrance
      expect(once).toBe(tier < 6 ? script.end : tier < 8 ? leap - 0.1 : themeAt(script))
      expect(tier < 6 || (once > script.told && once < leap)).toBe(true)
      expect(skipFrom(script, leap)).toBe(script.end)
    }
  })
})
