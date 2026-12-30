import { describe, expect, it } from 'vitest'
import type { Element, EncounterView, OfferResult, Tier } from '@hollowtide/contracts'
import { makeAnswer, makeDuplicate, makeGlade, makeGuest } from '../../../test/guests'
import { joinScriptFor } from '../join/joinScript'
import { dipsAt } from '../join/partScript'
import { answerCues, callCues, decideCues, revealCues, type Cue } from './cues'
import { planFor } from './deciding'
import { gradeOf, scriptFor } from './script'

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

  it('let the glade fall silent before somebody rare, and only then', () => {
    const [plain, quiet] = [[1, 2, 3, 4], [5, 6, 7, 8]].map((tiers) => tiers.map((tier) => {
      const { script, cues } = cuesFor(tier as Tier)
      return cues.flatMap((cue) => ('hush' in cue && cue.at < script.told ? [cue.hush] : []))
    }))
    for (const level of plain!) expect(level).toEqual(plain![0])
    for (const [level] of quiet!) expect(level).toBeLessThan(plain![0]![0]!)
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

describe('every place', () => {
  it('sounds like itself while somebody searches, and lasts for a slow server', () => {
    const [glade, stair] = [callCues(null, 'glade'), callCues(null, 'stair')]
    expect(named(stair)).not.toEqual(named(glade))
    expect(named(stair)).not.toContain('reeds')
    for (const cues of [glade, stair]) expect(cues.at(-1)!.at).toBeGreaterThan(7)
  })
  it('takes its own steps to its own signs', () => {
    const before = (place: 'glade' | 'stair') => {
      const { script, cues } = cuesFor(6, ['tide'], { place })
      return named(cues.filter(({ at }) => at < script.told))
    }
    expect(before('glade')).toEqual(expect.arrayContaining(['hintEpic', 'climb']))
    expect(before('stair')).toEqual(expect.arrayContaining(['stairEpic', 'stairStep']))
    expect(before('stair').filter((name) => !name.startsWith('stair'))).toEqual([])
    expect(before('stair')).toHaveLength(before('glade').length)
  })
  it('lights the stair for whoever joins, and puts it out behind whoever goes', () => {
    const on = (place: 'glade' | 'stair', caught: boolean) => {
      const guest = makeGuest(4, { place, nature: 'playful' })
      const join = joinScriptFor(4, true)
      const result = { ...makeAnswer(caught, makeGlade(null)), escaped: !caught }
      return { join, cues: answerCues({ result, guest, join: caught ? join : null }) }
    }
    const [lit, gone] = [on('stair', true), on('stair', false)]
    expect(lit.cues.find((cue) => 'sound' in cue && cue.sound === 'stairLit')?.at).toBe(lit.join.reveal)
    expect(gone.cues.find((cue) => 'sound' in cue && cue.sound === 'stairGone')?.at).toBe(dipsAt('playful'))
    for (const caught of [true, false]) expect(named(on('glade', caught).cues).filter((name) => name.startsWith('stair'))).toEqual([])
  })
  it('lets the same guest arrive in another way', () => {
    const heard = (place: 'glade' | 'stair') => named(cuesFor(6, ['tide'], { place }).cues)
    expect(heard('stair')).not.toEqual(heard('glade'))
  })
  it('holds its breath for somebody grown, and only then', () => {
    const hushes = (grown: EncounterView['grown']) => {
      const guest = makeGuest(3, { grown })
      const script = scriptFor({ tier: 3, fresh: true, grown: grown !== null })
      return revealCues(script, guest).flatMap((cue) => ('hush' in cue ? [cue.hush] : []))
    }
    expect(hushes({ level: 24 })).toContain(0)
    expect(hushes(null)).not.toContain(0)
  })
  it('greets somebody grown at the mirror, once, and stops with the show', () => {
    const script = scriptFor({ tier: 3, fresh: true, grown: true })
    const greetings = revealCues(script, makeGuest(3, { grown: { level: 24 } })).filter((cue) => 'sound' in cue && cue.sound === 'grownUp')
    expect(greetings).toEqual([{ at: script.mirror, sound: 'grownUp', long: true }])
    expect(named(cuesFor(3).cues)).not.toContain('grownUp')
  })
})

describe('bait and answers', () => {
  const cuesOf = (tier: Tier, patch: Partial<OfferResult>) => {
    const result = { ...makeAnswer(true, makeGlade(null)), ...patch }
    return answerCues({ result, guest: makeGuest(tier), join: result.caught ? joinScriptFor(tier, true) : null })
  }
  const answerFor = (tier: Tier, patch: Partial<OfferResult>) => named(cuesOf(tier, patch))

  it('sound different when bait is scattered', () => expect(named(callCues('reed'))[0]).not.toBe(named(callCues(null))[0]))

  it('beat once for every thought', () => {
    const plan = planFor({ tier: 7, sure: false, steady: false })
    expect(named(decideCues(plan, 5)).filter((name) => name === 'heart')).toHaveLength(plan.thoughts.length)
  })

  it('tell nothing while it thinks', () => {
    for (const tier of TIERS) expect(named(decideCues(planFor({ tier, chance: 50 }), gradeOf(tier)))).not.toEqual(expect.arrayContaining(['caught']))
  })

  it('end the thinking in silence for somebody rare', () => {
    const levels = decideCues(planFor({ tier: 6 }), 4).flatMap((cue) => ('hush' in cue ? [cue.hush] : []))
    expect(levels.at(-1)).toBe(0)
  })

  it('have a theme for a yes and none for a no', () => {
    expect(answerFor(6, {})).toContain('caught')
    expect(answerFor(6, { duplicate: makeDuplicate({ starGained: true }) })).toContain('starFly')
    expect(answerFor(6, { duplicate: makeDuplicate({ shards: 20 }) })).toContain('shards')
    expect(cuesOf(6, { caught: false }).some((cue) => 'jingle' in cue)).toBe(false)
  })

  it('greet every rarity in its own way, and the greatest with a theme', () => {
    const themes = TIERS.flatMap((tier) => cuesOf(tier, {}).flatMap((cue) => ('jingle' in cue ? [cue.jingle] : [])))
    expect(themes).toEqual(['joinStars', 'joinMoon', 'joinTide'])
    expect(new Set(([2, 3, 4, 5, 6, 7, 8] as Tier[]).map((tier) => answerFor(tier, {}).join())).size).toBe(7)
  })

  it('come in order, and give the music back with the plate', () => {
    for (const tier of TIERS) {
      const cues = cuesOf(tier, {})
      const times = cues.map(({ at }) => at)
      expect(times).toEqual([...times].sort((a, b) => a - b))
      expect(times[0]).toBeGreaterThanOrEqual(0)
      expect(cues.flatMap((cue) => ('hush' in cue ? [cue.hush] : [])).at(-1)).toBe(1)
    }
  })

  it('tell an escape from a refusal', () => {
    expect(answerFor(4, { caught: false, escaped: true })).toEqual(expect.arrayContaining(['slipAway', 'trailFound']))
    expect(answerFor(4, { caught: false })).not.toContain('slipAway')
  })
})
