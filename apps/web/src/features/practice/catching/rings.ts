import type { Charm, NatureId, RingView, Touch } from '@hollowtide/contracts'

// What the approach of the shore takes and gives back
export interface StageProps {
  rings: RingView[]
  sprite: string
  nature: NatureId | null
  onDone: (touches: number[], verdicts: Touch[]) => void
}

export type Bait = Exclude<Charm, 'moon'>
export const BAITS: readonly Bait[] = ['reed', 'shell', 'pearl']
// The rules of the shore for a guest of the second tier, a test compares them
export const RULES = {
  base: 30, bait: { reed: 1, shell: 1.25, pearl: 1.6 }, width: { reed: 1, shell: 1.3, pearl: 1.3 }, forgives: ['pearl'] as readonly Bait[],
  approach: 1.5, worth: { perfect: 1, good: 0.5, missed: 0 }, startled: 0.25, trust: 0.25, cap: 95, glow: { perfect: 95, good: 246 },
}

interface Pace { gap: number; travel: number; decoyAt: number | null }
// Slow, brisk, and brisk with a false ring in it
export const ROUNDS: readonly Pace[] = [{ gap: 1900, travel: 2300, decoyAt: null }, { gap: 1400, travel: 1600, decoyAt: null }, { gap: 1050, travel: 1150, decoyAt: 2 }]
const FIRST = 900
const REAL_RINGS = 3

export function practiceRings(round: number, bait: Bait): RingView[] {
  const { gap, travel, decoyAt } = ROUNDS[round]!
  const { width: { [bait]: width }, glow } = RULES
  return Array.from({ length: REAL_RINGS + (decoyAt === null ? 0 : 1) }, (_, index) => {
    const meets = FIRST + travel + index * gap
    return { opens: meets - travel, meets, perfect: Math.round(glow.perfect * width), good: Math.round(glow.good * width), pace: 'even', decoy: index === decoyAt }
  })
}

const EARLY = 2
// The same verdicts the server would give
export function judge(rings: readonly RingView[], touches: readonly number[]): Touch[] {
  const verdicts = rings.map(({ decoy }): Touch => (decoy ? 'ignored' : 'missed'))
  let at = 0
  for (const touch of [...touches].sort((a, b) => a - b)) {
    while (at < rings.length && touch > rings[at]!.meets + rings[at]!.good) at += 1
    const ring = rings[at]
    if (!ring) break
    const off = Math.abs(touch - ring.meets)
    if (off > ring.good * EARLY) continue
    if (ring.decoy) verdicts[at] = 'startled'
    else if (off <= ring.good) verdicts[at] = off <= ring.perfect ? 'perfect' : 'good'
    at += 1
  }
  return verdicts
}

function qualityOf(verdicts: readonly Touch[], bait: Bait): number {
  const counted = verdicts.flatMap((verdict) => (verdict === 'startled' || verdict === 'ignored' ? [] : [verdict]))
  if (!counted.length) return 1
  const worth = { ...RULES.worth, ...(RULES.forgives.includes(bait) && { missed: RULES.worth.good }) }
  const average = counted.reduce((sum, verdict) => sum + worth[verdict], 0) / counted.length
  return Math.max(0, average - RULES.startled * verdicts.filter((verdict) => verdict === 'startled').length)
}

export interface Part { id: 'base' | 'bait' | 'approach' | 'trust'; factor: number }
export interface Sum { parts: Part[]; chance: number }
export function sumUp(bait: Bait, verdicts: readonly Touch[], refusals: number): Sum {
  const parts: Part[] = [
    { id: 'base', factor: 1 }, { id: 'bait', factor: RULES.bait[bait] },
    { id: 'approach', factor: 1 + RULES.approach * qualityOf(verdicts, bait) }, { id: 'trust', factor: 1 + refusals * RULES.trust },
  ]
  const chance = parts.reduce((total, { factor }) => total * factor, RULES.base)
  return { parts, chance: Math.round(Math.min(RULES.cap, chance) * 10) / 10 }
}
