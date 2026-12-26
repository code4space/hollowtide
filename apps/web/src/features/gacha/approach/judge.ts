import type { Charm, Press, RingView, Touch } from '@hollowtide/contracts'

// The same rules as the server, so the player hears at once what it will say
type Timed = Pick<RingView, 'meets' | 'perfect' | 'good' | 'decoy' | 'hold'>

// How far ahead of the glow a touch is still meant for a ring
const EARLY = 2
const LET_GO_EARLY = 1.5
// Perfects in a row that make up for one miss
export const TUNE = 3
const WORTH = { perfect: 1, good: 0.5, missed: 0 }
const STARTLED = 0.25
const forgives = (charm: Charm) => charm === 'pearl'

export const closesAt = ({ meets, good }: Pick<Timed, 'meets' | 'good'>) => meets + good
// Where a long ring asks to be let go
export const endOf = ({ meets, hold }: Pick<Timed, 'meets' | 'hold'>) => meets + (hold ?? 0)
const untouched = ({ decoy }: Timed): Touch => (decoy ? 'ignored' : 'missed')

// Late for one ring is not early for the next
export const isLateFor = (passed: Pick<Timed, 'meets'>, next: Pick<Timed, 'meets'>, touch: number) => touch - passed.meets < Math.abs(touch - next.meets)

// Null when the touch was not meant for this ring
export function beginningOn({ meets, perfect, good, decoy }: Timed, began: number): Touch | null {
  const off = Math.abs(began - meets)
  if (off > good * EARLY) return null
  if (decoy) return 'startled'
  return off <= perfect ? 'perfect' : off <= good ? 'good' : 'missed'
}
// A bad end costs a long ring no more than the Perfect
export function endingOn(ring: Timed, beginning: Touch, ended: number): Touch {
  if (ring.hold === null || beginning !== 'perfect') return beginning
  const late = ended - endOf(ring)
  return late >= -ring.perfect * LET_GO_EARLY && late <= ring.good ? 'perfect' : 'good'
}

const spanOf = (press: Press): readonly [number, number] => (typeof press === 'number' ? [press, press] : press)

export function judgeTouches(rings: readonly Timed[], touches: readonly Press[]): Touch[] {
  const verdicts = rings.map(untouched)
  let at = 0
  // Went by with no touch so far
  let passed: Timed | null = null
  // One hand cannot begin again before it has let go
  let busy = -1
  for (const [began, ended] of touches.map(spanOf).sort(([a], [b]) => a - b)) {
    if (began < busy) continue
    busy = ended
    while (at < rings.length && began > closesAt(rings[at]!)) {
      passed = rings[at]!
      at += 1
    }
    const ring = rings[at]
    if (!ring) break
    const late = passed !== null && isLateFor(passed, ring, began)
    passed = null
    const beginning = late ? null : beginningOn(ring, began)
    if (!beginning) continue
    verdicts[at] = endingOn(ring, beginning, ended)
    at += 1
  }
  return verdicts
}

// In tune: the first miss, once a run of Perfects makes up for it
export function mendedOf(touches: readonly Touch[], charm: Charm): number | null {
  if (forgives(charm)) return null
  let [run, longest] = [0, 0]
  for (const touch of touches) {
    if (touch !== 'ignored') run = touch === 'perfect' ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  const missed = touches.indexOf('missed')
  return longest >= TUNE && missed >= 0 ? missed : null
}

// From 0 to 1
export function qualityOf(touches: readonly Touch[], charm: Charm): number {
  const mended = mendedOf(touches, charm)
  const counted = touches.map((touch, i): Touch => (i === mended ? 'good' : touch)).filter((touch): touch is keyof typeof WORTH => touch in WORTH)
  if (!counted.length) return 1
  const least = forgives(charm) ? WORTH.good : 0
  const average = counted.reduce((sum, touch) => sum + Math.max(least, WORTH[touch]), 0) / counted.length
  return Math.max(least, average - STARTLED * touches.filter((touch) => touch === 'startled').length)
}
