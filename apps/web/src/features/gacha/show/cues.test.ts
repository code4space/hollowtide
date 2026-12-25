import { describe, expect, it } from 'vitest'
import type { Element, EncounterView, OfferResult, Tier } from '@hollowtide/contracts'
import { makeGuest } from '../../../test/guests'
import { answerCues, callCues, decideCues, revealCues, type Cue } from './cues'
import { planFor } from './deciding'
import { scriptFor } from './script'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const cuesFor = (tier: Tier, elements: Element[] = ['ember'], patch: Partial<EncounterView> = {}) => {
  const guest = makeGuest(tier, patch)
  const script = scriptFor({ tier, fresh: true })
  return { script, cues: revealCues(script, { ...guest, species: { ...guest.species, elements } }) }
}
const named = (cues: readonly Cue[]) => cues.flatMap((cue) => ('jingle' in cue ? [cue.jingle] : 'sound' in cue ? [cue.sound] : []))

describe('the sounds of a reveal', () => {
  it('come in order and inside the show', () => {
    for (const tier of TIERS) {
      const { script, cues } = cuesFor(tier)
      const times = cues.map(({ at }) => at)
      expect(times).toEqual([...times].sort((a, b) => a - b))
      expect(times[0]).toBe(0)
      expect(times.at(-1)).toBeLessThanOrEqual(script.end)
    }
  })

  it('tell the tier before anybody can be seen', () => {
    const heard = TIERS.map((tier) => {
      const { script, cues } = cuesFor(tier)
      return named(cues.filter(({ at }) => at < script.entrance.leap)).join()
    })
    expect(new Set(heard).size).toBe(TIERS.length)
  })

  it('tell no element before the tier is told', () => {
    for (const tier of TIERS) {
      const before = (element: Element) => {
        const { script, cues } = cuesFor(tier, [element])
        return cues.filter(({ at }) => at < script.told)
      }
      expect(before('ember')).toEqual(before('tide'))
    }
  })

  it('keep the music the same for everybody until the tier is told', () => {
    const levels = TIERS.map((tier) => {
      const { script, cues } = cuesFor(tier)
      return cues.flatMap((cue) => ('hush' in cue && cue.at < script.told ? [cue.hush] : []))
    })
    for (const level of levels) expect(level).toEqual(levels[0])
  })

  it('give every element a voice of its own', () => {
    const elements: Element[] = ['ember', 'tide', 'bloom', 'spark', 'frost', 'stone', 'gale', 'venom', 'lumen', 'gloom']
    expect(new Set(elements.map((element) => named(cuesFor(5, [element]).cues).join())).size).toBe(elements.length)
  })

  it('bring the music back in the end', () => {
    for (const tier of TIERS) {
      const levels = cuesFor(tier).cues.flatMap((cue) => ('hush' in cue ? [cue.hush] : []))
      expect(levels.at(-1)).toBe(1)
      expect(levels[0]).toBeLessThan(1)
    }
  })

  it('let somebody who came back be heard by its prints', () => {
    expect(named(cuesFor(3, ['ember'], { trail: true }).cues)).toContain('trailFound')
    expect(named(cuesFor(3).cues)).not.toContain('trailFound')
  })
})

describe('bait and answers', () => {
  const answerFor = (tier: Tier, patch: Partial<OfferResult>) => named(answerCues({ caught: true, escaped: false, duplicate: null, ...patch }, makeGuest(tier)))

  it('sound different when bait is scattered', () => expect(named(callCues('reed'))[0]).not.toBe(named(callCues(null))[0]))

  it('beat once for every thought', () => {
    const plan = planFor({ tier: 7, sure: false, steady: false })
    expect(named(decideCues(plan, 5))).toHaveLength(plan.beats)
  })

  it('have a theme for a yes and none for a no', () => {
    expect(answerFor(6, {})).toContain('caught')
    expect(answerFor(6, { duplicate: { starGained: true, shards: 0, dust: 5 } })).toContain('starFly')
    expect(answerFor(6, { duplicate: { starGained: false, shards: 20, dust: 5 } })).toContain('shards')
    expect(answerCues({ caught: false, escaped: false, duplicate: null }, makeGuest(6)).some((cue) => 'jingle' in cue)).toBe(false)
  })

  it('give each of the greatest a feast of its own', () => {
    expect(new Set(([5, 6, 7, 8] as Tier[]).map((tier) => answerFor(tier, {}).join())).size).toBe(4)
  })

  it('tell an escape from a refusal', () => {
    expect(answerFor(4, { caught: false, escaped: true })).toEqual(expect.arrayContaining(['slipAway', 'trailFound']))
    expect(answerFor(4, { caught: false })).not.toContain('slipAway')
  })
})
