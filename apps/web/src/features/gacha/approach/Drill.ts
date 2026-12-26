import type { RingView } from '@hollowtide/contracts'
import { endOf } from './judge'

export type DrillKind = 'touch' | 'hold'
// What there is to say at each point
export type Say = 'watch' | 'now' | 'early' | 'holding' | 'short' | 'letGo' | 'well'

const TRAVEL = 2600
const HOLD = 1100
const WINDOW = { perfect: 110, good: 280 }
// Long enough to read one line
const PRAISED = 1300
const REMINDS = 900

// One slow ring that waits for the player and counts for nothing
export class Drill {
  readonly ring: RingView
  say: Say = 'watch'
  t = 0
  held = false
  private since = 0

  constructor(readonly kind: DrillKind) {
    this.ring = { opens: 0, meets: TRAVEL, ...WINDOW, pace: 'even', decoy: false, hold: kind === 'hold' ? HOLD : null }
  }

  get over() { return this.say === 'well' && this.since >= PRAISED }

  private tell(say: Say) {
    if (say !== this.say) this.since = 0
    this.say = say
  }

  step(ms: number) {
    this.since += ms
    if (this.say === 'well') return
    const { ring } = this
    if ((this.say === 'early' || this.say === 'short') && this.since > REMINDS) this.tell(this.t >= ring.meets ? 'now' : 'watch')
    // It waits on the light until somebody presses, or lets go
    const until = this.held ? endOf(ring) : ring.meets
    this.t = Math.min(until, this.t + ms)
    if (this.t < until) return
    if (this.held) this.tell('letGo')
    else if (this.say === 'watch') this.tell('now')
  }

  // True when the ring is met
  press(helped = false): boolean {
    const { ring } = this
    if (this.held || this.say === 'well') return false
    if (this.t < ring.meets - ring.good) {
      this.tell('early')
      return false
    }
    if (ring.hold === null || helped) {
      this.tell('well')
      return true
    }
    this.held = true
    this.t = Math.max(this.t, ring.meets)
    this.tell('holding')
    return true
  }

  // True when a long one is let go where it ends
  release(): boolean {
    if (!this.held) return false
    this.held = false
    if (this.t >= endOf(this.ring) - this.ring.good) {
      this.tell('well')
      return true
    }
    this.t = this.ring.meets
    this.tell('short')
    return false
  }
}
