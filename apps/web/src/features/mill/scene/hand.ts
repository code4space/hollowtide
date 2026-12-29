import type { Element, ProgramId } from '@hollowtide/contracts'
import type { ActName } from '../../../life/acts'
import { speak } from '../../../life/calls'
import { speedOf } from '../../../life/gait'
import type { Land as Walkable } from '../../../life/ground'
import { Living } from '../../../life/living'
import { Walker } from '../../../life/walker'
import type { Being } from '../../cove/scene/familiar'
import type { KinSheets } from '../../hub/scene/kinSheets'
import type { Particles } from '../../hub/scene/particles'
import { treadOf, type Plan } from './plan'

export interface Posted { id: string; being: Being; program: ProgramId; ready: boolean; element: Element }
export interface HandKit { sheets: KinSheets; bits: Particles; panOf: (x: number) => number; sing: (x: number, y: number, element: Element) => void }

// Nothing stands in the way on the quay
export const OPEN: Walkable = { solids: [], isFree: () => true, near: (x, y) => [x, y], route: (_from, to) => [to] }

type Stage = 'waits' | 'comes' | 'works' | 'leaves'
export interface Post { x: number; y: number; z: number }
// Its stool, and its place among those with the same work
export interface Berth { stool: number; index: number; count: number }

const stoolOf = ({ stools }: Plan, stool: number) => stools[stool % stools.length]!
const WARES = ['plum', 'kelp', 'post'] as const
const SLIDE = 26
const VERSE = 1.7
const PUT_DOWN: readonly ActName[] = ['inspect', 'pleased']
const PICK_UP: readonly ActName[] = ['nibble', 'glance']

// A Familiar with work to do, or one that has done it
export class Hand extends Walker {
  stage: Stage = 'waits'
  // Goods on the way out, an empty basket back
  loaded = true
  private trips: number
  private verse: number
  private way: 1 | -1 = 1

  constructor(living: Living, public posted: Posted, private readonly kit: HandKit, private readonly seed: number) {
    super(living, posted.being.sprite, 0, 0)
    this.trips = seed
    this.verse = (seed % 5) * 0.4
  }

  get id() { return this.posted.id }
  get program() { return this.posted.program }
  get height() { return this.living.height }
  // A landing leaves a hair of height
  private get isUp() { return this.z > 1 }
  get onWheel() { return this.stage === 'works' && this.program === 'wheel' }
  get ware() { return this.loaded ? WARES[this.trips % WARES.length]! : 'empty' }
  get carries() { return this.stage === 'works' && this.program === 'errands' }
  // As fast as its own legs like it
  get speed() { return speedOf(this.living.gait) * this.living.temper.tempo }

  be(posted: Posted) {
    this.posted = posted
    this.living.be(posted.being.who)
  }

  // Straight there, without a way
  settle(plan: Plan, berth: Berth) {
    if (this.posted.ready) return this.sit(plan, berth)
    const { index } = berth
    this.stage = 'works'
    if (this.program === 'errands') {
      const { left, right, rows } = plan.lane
      const share = ((this.seed % 7) + 1) / 9
      this.way = this.seed % 2 ? 1 : -1
      this.loaded = this.way > 0
      Object.assign(this, { x: left + (right - left) * share, y: rows[index % rows.length]!, z: 0 })
      this.living.face(this.way)
      return
    }
    Object.assign(this, this.postOf(plan, berth))
    this.living.face(this.program === 'wheel' ? 1 : index % 2 ? 1 : -1)
  }

  private sit(plan: Plan, { stool }: Berth) {
    const [x, y] = stoolOf(plan, stool)
    this.stop()
    this.stage = 'waits'
    Object.assign(this, { x, y, z: 0 })
  }

  postOf(plan: Plan, { index, count }: Berth): Post {
    if (this.program === 'songs') {
      const [x, y] = plan.perches[index % plan.perches.length]!
      return { x, y: y + 0.2, z: y + 0.2 - plan.beam.top - 3 }
    }
    const { x, y, row } = treadOf(plan, index, count)
    const ground = plan.land.planks - 7 + row * 0.1
    return { x, y: ground, z: ground - y - 2 }
  }

  // New here, so it starts from its stool
  arrive(plan: Plan, berth: Berth) {
    this.sit(plan, berth)
    if (!this.posted.ready) this.setOut(plan, berth)
  }

  // From the stool to the work
  private setOut(plan: Plan, berth: Berth) {
    this.stage = 'comes'
    if (this.program === 'errands') return void this.goTo(OPEN, [plan.lane.left + 60, plan.lane.rows[berth.index % plan.lane.rows.length]!])
    this.goTo(OPEN, this.footOf(plan, this.postOf(plan, berth).x))
  }

  // Where it jumps up, and lands again
  private footOf({ land, house }: Plan, x: number) {
    return this.program === 'wheel' ? ([land.race.front[0] - 6, land.planks + 4] as const) : ([x, house[1] + 26] as const)
  }

  comeDown(plan: Plan, { stool }: Berth) {
    if (this.stage === 'waits' || this.stage === 'leaves') return
    this.stage = 'leaves'
    this.living.hold(null)
    if (this.isUp) this.leapTo(...this.footOf(plan, this.x), 0)
    else this.goTo(OPEN, stoolOf(plan, stool))
  }

  live(dt: number, plan: Plan, berth: Berth, rolled: number, calm: boolean) {
    this.living.calm = calm
    if (this.stage === 'comes') this.approach(plan, berth)
    else if (this.stage === 'leaves') this.depart(plan, berth)
    else if (this.stage === 'works') this.work(dt, plan, berth, rolled, calm)
    this.step(calm && this.carries ? 0 : dt)
    if (calm && this.carries) this.living.step(dt)
  }

  private approach(plan: Plan, berth: Berth) {
    if (this.going) return
    if (this.program === 'errands') return this.start()
    if (this.isUp) return this.start()
    const post = this.postOf(plan, berth)
    this.leapTo(post.x, post.y, post.z)
  }

  private start() {
    this.stage = 'works'
    this.way = 1
    this.loaded = true
    if (this.program !== 'errands') this.living.face(this.program === 'wheel' ? 1 : -1)
  }

  private depart(plan: Plan, { stool }: Berth) {
    if (this.going) return
    const [x, y] = stoolOf(plan, stool)
    if (Math.abs(this.x - x) < 3 && Math.abs(this.y - y) < 3) {
      this.stage = 'waits'
      this.living.face(-1)
      this.living.perform('hello')
      return
    }
    this.goTo(OPEN, [x, y])
  }

  private work(dt: number, plan: Plan, berth: Berth, rolled: number, calm: boolean) {
    if (this.program === 'errands') return calm ? undefined : this.carry(plan, berth)
    const post = this.postOf(plan, berth)
    const slide = Math.max(-SLIDE * dt, Math.min(SLIDE * dt, post.x - this.x))
    Object.assign(this, { x: Math.abs(post.x - this.x) < 0.5 ? post.x : this.x + slide, y: post.y, z: post.z })
    if (this.program === 'songs') return this.sing(dt)
    if (rolled > 0) this.living.travel(rolled)
  }

  private sing(dt: number) {
    this.living.hold('sing')
    this.verse -= dt
    if (this.verse > 0) return
    this.verse = VERSE + (this.seed % 3) * 0.3
    this.kit.sing(this.x + this.living.side * 14, this.y - this.z - this.height * 0.82, this.posted.element)
  }

  // Up and down the quay, and a look around at each end
  private carry(plan: Plan, { index }: Berth) {
    if (this.going || this.living.busy) return
    const { left, right, rows } = plan.lane
    const y = rows[index % rows.length]!
    const end = this.way > 0 ? right : left
    if (Math.abs(this.x - end) > 4) return void this.goTo(OPEN, [end, y])
    this.living.perform(...(this.loaded ? PUT_DOWN : PICK_UP))
    this.loaded = !this.loaded
    if (this.loaded) this.trips++
    this.way = this.way > 0 ? -1 : 1
  }

  drawLoad(draw: (sprite: string, x: number, y: number) => void) {
    if (!this.carries) return
    const { side, shown } = this.living
    draw(`basket-${this.ware}`, Math.round(this.x + shown.dx + side * 15), Math.round(this.y - shown.lift - this.height * 0.16))
  }
}

export function hire(posted: Posted, kit: HandKit, seed: number): Hand {
  const { being } = posted
  const living = new Living({ form: being.sprite, ...being.who }, {
    scene: { place: 'friend' }, height: kit.sheets.heightOf(being),
    onCall: (call) => speak({ form: being.sprite, call, pan: kit.panOf(hand.x), own: being.who.look?.voice ?? false }),
    onSign: (sign, { shown, height, side }) => {
      // Songs have notes of their own
      if (sign !== 'note' || hand.program !== 'songs') kit.bits.mark(sign, hand.x + shown.dx + side * 8, hand.y - hand.z - shown.lift - height - 6)
    },
  })
  const hand = new Hand(living, posted, kit, seed)
  return hand
}
