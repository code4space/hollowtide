import type { RingView, Touch } from '@hollowtide/contracts'
import { closesAt, isLateFor, judgeTouches, verdictOn } from './judge'

export const BEATS = 3
export const BEAT = 420
// Three beats to breathe in before the clock starts
export const BREATH = BEATS * BEAT
// A touch can reach the page a little after its frame
const GRACE = 80

export interface Step {
  ring: number
  verdict: Touch
  // Milliseconds from the glow, below 0 is too early. Null when nobody touched
  off: number | null
}

// One approach in time. Moments come from performance.now()
export class Round {
  // Only those that change what the server will find
  private touches: number[] = []
  private steps: Step[] = []
  private zero = 0
  // Until here everything has been told
  private settled = -1
  // Went by with no touch so far
  private passed: RingView | null = null

  constructor(readonly rings: readonly RingView[], private readonly onStep: (step: Step) => void) {}

  begin(now: number) {
    this.zero = now + BREATH
    this.touches = []
    this.steps = []
    this.settled = -1
    this.passed = null
  }

  // Milliseconds since the start, below 0 while everybody breathes in
  timeAt = (now: number) => now - this.zero

  get told(): readonly Step[] { return this.steps }
  get over() { return this.steps.length >= this.rings.length }
  get result() { return { touches: [...this.touches], verdicts: judgeTouches(this.rings, this.touches) } }

  private get next() { return this.rings[this.steps.length] }
  private tell(verdict: Touch, off: number | null) {
    const step = { ring: this.steps.length, verdict, off }
    this.steps = [...this.steps, step]
    this.onStep(step)
  }

  // Rings that went by without a touch, or with one that came too late
  private pass(t: number, touch?: number) {
    for (let ring = this.next; ring && t > closesAt(ring); ring = this.next) {
      const after = this.rings[this.steps.length + 1]
      const late = touch !== undefined && !ring.decoy && (!after || isLateFor(ring, after, touch))
      this.settled = closesAt(ring)
      this.passed = ring
      this.tell(ring.decoy ? 'ignored' : 'missed', late ? touch - ring.meets : null)
    }
  }
  tick(now: number) {
    this.pass(this.timeAt(now) - GRACE)
  }

  // False when no ring was near
  touch(now: number): boolean {
    // Whole numbers, so both sides judge the same moment
    const t = Math.round(this.timeAt(now))
    if (t < 0 || t <= this.settled) return false
    this.pass(t, t)
    const ring = this.next
    if (!ring) return false
    const late = this.passed !== null && isLateFor(this.passed, ring, t)
    this.passed = null
    const verdict = late ? null : verdictOn(ring, t)
    // A late one is used up as well, and the server has to know
    if (late || verdict) this.touches.push(t)
    if (!verdict) return false
    this.tell(verdict, t - ring.meets)
    return true
  }
}
