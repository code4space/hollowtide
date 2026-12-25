import type { Tier } from '@hollowtide/contracts'
import { gradeOf, type Grade } from './script'

// Seconds until the bait lies before the guest
export const LAID = 0.56
export const SCATTERED = 0.95

export interface Plan { beats: number; beat: number; end: number }
export interface Question { tier: Tier; sure: boolean; steady: boolean }

const SURE: Plan = { beats: 0, beat: 0, end: 0.3 }
const QUICK: Plan = { beats: 1, beat: 0.45, end: 0.45 }
const THINKS: Record<Grade, Pick<Plan, 'beats' | 'beat'>> = {
  1: { beats: 2, beat: 0.45 }, 2: { beats: 2, beat: 0.5 }, 3: { beats: 3, beat: 0.44 }, 4: { beats: 3, beat: 0.58 }, 5: { beats: 4, beat: 0.6 }, 6: { beats: 4, beat: 0.78 },
}
// Follows the tier and never the answer
export function planFor({ tier, sure, steady }: Question): Plan {
  if (sure) return SURE
  if (steady) return QUICK
  const { beats, beat } = THINKS[gradeOf(tier)]
  return { beats, beat, end: beats * beat }
}
// Counts from 1
export const beatAt = ({ beats, beat }: Plan, t: number) => (beats ? Math.min(beats, Math.floor(t / beat) + 1) : 0)

// Seconds until the charm hangs around its neck
export const GIVES = 0.5
// How long a new friend is glad before it walks off to the harbour
const CHEERS: Record<Grade, number> = { 1: 1.2, 2: 1.6, 3: 2, 4: 3.2, 5: 4, 6: 5 }
export const cheerFor = (tier: Tier) => CHEERS[gradeOf(tier)]
// Until the last friend is out of sight and the last star has arrived
export const ANSWER = 6.4
