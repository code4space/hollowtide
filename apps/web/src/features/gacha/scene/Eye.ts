import type { Touch } from '@hollowtide/contracts'
import { clamp, during, glide, type Spot } from '../../../stage/canvas'
import { seenThrough, type Shot } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import type { Playing } from '../approach/Playing'
import { CLOSER, type Seen } from '../approach/ringStage'
import { meadowOf, shotOf } from '../join/booth'
import { beatAt, HOLDS_FROM, thoughtAt } from '../show/deciding'
import type { Act } from '../show/Director'
import { gradeOf } from '../show/script'
import { trustIn, type Company } from './Company'
import { FEET, SEAT, sizeOf } from './layout'

// What the helpers of a hollow look at
export interface Moment {
  readonly view: View
  // The ground before the door, in dots of the scene
  readonly spot: Spot
  readonly act: Act
  readonly t: number
  readonly company: Company
  // The game that is being played here, and the one that was
  readonly rings: Playing | null
}

// The view never gets closer than this to the guest
const CLOSEST = 2
// Pixels of the page that belong to the words, on a low screen and on others
const WORDS = { low: 110, high: 204 }
// How fast the view follows, per second
const FOLLOWS = 7
// Nobody hurries after somebody who leaves
const LETS_GO = 2.2
// While it decides, the view leans in with every thought
const [LEANS, LEANS_MOST, BEATS] = [0.07, 1.35, 0.03]
const ARRIVED = 0.012
const FAR_RING = 118

// The eye of the player. It comes closer to a guest, and never jumps
export class Eye {
  private zoom = 1
  private aimed = false

  constructor(private readonly now: Moment) {}

  get rests() { return this.aimed }

  step(dt: number) {
    const { closeness } = this
    const way = closeness - this.zoom
    this.aimed = Math.abs(way) < ARRIVED
    this.zoom = this.aimed ? closeness : this.zoom + way * (1 - Math.exp(-dt * (this.now.act.kind === 'answer' ? LETS_GO : FOLLOWS)))
  }
  settle() {
    this.zoom = this.closeness
    this.aimed = true
  }

  // The middle of the guest, in dots of the scene
  get aim(): Spot {
    const { spot: [cx, floor], company: { middle: { x, y } } } = this.now
    return [cx + Math.round(x), floor + FEET + y]
  }
  // Where the page sees the light around the guest, once the view has settled
  seen(act: Act, verdicts: readonly Touch[]): Seen {
    const { aim, now: { view, company: { middle: { glow } } } } = this
    const spot = seenThrough({ zoom: this.closenessAt(trustIn(act, verdicts)), at: aim }, view, aim)
    return { x: spot.x, y: spot.y, glow: glow * spot.dot }
  }

  // As close as the whole light still fits between the words
  private get closest() {
    const { view, company: { middle: { glow } } } = this.now
    const room = 2 * glow + 14
    return clamp(Math.min(view.width / room, (view.height - WORDS[sizeOf(view) === 'low' ? 'low' : 'high'] / view.scale) / room), 1, CLOSEST)
  }
  private closenessAt(trust: number) {
    const first = Math.min(CLOSER, this.closest)
    return first + (this.closest - first) * trust
  }
  private get closeness() {
    const { act, t, rings, company: { trust } } = this.now
    const { kind } = act
    if (kind === 'answer' && act.join) return act.join.idea === 'hop' ? this.meadow.zoom : this.zoom
    if (kind !== 'bait' && kind !== 'approach' && kind !== 'decide') return 1
    if (kind === 'decide') return this.closenessAt(trust) * Math.min(LEANS_MOST, 1 + beatAt(act.plan, t) * LEANS)
    // Steps back while the guest shows its other side
    if (rings?.pause != null && rings.pause < 0.7) return Math.max(1, this.closenessAt(0) * 0.85)
    return this.closenessAt(trust)
  }
  // On one axis at least a ring is in sight from the beginning
  get farRing() {
    const { closest, now: { view, company: { middle: { glow } } } } = this
    return Math.round(clamp(Math.max(view.width, view.height * 0.85) / closest / 2 - 4, glow + 34, FAR_RING))
  }

  private get meadow() {
    const { view, spot: [x, y] } = this.now
    return meadowOf(view, [x, y + FEET + SEAT[1]])
  }
  // How it looks at a guest who stands there
  get shot(): Shot | null {
    const { zoom, aimed, aim, now: { rings, act, t, view } } = this
    if (zoom <= 1.001) return null
    if (act.kind === 'answer' && act.join?.idea === 'hop') {
      const { plate } = act.join
      const beside = glide(during(t, plate - 0.2, plate + 0.25))
      return { ...shotOf({ ...this.meadow, zoom, retreat: zoom, width: view.width / zoom, height: view.height / zoom }, beside), loose: !aimed || beside < 1 }
    }
    const thought = act.kind === 'decide' && gradeOf(act.guest.species.tier) >= HOLDS_FROM ? thoughtAt(act.plan, t) : null
    if (thought) return { zoom: zoom * (1 + BEATS * Math.exp((thought.at - t) * 9)), at: aim, loose: true, steady: true }
    const [punch, jolt] = rings && act.kind === 'approach' ? [rings.feel.punch, rings.feel.jolt] : [0, 0]
    return { zoom: zoom * (1 + punch), at: [aim[0] + jolt, aim[1]], loose: !aimed || punch !== 0, steady: true }
  }
}
