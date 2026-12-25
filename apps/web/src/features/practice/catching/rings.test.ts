import { beforeAll, describe, expect, it } from 'vitest'
import type { Charm, RingView, Touch } from '@hollowtide/contracts'
import { fromApi } from '../../../test/realFights'
import { judgeTouches } from '../../gacha/approach/judge'
import { BAITS, practiceRings, ROUNDS, RULES, sumUp } from './rings'

interface Judging { judgeTouches: (approach: { rings: RingView[] }, touches: number[]) => Touch[]; qualityOf: (touches: Touch[], charm: Charm) => number }
interface Odds { offerChance: (meet: object, charm: Charm, quality: number) => number }
interface Capture { BASE_CHANCE: Record<number, number>; BAIT: Record<Charm, { factor: number; width: number }>; APPROACH_BONUS: number; TRUST_PER_REFUSAL: number; CHANCE_CAP: number; NEWCOMER: { least: number; best: number }; glowFor: (tier: number) => object }
const TIER = 2
// Nobody befriended yet, so no reputation
const GUEST = { tier: TIER, kinds: 0, company: false }

let api: Judging & Odds & Capture
beforeAll(async () => {
  api = { ...await fromApi<Judging>('modules/gacha/approach.ts'), ...await fromApi<Odds>('modules/gacha/odds.ts'), ...await fromApi<Capture>('content/capture.ts') }
}, 30_000)

const some = (count: number, most: number) => Array.from({ length: count }, () => Math.random() * most)

describe('the rehearsed approach', () => {
  it('uses the rules of the shore', () => {
    expect(RULES.base).toBe(api.BASE_CHANCE[TIER])
    expect(RULES.approach).toBe(api.APPROACH_BONUS)
    expect(RULES.trust).toBe(api.TRUST_PER_REFUSAL)
    expect(RULES.cap).toBe(api.CHANCE_CAP)
    expect(RULES.glow).toEqual(api.glowFor(TIER))
    for (const bait of BAITS) expect([RULES.bait[bait], RULES.width[bait]]).toEqual([api.BAIT[bait].factor, api.BAIT[bait].width])
  })

  it('gives the verdicts the server would give', () => {
    for (let round = 0; round < ROUNDS.length; round += 1) {
      const rings = practiceRings(round, 'shell')
      for (let i = 0; i < 300; i += 1) {
        const touches = some(5, rings.at(-1)!.meets + 600)
        expect(judgeTouches(rings, touches)).toEqual(api.judgeTouches({ rings }, touches))
      }
    }
  })

  it('adds up a chance the way the server does', () => {
    const TOUCHES: Touch[][] = [['perfect', 'perfect', 'perfect'], ['good', 'missed', 'perfect'], ['missed', 'missed', 'missed'], ['good', 'good', 'startled', 'good']]
    for (const bait of BAITS) {
      for (const verdicts of TOUCHES) {
        for (const refusals of [0, 1, 2]) {
          const quality = api.qualityOf(verdicts, bait)
          const real = api.offerChance({ ...GUEST, trust: refusals }, bait, quality)
          // The shore is kinder to newcomers, a lesson says the plain number
          const luck = api.NEWCOMER.least + (api.NEWCOMER.best - api.NEWCOMER.least) * quality
          expect(real, `${bait} ${verdicts} ${refusals}`).toBe(Math.max(luck, sumUp(bait, verdicts, refusals).chance))
        }
      }
    }
  })

  it('gets faster, with a false ring at the end', () => {
    const [slow, brisk, last] = ROUNDS.map((_, round) => practiceRings(round, 'reed'))
    expect(slow![1]!.meets - slow![0]!.meets).toBeGreaterThan(brisk![1]!.meets - brisk![0]!.meets)
    expect([slow, brisk, last].map((rings) => rings!.filter(({ decoy }) => decoy).length)).toEqual([0, 0, 1])
    // Every glow has closed before the next ring lands
    for (const rings of [slow!, brisk!, last!]) for (const [i, ring] of rings.slice(1).entries()) expect(ring.meets - ring.good).toBeGreaterThan(rings[i]!.meets + rings[i]!.good)
  })
})
