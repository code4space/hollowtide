import type { Press, RingView, Touch } from '@hollowtide/contracts'
import { beginningOn, closesAt, endingOn, endOf, isLateFor, judgeTouches } from './judge'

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
  // The same for the end of a long ring
  end?: number
}
// A long ring in the hand of the player
export interface Held {
  ring: number
  began: number
  beginning: Touch
  // Whoever can only click lets go in time
  helped: boolean
}

// One approach in time. Moments come from performance.now()
export class Round {
  // Only those that change what the server will find
  private touches: Press[] = []
  private steps: Step[] = []
  private zero = 0
  // Until here everything has been told
  private settled = -1
  // Went by with no touch so far
  private passed: RingView | null = null
  private hand: Held | null = null

  constructor(readonly rings: readonly RingView[], private readonly onStep: (step: Step) => void, private readonly onHeld: (held: Held) => void = () => undefined) {}

  begin(now: number) {
    this.zero = now + BREATH
    this.touches = []
    this.steps = []
    this.settled = -1
    this.passed = null
    this.hand = null
  }

  // Milliseconds since the start, below 0 while everybody breathes in
  timeAt = (now: number) => now - this.zero

  get told(): readonly Step[] { return this.steps }
  get held() { return this.hand }
  get over() { return this.steps.length >= this.rings.length }
  get result() { return { touches: [...this.touches], verdicts: judgeTouches(this.rings, this.touches) } }

  private get next() { return this.rings[this.steps.length] }
  private tell(step: Omit<Step, 'ring'>) {
    const told = { ring: this.steps.length, ...step }
    this.steps = [...this.steps, told]
    this.onStep(told)
  }

  // Rings that went by without a touch, or with one that came too late
  private pass(t: number, touch?: number) {
    for (let ring = this.next; ring && !this.hand && t > closesAt(ring); ring = this.next) {
      const after = this.rings[this.steps.length + 1]
      const late = touch !== undefined && !ring.decoy && (!after || isLateFor(ring, after, touch))
      this.settled = closesAt(ring)
      this.passed = ring
      this.tell({ verdict: ring.decoy ? 'ignored' : 'missed', off: late ? touch - ring.meets : null })
    }
  }
  tick(now: number) {
    const t = this.timeAt(now)
    const { hand } = this
    if (hand) {
      const ring = this.rings[hand.ring]!
      if (hand.helped && t >= endOf(ring)) this.end(endOf(ring))
      // Held for longer than anybody waits
      else if (t - GRACE > endOf(ring) + ring.good) this.end(endOf(ring) + ring.good + 1)
    }
    this.pass(t - GRACE)
  }

  // False when no ring was near
  touch(now: number, helped = false): boolean {
    // Whole numbers, so both sides judge the same moment
    const t = Math.round(this.timeAt(now))
    if (t < 0 || t <= this.settled || this.hand) return false
    this.pass(t, t)
    const ring = this.next
    if (!ring) return false
    const late = this.passed !== null && isLateFor(this.passed, ring, t)
    this.passed = null
    const beginning = late ? null : beginningOn(ring, t)
    if (ring.hold !== null && (beginning === 'perfect' || beginning === 'good')) {
      this.hand = { ring: this.steps.length, began: t, beginning, helped }
      this.onHeld(this.hand)
      return true
    }
    // A late one is used up as well, and the server has to know
    if (late || beginning) this.touches.push(t)
    if (!beginning) return false
    this.tell({ verdict: beginning, off: t - ring.meets })
    return true
  }

  release(now: number) {
    if (this.hand && !this.hand.helped) this.end(Math.round(this.timeAt(now)))
  }
  private end(at: number) {
    const { ring: index, began, beginning } = this.hand!
    const ring = this.rings[index]!
    const ended = Math.max(began, at)
    this.hand = null
    this.settled = ended
    this.touches.push([began, ended])
    this.tell({ verdict: endingOn(ring, beginning, ended), off: began - ring.meets, end: ended - endOf(ring) })
  }
}
