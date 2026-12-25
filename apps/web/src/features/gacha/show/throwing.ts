import type { Tier } from '@hollowtide/contracts'
import { gradeOf, type Grade } from './script'

export interface Throw { flight: number; beats: number; beat: number; end: number }

// The beats follow the tier and the published chance, never the answer
export function throwFor({ tier, chance, refusals }: { tier: Tier; chance: number; refusals: number }): Throw {
  const grade = gradeOf(tier)
  const flight = refusals ? 0.42 : 0.56
  // Nobody holds their breath for a certain yes
  const beats = chance >= 100 ? 0 : grade < 3 ? 1 : 3
  const calm = grade < 3 ? 0.34 : grade < 5 ? 0.42 : 0.64
  const beat = calm * Math.max(0.6, 1 - refusals * 0.14)
  return { flight, beats, beat, end: flight + beats * beat }
}

// 0 while the charm flies
export const beatAt = ({ flight, beats, beat }: Throw, t: number) => (t < flight ? 0 : Math.min(beats, Math.floor((t - flight) / beat) + 1))

// Seconds until the charm hangs around its neck
export const GIVES = 0.5
// How long a new friend is glad before it walks off to the harbour
const CHEERS: Record<Grade, number> = { 1: 1.2, 2: 1.4, 3: 1.8, 4: 2.2, 5: 2.8, 6: 3.2 }
export const cheerFor = (tier: Tier) => CHEERS[gradeOf(tier)]
// Until the last friend is out of sight and the last star has arrived
export const ANSWER = 4.6
