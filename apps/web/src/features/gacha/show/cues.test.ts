import { describe, expect, it } from 'vitest'
import type { Element, Tier } from '@hollowtide/contracts'
import { makeGuest } from '../../../test/guests'
import { joinedCues, offerCues, REFUSED_CUES, revealCues, type Cue } from './cues'
import { scriptFor } from './script'
import { throwFor } from './throwing'

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6, 7, 8]
const cuesFor = (tier: Tier, elements: Element[] = ['ember']) => {
  const guest = makeGuest(tier)
  const cast = [{ ...guest, species: { ...guest.species, elements } }]
  const script = scriptFor([{ id: guest.id, tier, fresh: true }])
  return { script, cues: revealCues(script, cast) }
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
      return named(cues.filter(({ at }) => at < script.entrances[0]!.leap)).join()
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
})

describe('an offered charm', () => {
  const plan = { tier: 6 as Tier, chance: 40, refusals: 0 }

  it('has no beats before a certain yes', () => {
    expect(throwFor({ ...plan, chance: 100 }).beats).toBe(0)
    expect(throwFor(plan).beats).toBe(3)
  })

  it('takes less time with every refusal', () => {
    const ends = [0, 1, 2, 5].map((refusals) => throwFor({ ...plan, refusals }).end)
    expect(ends).toEqual([...ends].sort((a, b) => b - a))
    expect(offerCues(throwFor(plan))).toHaveLength(4)
  })

  it('has a theme for a yes and none for a no', () => {
    const { species } = makeGuest(6)
    expect(named(joinedCues('new', species))).toContain('caught')
    expect(REFUSED_CUES.some((cue) => 'jingle' in cue)).toBe(false)
    expect(named(joinedCues('star', species))).toContain('starFly')
    expect(named(joinedCues('shards', species))).toContain('shards')
  })
})
