import { seedOf } from '../../../life/random'
import { hire, type Berth, type Hand, type HandKit, type Posted } from './hand'
import type { Plan } from './plan'

// How fast the wheel follows the feet on it
const GRIP = 1.6
const STILL = 0.4

// Everybody with work at the mill, and the wheel that goes as fast as they do
export class MillCrew {
  hands: readonly Hand[] = []
  // Pixels a second on the rim
  rolling = 0
  // Whoever was here before the picture is at work already
  private begun = false

  constructor(private readonly kit: HandKit) {}

  get turning() { return this.rolling > 0 }

  // Straight to their places
  settle(plan: Plan) {
    for (const hand of this.hands) hand.settle(plan, this.berthOf(hand))
    this.rolling = this.pace()
  }

  invite(posted: readonly Posted[], plan: Plan, calm: boolean) {
    const known = new Map(this.hands.map((hand) => [hand.id, hand]))
    const before = new Map(this.hands.map((hand) => [hand.id, hand.posted]))
    this.hands = posted.map((one) => known.get(one.id) ?? hire(one, this.kit, seedOf(one.id) % 97))
    posted.forEach((one, index) => this.hands[index]!.be(one))
    if (!this.begun || calm) {
      this.begun = true
      return this.settle(plan)
    }
    for (const hand of this.hands) {
      const berth = this.berthOf(hand)
      if (!before.has(hand.id)) hand.arrive(plan, berth)
      else if (hand.posted.ready) hand.comeDown(plan, berth)
    }
  }

  private berthOf(hand: Hand): Berth {
    const same = this.hands.filter(({ program, posted }) => program === hand.program && posted.ready === hand.posted.ready)
    return { stool: this.hands.indexOf(hand), index: same.indexOf(hand), count: same.length }
  }

  // The mean of all who walk on it
  private pace(): number {
    const walkers = this.hands.filter(({ onWheel }) => onWheel)
    return walkers.length ? walkers.reduce((sum, { speed }) => sum + speed, 0) / walkers.length : 0
  }

  // Tells how far the rim has gone
  step(dt: number, plan: Plan, calm: boolean): number {
    const wanted = calm ? 0 : this.pace()
    this.rolling += (wanted - this.rolling) * Math.min(1, dt * GRIP)
    if (calm || (!wanted && this.rolling < STILL)) this.rolling = 0
    const rolled = this.rolling * dt
    for (const hand of this.hands) hand.live(dt, plan, this.berthOf(hand), rolled, calm)
    return rolled
  }
}
