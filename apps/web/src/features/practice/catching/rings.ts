import type { Charm, RingView, Touch } from '@hollowtide/contracts'
import { qualityOf } from '../../gacha/approach/judge'

export type Bait = Exclude<Charm, 'moon'>
export const BAITS: readonly Bait[] = ['reed', 'shell', 'pearl']
// The rules of the shore for a guest of the second tier, a test compares them
export const RULES = {
  base: 30, bait: { reed: 1, shell: 1.25, pearl: 1.6 }, width: { reed: 1, shell: 1.3, pearl: 1.3 },
  approach: 1.5, trust: 0.25, cap: 95, glow: { perfect: 95, good: 246 },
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
    return { opens: meets - travel, meets, perfect: Math.round(glow.perfect * width), good: Math.round(glow.good * width), pace: 'even', decoy: index === decoyAt, hold: null }
  })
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
