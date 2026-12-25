import type { CareOutcome, CreatureView, NatureId, SpeciesView } from '@hollowtide/contracts'
import { habitOf, type Habit } from '../../hub/crew/habits'
import type { Act, Kin } from '../../hub/crew/kin'
import type { Ctx } from '../../hub/scene/canvas'
import { drawKin, emit } from '../../hub/scene/crewView'
import type { KinSheets } from '../../hub/scene/kinSheets'
import type { Light } from '../../hub/scene/light'
import { Motion } from '../../hub/scene/motion'
import type { Particles } from '../../hub/scene/particles'
import { oneOf, seeded, seedOf, type Random } from '../../hub/scene/random'
import type { Haunt } from '../coveMap'
import type { Point } from '../land'
import { SETTING } from './setting'

// All the Cove knows about a creature. The life engine goes behind this.
export interface CoveWorld {
  time: number
  night: boolean
  drifter: { x: number; y: number; speed: number; still: number; side: 1 | -1 }
  // Where the drifter walked, newest first
  trail: readonly Point[]
  haunts: readonly Haunt[]
  others: readonly CoveFamiliar[]
  // Something they all look at, a lantern or a star
  wonder: Point | null
  route: (from: Point, to: Point) => Point[] | null
  isFree: (x: number, y: number) => boolean
}
export type Reaction = CareOutcome | 'greet' | 'startle' | 'sing'
export interface CoveFamiliar {
  readonly id: string
  readonly at: { readonly x: number; readonly y: number }
  // Where it means to be, if it has picked a place
  readonly goal: { readonly x: number; readonly y: number } | null
  readonly height: number
  readonly cheerful: boolean
  // Stays where it is while somebody cares for it
  held: boolean
  update: (dt: number, world: CoveWorld) => void
  draw: (ctx: Ctx) => void
  react: (kind: Reaction) => void
  setInterest: (spot: Haunt | null) => void
}
export interface Being { id: string; sprite: string; temperament: string; nature: NatureId }
export const beingOf = ({ id, species, temperament, bond }: CreatureView): Being => ({ id, sprite: species.sprite, temperament: temperament.id, nature: bond.nature })
// Unmet, so all we know is the kind
export const strangerOf = ({ id, sprite }: SpeciesView, nature: NatureId): Being => ({ id: `stranger:${id}`, sprite, temperament: 'even', nature })
export interface FamiliarKit { sheets: KinSheets; bits: Particles; light: () => Light }

const FEET = 78
const LOST = 640
const PATIENCE: Record<NatureId, number> = { playful: 2.4, curious: 2, mischievous: 2.2, shy: 5, sleepy: 6, protective: 7, affectionate: 9 }
// Added to its place in the row
const KEEPS: Record<NatureId, number> = { playful: 0, curious: 6, mischievous: 14, shy: 30, sleepy: 22, protective: 4, affectionate: -8 }
const [FIRST, GAP] = [56, 44]
// Where each one waits once the drifter stands still
const AROUND: readonly Point[] = [[-60, -5], [66, 5], [-112, 20], [122, -13], [-166, -9], [176, 17], [-222, 8], [232, -4], [286, 14], [-276, -12]]
// Two of them never share this much ground
const ROOM = { across: 46, along: 28 }
const LEAST = 46
const PACE: Record<Habit['gait'], number> = { hop: 104, trot: 120, glide: 100, heavy: 88 }
const ANSWERS: Record<Reaction, { act: Act; lasts: number }> = {
  loved: { act: 'petted', lasts: 3 }, liked: { act: 'petted', lasts: 2.2 }, bored: { act: 'look', lasts: 2.4 }, shy: { act: 'shake', lasts: 1.4 }, disliked: { act: 'shake', lasts: 1.3 },
  greet: { act: 'greet', lasts: 2 }, startle: { act: 'shake', lasts: 0.7 }, sing: { act: 'quirk', lasts: 3 },
}

// Stands in until the life engine arrives: the harbour's creatures, let off the quay
export class HarbourFamiliar implements CoveFamiliar {
  readonly id: string
  readonly height = FEET
  held = false
  private readonly nature: NatureId
  private readonly random: Random
  private readonly motion = new Motion()
  private kin: Kin
  private interest: Haunt | null = null
  private time = 0
  private wait = 1
  private tries = 0
  private post: Point | null = null

  constructor({ id, sprite, temperament, nature }: Being, private readonly place: number, at: Point, private readonly kit: FamiliarKit) {
    this.id = id
    this.nature = nature
    this.random = seeded(seedOf(id))
    const habit = habitOf(sprite, temperament)
    this.kin = { id, sprite, habit, x: at[0], y: at[1], z: 0, side: 1, back: false, act: 'sit', age: this.random() * 4, until: 3, place: null, path: [], leap: null, mate: null, gives: habit.pet.gives, after: null }
  }

  get at() { return this.kin }
  get goal() { return this.interest ?? (this.post && { x: this.post[0], y: this.post[1] }) }
  get cheerful() { return this.nature === 'playful' || this.nature === 'affectionate' || this.kin.act === 'petted' || this.kin.act === 'greet' }

  setInterest(spot: Haunt | null) {
    this.interest = spot
    this.kin.path = []
  }

  react(kind: Reaction) {
    const { act, lasts } = ANSWERS[kind]
    this.setInterest(null)
    this.play(act, lasts)
    if (kind === 'loved' || kind === 'liked') this.kin.gives = this.kin.habit.pet.gives
  }

  private play(act: Act, lasts: number) {
    if (this.kin.act !== act || act === 'petted') this.kin.age = 0
    this.kin.act = act
    this.kin.until = lasts
  }

  update(dt: number, world: CoveWorld) {
    const { kin } = this
    this.time = world.time
    kin.age += dt
    this.wait -= dt
    this.settle(world)
    if (!this.busy && !this.held) this.live(dt, world)
    if (kin.act !== 'walk') this.keepRoom(dt, world)
    emit(kin, dt, this.kit.bits)
  }

  private get busy() { return this.kin.act !== 'walk' && ANSWERED.includes(this.kin.act) && this.kin.age < this.kin.until }

  private settle({ drifter, wonder }: CoveWorld) {
    const { kin } = this
    if (this.held && kin.act === 'walk') this.play('sit', 2)
    if (kin.act !== 'walk' && !this.interest) {
      const look = wonder ?? [drifter.x, drifter.y]
      if (Math.abs(look[0] - kin.x) > 12) kin.side = look[0] < kin.x ? -1 : 1
      kin.back = wonder !== null && wonder[1] < kin.y - 30
    }
  }

  private live(dt: number, world: CoveWorld) {
    const { drifter } = world
    const away = Math.hypot(drifter.x - this.kin.x, (drifter.y - this.kin.y) * 1.6)
    if (this.interest && !this.interest.stays && (away > LOST * 0.8 || (drifter.speed > 40 && away > 300))) this.setInterest(null)
    if (away > LOST && !this.interest) return this.catchUp(world)
    if (this.interest) return this.visit(dt, world, this.interest)
    const keeps = FIRST + this.place * GAP + KEEPS[this.nature]
    if (away > keeps + (this.kin.act === 'walk' ? 6 : 60)) return this.follow(dt, world, keeps)
    if (drifter.still < PATIENCE[this.nature] && this.gather(dt, world)) return
    if (this.kin.act === 'walk') this.play('sit', 2 + this.random() * 2)
    if (drifter.still > PATIENCE[this.nature] && this.wait < 0) this.wander(world)
    else if (this.kin.age > this.kin.until) this.pass(world)
  }

  // Finds room around the drifter, not on top of the others
  private gather(dt: number, world: CoveWorld): boolean {
    const { kin } = this
    const { drifter, route } = world
    if (drifter.still < 0.3) {
      this.post = null
      return false
    }
    if (!this.post) {
      this.post = this.roomBy(world)
      kin.path = Math.hypot(this.post[0] - kin.x, this.post[1] - kin.y) < 24 ? [] : route([kin.x, kin.y], this.post) ?? []
    }
    const [next] = kin.path
    if (next && this.walkTo(dt, next, 0.8)) kin.path = kin.path.slice(1)
    return next !== undefined
  }

  private isTaken(others: readonly CoveFamiliar[], x: number, y: number) {
    return others.some((other) => {
      const at = other.goal ?? other.at
      return other !== this && Math.abs(at.x - x) < ROOM.across && Math.abs(at.y - y) < ROOM.along
    })
  }

  private roomBy({ drifter, others, isFree }: CoveWorld): Point {
    const { kin, place } = this
    const taken = (x: number, y: number) => this.isTaken(others, x, y)
    if (Math.abs(kin.x - drifter.x) > LEAST && !taken(kin.x, kin.y)) return [kin.x, kin.y]
    const posts = AROUND.map(([dx, dy]): Point => [drifter.x + dx * drifter.side, drifter.y + dy])
    return [...posts.slice(place), ...posts.slice(0, place)].find(([x, y]) => isFree(x, y) && !taken(x, y)) ?? [kin.x, kin.y]
  }

  // Too far behind to walk, so it comes round the corner
  private catchUp({ trail, drifter, isFree }: CoveWorld) {
    const side = drifter.x > this.kin.x ? -1 : 1
    const spot = trail.find(([x, y]) => Math.abs(x - drifter.x) > 420 && isFree(x, y)) ?? trail.at(-1)
    if (!spot) return
    ;[this.kin.x, this.kin.y] = [spot[0] + side * this.place * 9, spot[1]]
    this.motion.forget()
  }

  private follow(dt: number, { trail, drifter, route }: CoveWorld, keeps: number) {
    const { kin } = this
    let walked = 0
    let goal: Point = [drifter.x, drifter.y]
    for (let i = 1; i < trail.length && walked < keeps; i++) {
      walked += Math.hypot(trail[i]![0] - trail[i - 1]![0], trail[i]![1] - trail[i - 1]![1])
      goal = trail[i]!
    }
    if (this.post) [this.post, kin.path] = [null, []]
    if (kin.path.length || Math.hypot(goal[0] - kin.x, goal[1] - kin.y) > 260) {
      if (!kin.path.length) kin.path = route([kin.x, kin.y], goal) ?? [goal]
      return this.stride(dt, 1.45, drifter)
    }
    const lane = ((this.place % 3) - 1) * 9
    this.walkTo(dt, [goal[0], goal[1] + lane], Math.min(1.5, 0.55 + Math.hypot(goal[0] - kin.x, goal[1] - kin.y) / 70))
  }

  private stride(dt: number, haste: number, face: { x: number; y: number }) {
    const [next] = this.kin.path
    if (next && this.walkTo(dt, next, haste)) this.kin.path = this.kin.path.slice(1)
    if (!this.kin.path.length) this.play('sit', 1.4)
    return face
  }

  private walkTo(dt: number, [x, y]: Point, haste = 1): boolean {
    const { kin } = this
    const [dx, dy] = [x - kin.x, y - kin.y]
    const far = Math.hypot(dx, dy)
    if (far < 3) return true
    const step = Math.min(far, PACE[kin.habit.gait] * haste * dt)
    kin.x += (dx / far) * step
    kin.y += (dy / far) * step * 0.9
    if (Math.abs(dx) > 5) kin.side = dx < 0 ? -1 : 1
    kin.back = dy < -Math.abs(dx) * 0.9
    if (kin.act !== 'walk') this.play('walk', Infinity)
    return false
  }

  private visit(dt: number, { drifter, route }: CoveWorld, spot: Haunt) {
    const { kin } = this
    if (kin.path.length) return void this.stride(dt, spot.does === 'hide' ? 1.2 : 0.7, drifter)
    if (Math.hypot(spot.x - kin.x, spot.y - kin.y) > 26) {
      const path = route([kin.x, kin.y], [spot.x, spot.y])
      if (!path) return this.setInterest(null)
      kin.path = path
      return
    }
    if (kin.act === 'walk' || kin.act === 'sit') {
      if (spot.side) kin.side = spot.side
      kin.back = false
      this.play(spot.does === 'hide' ? 'look' : spot.does, 5 + this.random() * 7)
    }
    if (kin.age < kin.until) return
    if (spot.stays) return this.play('sit', 0)
    this.setInterest(null)
    this.play('stretch', 1.8)
    this.wait = 3 + this.random() * 6
  }

  private wander({ haunts, others, drifter }: CoveWorld) {
    const { kin, nature } = this
    this.wait = 2 + this.random() * 4
    const near = haunts.filter(({ x, y, likes }) => likes.includes(nature) && Math.hypot(x - kin.x, y - kin.y) < 330)
    // Never in front of the drifter
    const free = near.filter(({ x, y }) => !this.isTaken(others, x, y) && (Math.abs(x - drifter.x) > LEAST || y < drifter.y - ROOM.along))
    if (!free.length || (++this.tries % 3 === 0 && this.random() < 0.5)) return this.play('quirk', 3 + this.random() * 2)
    this.setInterest(oneOf(this.random, free))
  }

  // Small things while waiting
  private pass({ night }: CoveWorld) {
    const luck = this.random()
    if ((this.nature === 'sleepy' || (night && !this.kin.habit.nightly)) && luck < 0.45) return this.play('sleep', 6 + this.random() * 6)
    if (luck < 0.3) return this.play('look', 2 + this.random() * 2)
    if (luck < 0.42) return this.play('quirk', 3)
    this.play('sit', 2 + this.random() * 3)
  }

  private keepRoom(dt: number, { others, drifter, isFree }: CoveWorld) {
    const { kin } = this
    if (this.interest) return
    for (const { at } of [...others.filter((other) => other !== this), { at: drifter }]) {
      const [dx, dy] = [kin.x - at.x, kin.y - at.y]
      if (Math.abs(dx) > 48 || Math.abs(dy) > 13) continue
      const push = (dx < 0 ? -1 : dx > 0 ? 1 : this.place % 2 ? 1 : -1) * 34 * dt
      if (isFree(kin.x + push, kin.y)) kin.x += push
    }
  }

  draw(ctx: Ctx) {
    drawKin(ctx, this.motion.show(this.kin, this.time), this.kit.sheets, SETTING, this.kit.light(), 0, 0, this.time)
  }
}
const ANSWERED: readonly Act[] = ['petted', 'greet', 'shake', 'stretch']
