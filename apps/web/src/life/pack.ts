import type { NatureId } from '@hollowtide/contracts'
import type { ActName, Goal } from './acts'
import { blocked, type Ground, type Step } from './ground'
import type { Living, Side } from './living'
import { seeded, seedOf, type Random } from './random'
import type { Reaction } from './reactions'
import { ELBOW, farOf, Walker } from './walker'

// Something to do somewhere. Only one at a time
export interface Spot {
  id: string
  x: number
  y: number
  acts: readonly ActName[]
  side?: Side
  back?: boolean
}
// Whoever they follow
export interface Leader { x: number; y: number; side: Side; moving: boolean }
export interface World { ground: Ground; spots?: readonly Spot[] }

interface Manner {
  // Behind the leader, or ahead of it if below 0
  behind: number
  // Stays put within this, runs beyond that
  slack: number
  haste: number
  // How often it goes to see something, from 0 to 1
  strays: number
  // Seconds before it notices that everybody left
  slow: number
  hides?: true
  naps?: true
}
const MANNERS: Record<NatureId, Manner> = {
  affectionate: { behind: 30, slack: 16, haste: 80, strays: 0.06, slow: 0.1 },
  playful: { behind: 48, slack: 28, haste: 60, strays: 0.4, slow: 0.2 },
  mischievous: { behind: -70, slack: 30, haste: 130, strays: 0.35, slow: 0.2 },
  protective: { behind: -44, slack: 20, haste: 90, strays: 0.04, slow: 0.1 },
  curious: { behind: 56, slack: 40, haste: 160, strays: 0.75, slow: 0.5 },
  shy: { behind: 112, slack: 34, haste: 190, strays: 0.1, slow: 0.6, hides: true },
  sleepy: { behind: 84, slack: 60, haste: 260, strays: 0.1, slow: 1.8, naps: true },
}
const [THINKS_EVERY, STILL_FOR, SIGHT] = [0.45, 4, 190]
const FAR_TOO_FAR = 420

type Errand = { kind: 'follow' } | { kind: 'spot'; spot: Spot; begun: boolean } | { kind: 'goal'; goal: Goal }

// One that comes along, in the way of its nature
export class Follower extends Walker {
  errand: Errand = { kind: 'follow' }
  private readonly random: Random
  private thinks: number
  private noticed = 0
  private wish: Goal | null = null

  constructor(living: Living, form: string, readonly id: string, x: number, y: number) {
    super(living, form, x, y)
    this.random = seeded(seedOf(id))
    this.thinks = this.random() * THINKS_EVERY
  }

  private get manner() {
    return MANNERS[this.living.temper.nature]
  }

  react(kind: Reaction) {
    this.stop()
    this.errand = { kind: 'follow' }
    this.living.react(kind)
  }

  follow(dt: number, world: World, leader: Leader, pack: Pack) {
    this.wish = this.living.goal ?? this.wish
    this.thinks -= dt
    if (this.thinks <= 0) {
      this.thinks = THINKS_EVERY * (0.7 + this.random() * 0.6)
      this.think(world, leader, pack)
    }
    if (this.errand.kind === 'spot') this.enjoy(this.errand)
    this.step(dt, pack.members)
  }

  private think(world: World, leader: Leader, pack: Pack) {
    if (this.living.busy) return
    if (this.wish) return this.grant(world, leader, this.wish)
    if (this.errand.kind === 'goal' && this.going) return
    const far = farOf(this, leader)
    if (this.errand.kind === 'spot') {
      if (far < SIGHT * 1.6) return
      this.errand = { kind: 'follow' }
    }
    if (pack.stillFor > 1 && far < SIGHT && this.random() < this.manner.strays * 0.25 && this.stray(world, leader, pack)) return
    this.keepUp(world, leader, far, pack)
  }

  private keepUp(world: World, leader: Leader, far: number, pack: Pack) {
    const { slack, haste, slow, naps } = this.manner
    const place = this.placeBy(world, leader, pack)
    const off = farOf(this, { x: place[0], y: place[1] })
    if (off <= slack && !(this.crowded(pack) && !this.going)) {
      this.noticed = 0
      if (this.going) return
      if (naps && pack.stillFor > STILL_FOR && !this.living.asleep) this.living.hold('sleep')
      if (pack.stillFor > 0.6 && !naps) this.lookAt(leader)
      return
    }
    this.noticed += THINKS_EVERY
    if (this.noticed < slow && !this.going) return
    this.living.hold(null)
    this.errand = { kind: 'follow' }
    this.goTo(world.ground, place, far > FAR_TOO_FAR ? 'fly' : off > haste ? 'run' : 'walk')
  }

  private crowded = (pack: Pack) => pack.members.some((other) => other !== this && !other.going && other.id < this.id && farOf(this, other) < ELBOW)

  private placeBy({ ground }: World, leader: Leader, pack: Pack): Step {
    const { behind, hides } = this.manner
    const cover = hides && this.cover(ground, leader)
    if (cover) return cover
    const row = pack.members.filter((other) => other.id < this.id && Math.abs(MANNERS[other.living.temper.nature].behind - behind) < ELBOW).length
    // Next to each other, not on top
    const aside = (row % 2 ? 1 : -1) * Math.ceil(row / 2) * 17 + (row ? 0 : 5)
    return onFreeGround(ground, leader.x - leader.side * (behind + row * 12), leader.y + aside)
  }

  // Something to look out from behind of
  private cover(ground: Ground, leader: Leader): Step | null {
    const spots = ground.solids.map((solid): Step => {
      const away = Math.sign(solid.x - leader.x) || 1
      return [solid.x + away * (solid.halfX + 16), Math.max(ground.back, solid.y - 3)]
    }).filter(([x, y]) => x > ground.left && x < ground.right && !blocked(ground, x, y))
    const near = spots.map((spot) => ({ spot, far: farOf(leader, { x: spot[0], y: spot[1] }) })).filter(({ far }) => far > 60 && far < SIGHT)
    return near.sort((a, b) => a.far - b.far)[0]?.spot ?? null
  }

  private stray({ ground, spots = [] }: World, leader: Leader, pack: Pack): boolean {
    const open = spots.filter((spot) => farOf(leader, spot) < SIGHT && !pack.isTaken(spot, this))
    const spot = open[Math.floor(this.random() * open.length)]
    if (!spot || !this.goTo(ground, [spot.x, spot.y])) return false
    this.living.hold(null)
    this.errand = { kind: 'spot', spot, begun: false }
    return true
  }

  private enjoy(errand: Errand & { kind: 'spot' }) {
    if (this.going || this.living.busy) return
    if (errand.begun) {
      this.errand = { kind: 'follow' }
      return
    }
    errand.begun = true
    const { spot } = errand
    this.living.face(spot.side ?? this.living.side, spot.back)
    this.living.perform(...spot.acts)
  }

  // What the last act was leading up to
  private grant({ ground }: World, leader: Leader, wish: Goal) {
    this.wish = null
    const away = Math.sign(this.x - leader.x) || 1
    const to: Record<Goal, number> = { near: leader.x + away * 30, front: leader.x + leader.side * 40, back: this.x + away * 44, away: this.x + away * 130 }
    if (this.goTo(ground, onFreeGround(ground, to[wish], this.y), wish === 'away' || wish === 'near' ? 'run' : 'walk')) this.errand = { kind: 'goal', goal: wish }
  }
}

function onFreeGround(ground: Ground, x: number, y: number): Step {
  const [left, right, back, front] = [ground.left, ground.right, ground.back, ground.front]
  const into = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
  const at: Step = [into(x, left, right), into(y, back, front)]
  if (!blocked(ground, ...at)) return at
  for (let far = 12; far < 160; far += 12) for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]] as const) {
    const near: Step = [into(at[0] + dx * far, left, right), into(at[1] + (dy * far) / 2, back, front)]
    if (!blocked(ground, ...near)) return near
  }
  return at
}

// Everybody who walks with the same leader
export class Pack {
  readonly members: Follower[] = []
  stillFor = 0

  add(member: Follower) {
    this.members.push(member)
  }

  remove(id: string) {
    const at = this.members.findIndex((member) => member.id === id)
    if (at >= 0) this.members.splice(at, 1)
  }

  isTaken = (spot: Spot, by: Follower) => this.members.some(({ errand, id }) => id !== by.id && errand.kind === 'spot' && errand.spot.id === spot.id)

  step(dt: number, world: World, leader: Leader) {
    this.stillFor = leader.moving ? 0 : this.stillFor + dt
    for (const member of this.members) {
      member.living.set({ place: farOf(member, leader) < 70 ? 'player' : 'standing' })
      member.follow(dt, world, leader, this)
    }
  }
}
