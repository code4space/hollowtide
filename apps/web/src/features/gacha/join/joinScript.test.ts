import { describe, expect, it } from 'vitest'
import type { Tier } from '@hollowtide/contracts'
import { CRACKS, EYES, joinScriptFor, momentOf, MOON, PULLS, STAR_COUNT, starAt, STARS, toldOf } from './joinScript'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const isRising = (moments: readonly number[]) => expect(moments).toEqual([...moments].sort((a, b) => a - b))

describe('the script of a joining', () => {
  it('goes from the dark to somebody to its name', () => {
    for (const tier of TIERS) for (const fresh of [true, false]) {
      const { cut, reveal, plate, end } = joinScriptFor(tier, fresh)
      isRising([0, cut, reveal, plate, end])
    }
  })

  it('is quick for the many, long for the few, and shorter for a known face', () => {
    const plates = (fresh: boolean) => TIERS.map((tier) => joinScriptFor(tier, fresh).plate)
    for (const fresh of [true, false]) isRising(plates(fresh))
    expect(joinScriptFor(2, true).plate).toBeLessThan(1)
    expect(joinScriptFor(2, false).plate).toBeLessThan(0.5)
    plates(true).forEach((plate, i) => expect(plates(false)[i]).toBeLessThan(plate))
  })

  it('gives each of the three greatest a story nobody else has', () => {
    const ideas = TIERS.map((tier) => joinScriptFor(tier, true).idea)
    for (const tier of [6, 7, 8]) expect(ideas.filter((idea) => idea === ideas[tier - 1])).toHaveLength(1)
  })

  it('counts the story from the cut to the reveal', () => {
    const script = joinScriptFor(8, true)
    expect(toldOf(script, 0)).toBe(0)
    expect(toldOf(script, momentOf(script, 0.5))).toBeCloseTo(0.5)
    expect(toldOf(script, 99)).toBe(1)
  })

  it('tells each story in order, and has told it all when somebody appears', () => {
    isRising([0, ...Array.from({ length: STAR_COUNT }, (_, i) => starAt(i, STAR_COUNT)), STARS.lines, STARS.filled, 1])
    isRising([0, MOON.risen, MOON.enters, MOON.stands, ...CRACKS, 1])
    isRising([0, EYES.open, EYES.blink, ...PULLS, 1])
  })
})
