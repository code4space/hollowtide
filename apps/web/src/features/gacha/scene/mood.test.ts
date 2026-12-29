import { describe, expect, it } from 'vitest'
import type { Tier } from '@hollowtide/contracts'
import { makeGuest } from '../../../test/guests'
import type { Act } from '../show/Director'
import { scriptFor } from '../show/script'
import { drifted, moodOf } from './mood'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const revealOf = (tier: Tier, grown: boolean) => {
  const script = scriptFor({ tier, fresh: true, grown })
  return { script, act: { kind: 'reveal', script, guest: makeGuest(tier, { grown: grown ? { level: 24 } : null }) } as Act }
}

describe('the mood of a place', () => {
  it('lays the water still before the reflection of somebody grown, whatever its tier', () => {
    for (const tier of TIERS) {
      const { script, act } = revealOf(tier, true)
      expect(script.mirror, `tier ${tier}`).not.toBeNull()
      expect(moodOf(act, script.mirror! + 0.01, null).flood).toBe(1)
    }
  })
  it('keeps that for them alone', () => {
    for (const tier of TIERS.slice(0, 4)) {
      const { script, act } = revealOf(tier, false)
      for (let t = 0; t < script.end; t += 0.1) expect(moodOf(act, t, null).flood).toBe(0)
    }
  })
  it('puts out every light for the greatest, and only for them', () => {
    const darkest = TIERS.map((tier) => {
      const { script, act } = revealOf(tier, false)
      return Math.max(...Array.from({ length: 100 }, (_, i) => moodOf(act, (i / 100) * script.end, null).dark))
    })
    expect(darkest).toEqual([0, 0, 0, 0, 0, 0, 0, 1])
  })
  it('flows to another mood and stays there', () => {
    const night = { charms: 1, dusk: 0, night: 1, flood: 1, dark: 0 }
    let mood = { charms: 0, dusk: 0, night: 0, flood: 0, dark: 0 }
    const first = (mood = drifted(mood, night, 0.1))
    expect(first.night).toBeGreaterThan(0)
    expect(first.night).toBeLessThan(0.3)
    for (let i = 0; i < 40; i++) mood = drifted(mood, night, 0.1)
    expect(mood).toEqual(night)
  })
})
