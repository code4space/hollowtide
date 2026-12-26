import type { Tier } from '@hollowtide/contracts'
import { seeded, seedOf } from '../../../life/random'
import { gradeOf, type Grade } from './script'

// Seconds until the bait lies before the guest
export const LAID = 0.56
export const SCATTERED = 0.95

// What it does while everybody holds their breath
export type Doubt = 'looks' | 'away' | 'closer' | 'back' | 'sniffs'
export interface Thought { doubt: Doubt; at: number; lasts: number }
export interface Plan { thoughts: readonly Thought[]; end: number }
export interface Question {
  tier: Tier
  // A bait nobody refuses, and the lead Familiar who asks in passing
  sure?: boolean
  steady?: boolean
  // Somebody of this kind has been here before
  known?: boolean
  // Percent, as far as the player can tell
  chance?: number
  seed?: string
}

interface Pace { count: number; beat: number }
const FRESH: Record<Grade, Pace> = {
  1: { count: 2, beat: 0.42 }, 2: { count: 3, beat: 0.46 }, 3: { count: 4, beat: 0.52 }, 4: { count: 5, beat: 0.58 }, 5: { count: 5, beat: 0.66 }, 6: { count: 6, beat: 0.72 },
}
const KNOWN: Record<Grade, Pace> = {
  1: { count: 1, beat: 0.36 }, 2: { count: 2, beat: 0.38 }, 3: { count: 3, beat: 0.44 }, 4: { count: 4, beat: 0.52 }, 5: { count: 4, beat: 0.6 }, 6: { count: 5, beat: 0.66 },
}
const SURE: Plan = { thoughts: [], end: 0.3 }
const QUICK: Plan = { thoughts: [{ doubt: 'looks', at: 0, lasts: 0.45 }], end: 0.45 }
// When anything could happen it takes one thought more
const OPEN = [35, 75] as const
// The last look before the answer
const HOLDS = 1.6
export const HOLDS_FROM: Grade = 3

const BAG: readonly Doubt[] = ['away', 'closer', 'back', 'sniffs']
function shuffled(seed: string): Doubt[] {
  const random = seeded(seedOf(seed))
  return BAG.map((doubt) => ({ doubt, key: random() })).sort((a, b) => a.key - b.key).map(({ doubt }) => doubt)
}

// Follows who it is and how close it was. Nobody has asked the answer yet
export function planFor({ tier, sure = false, steady = false, known = false, chance = 0, seed = '' }: Question): Plan {
  if (sure) return SURE
  if (steady) return QUICK
  const grade = gradeOf(tier)
  const { count, beat } = (known ? KNOWN : FRESH)[grade]
  const isOpen = grade > 1 && chance >= OPEN[0] && chance <= OPEN[1]
  const middle = [...shuffled(seed), ...shuffled(`${seed} again`)].slice(0, count - 1 + Number(isOpen))
  const thoughts = [...middle, 'looks' as const].map((doubt, i): Thought => ({ doubt, at: i * beat, lasts: beat }))
  const last = thoughts.at(-1)!
  if (grade >= HOLDS_FROM) last.lasts = beat * HOLDS
  return { thoughts, end: last.at + last.lasts }
}

// Counts from 1, 0 when there is nothing to think about
export const beatAt = ({ thoughts }: Plan, t: number) => thoughts.filter(({ at }) => at <= t).length
export const thoughtAt = (plan: Plan, t: number): Thought | null => plan.thoughts[beatAt(plan, t) - 1] ?? null

const STEPS: Partial<Record<Doubt, number>> = { closer: 1, back: -1 }
// Steps towards the player so far
export const stepsAt = (plan: Plan, t: number) => plan.thoughts.reduce((sum, { doubt, at }) => (at <= t ? sum + (STEPS[doubt] ?? 0) : sum), 0)
