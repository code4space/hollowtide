import type { Charm, RingView, Touch } from '@hollowtide/contracts'

// The same rules as the server, so the player hears at once what it will say
type Timed = Pick<RingView, 'meets' | 'perfect' | 'good' | 'decoy'>

// How far ahead of the glow a touch is still meant for a ring
const EARLY = 2
const WORTH = { perfect: 1, good: 0.5, missed: 0 }
const STARTLED = 0.25
const forgives = (charm: Charm) => charm === 'pearl'

export const closesAt = ({ meets, good }: Pick<Timed, 'meets' | 'good'>) => meets + good
const untouched = ({ decoy }: Timed): Touch => (decoy ? 'ignored' : 'missed')

// Late for one ring is not early for the next
export const isLateFor = (passed: Pick<Timed, 'meets'>, next: Pick<Timed, 'meets'>, touch: number) => touch - passed.meets < Math.abs(touch - next.meets)

// Null when the touch was not meant for this ring
export function verdictOn({ meets, perfect, good, decoy }: Timed, touch: number): Touch | null {
  const off = Math.abs(touch - meets)
  if (off > good * EARLY) return null
  if (decoy) return 'startled'
  return off <= perfect ? 'perfect' : off <= good ? 'good' : 'missed'
}

export function judgeTouches(rings: readonly Timed[], touches: readonly number[]): Touch[] {
  const verdicts = rings.map(untouched)
  let at = 0
  // Went by with no touch so far
  let passed: Timed | null = null
  for (const touch of [...touches].sort((a, b) => a - b)) {
    while (at < rings.length && touch > closesAt(rings[at]!)) {
      passed = rings[at]!
      at += 1
    }
    const ring = rings[at]
    if (!ring) break
    const late = passed !== null && isLateFor(passed, ring, touch)
    passed = null
    const verdict = late ? null : verdictOn(ring, touch)
    if (!verdict) continue
    verdicts[at] = verdict
    at += 1
  }
  return verdicts
}

// From 0 to 1
export function qualityOf(touches: readonly Touch[], charm: Charm): number {
  const counted = touches.filter((touch): touch is keyof typeof WORTH => touch in WORTH)
  if (!counted.length) return 1
  const least = forgives(charm) ? WORTH.good : 0
  const average = counted.reduce((sum, touch) => sum + Math.max(least, WORTH[touch]), 0) / counted.length
  return Math.max(least, average - STARTLED * touches.filter((touch) => touch === 'startled').length)
}
