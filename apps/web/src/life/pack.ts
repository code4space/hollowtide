import type { NatureId } from '@hollowtide/contracts'
import type { ActName, Goal } from './acts'
import type { Land, Step } from './ground'
import type { Living, Side } from './living'
import { seeded, seedOf, type Random } from './random'
import type { Reactions } from './reactions'
import { ELBOW, farOf, Walker } from './walker'

// Something to do somewhere. Only one at a time
export interface Spot {
  id: string
  x: number
  y: number
  acts: readonly ActName[]
  side?: Side
  back?: boolean
  // Until somebody calls it away
  stays?: boolean
  // Everybody goes there if left out
  likes?: readonly NatureId[]
}
// Whoever they follow
export interface Leader {
  x: number
  y: number
  side: Side
  moving: boolean
  // Pixels a second, so nobody is left behind
  speed?: number
}
export interface World {
  land: Land
  spots?: readonly Spot[]
  // Something they all look up at
  wonder?: { x: number; y: number } | null
}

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
// Turns its back to see what is up there
const WAY_UP = 30
const FAR_TOO_FAR = 420
const CATCHES_UP = 1.12

type Errand = { kind: 'follow' } | { kind: 'spot'; spot: Spot; begun: boolean } | { kind: 'goal'; goal: Goal }

// One that comes along, in the way of its nature
export class Follower extends Walker {
  errand: Errand = { kind: 'follow' }
  // Stays while somebody cares for it
  held = false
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

  react(kind: Reactions) {
    this.stop()
    this.errand = { kind: 'follow' }
    this.living.react(kind)
  }

  // Goes to do something there. False if there is no way
  visit(land: Land, spot: Spot): boolean {
    if (!this.goTo(land, [spot.x, spot.y])) return false
    this.living.hold(null)
    this.errand = { kind: 'spot', spot, begun: false }
    return true
  }

  follow(dt: number, world: World, leader: Leader, pack: Pack) {
    this.hurry = leader.moving ? (leader.speed ?? 0) * CATCHES_UP : 0
    if (this.held) return this.wait(dt, leader)
    this.wish = this.living.goal ?? this.wish
    this.thinks -= dt
    if (this.thinks <= 0) {
      this.thinks = THINKS_EVERY * (0.7 + this.random() * 0.6)
      this.think(world, leader, pack)
    }
    if (this.errand.kind === 'spot') this.enjoy(this.errand)
    this.step(dt, pack.members)
  }

  private wait(dt: number, leader: Leader) {
    this.stop()
    this.wish = null
    this.errand = { kind: 'follow' }
    this.living.hold(null)
    if (!this.living.busy) this.lookAt(leader)
    this.step(dt)
  }

  private think(world: World, leader: Leader, pack: Pack) {
    if (this.living.busy) return
    if (this.errand.kind === 'spot' && this.errand.spot.stays) return void (this.wish = null)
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
      if (world.wonder && !this.living.asleep) this.living.face(world.wonder.x < this.x ? -1 : 1, world.wonder.y < this.y - WAY_UP)
      else if (pack.stillFor > 0.6 && !naps) this.lookAt(leader)
      return
    }
    this.noticed += THINKS_EVERY
    if (this.noticed < slow && !this.going) return
    this.living.hold(null)
    this.errand = { kind: 'follow' }
    this.goTo(world.land, place, far > FAR_TOO_FAR ? 'fly' : off > haste ? 'run' : 'walk')
  }

  private crowded = (pack: Pack) => pack.members.some((other) => other !== this && !other.going && other.id < this.id && farOf(this, other) < ELBOW)

  private placeBy({ land }: World, leader: Leader, pack: Pack): Step {
    const { behind, hides } = this.manner
    const cover = hides && this.cover(land, leader)
    if (cover) return cover
    const row = pack.members.filter((other) => other.id < this.id && Math.abs(MANNERS[other.living.temper.nature].behind - behind) < ELBOW).length
    // Next to each other, not on top
    const aside = (row % 2 ? 1 : -1) * Math.ceil(row / 2) * 17 + (row ? 0 : 5)
    return land.near(leader.x - leader.side * (behind + row * 12), leader.y + aside)
  }

  // Something to look out from behind of
  private cover({ solids, isFree }: Land, leader: Leader): Step | null {
    const spots = solids.map((solid) => {
      const [x, y] = [solid.x + (Math.sign(solid.x - leader.x) || 1) * (solid.halfX + 16), solid.y - 3]
      return { x, y, far: farOf(leader, { x, y }) }
    }).filter(({ far }) => far > 60 && far < SIGHT)
    const best = spots.sort((a, b) => a.far - b.far).find(({ x, y }) => isFree(x, y))
    return best ? [best.x, best.y] : null
  }

  private stray({ land, spots = [] }: World, leader: Leader, pack: Pack): boolean {
    const { nature } = this.living.temper
    const open = spots.filter((spot) => (spot.likes?.includes(nature) ?? true) && farOf(leader, spot) < SIGHT && !pack.isTaken(spot, this))
    const spot = open[Math.floor(this.random() * open.length)]
    return spot !== undefined && this.visit(land, spot)
  }

  private enjoy(errand: Errand & { kind: 'spot' }) {
    if (this.going || this.living.busy) return
    if (errand.begun && !errand.spot.stays) {
      this.errand = { kind: 'follow' }
      return
    }
    errand.begun = true
    const { spot } = errand
    this.living.face(spot.side ?? this.living.side, spot.back)
    this.living.perform(...spot.acts)
  }

  // What the last act was leading up to
  private grant({ land }: World, leader: Leader, wish: Goal) {
    this.wish = null
    const away = Math.sign(this.x - leader.x) || 1
    const to: Record<Goal, number> = { near: leader.x + away * 30, front: leader.x + leader.side * 40, back: this.x + away * 44, away: this.x + away * 130 }
    if (this.goTo(land, land.near(to[wish], this.y), wish === 'away' || wish === 'near' ? 'run' : 'walk')) this.errand = { kind: 'goal', goal: wish }
  }
}

// Everybody who walks with the same leader
export class Pack<Member extends Follower = Follower> {
  readonly members: Member[] = []
  stillFor = 0

  add(member: Member) {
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
