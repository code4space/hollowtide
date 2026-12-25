import type { Element, Role, Tier } from '@hollowtide/contracts'
import type { ActName, Call } from '../../../life/acts'
import { speak } from '../../../life/calls'
import { clamp, during, glide, type Ctx, type Spot } from '../../../stage/canvas'
import { POSES } from '../../../stage/creature'
import { drawShadow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { Performer } from '../../../stage/performer'
import { shockwave, type Air } from '../../../stage/strokes'
import type { Act } from '../show/Director'
import { gradeOf, type Entrance, type Grade } from '../show/script'
import { GIVES } from '../show/throwing'
import type { Seats } from '../seating'
import { soloOf } from './solos'
import { HOLLOW, WAYS, type Body, type Trace } from './ways'

export interface Guest { id: string; sprite: string; role: Role; tier: Tier; elements: readonly Element[] }

interface Room { width: number; height: number; tall: boolean }
interface Friend { member: Member; age: number }
interface Member { guest: Guest; performer: Performer; seat: number; from: Spot; moved: number }

const LEAVES = 0.42
const HOP = 0.26
const HELLO: Record<Role, readonly ActName[]> = { Tanker: ['stamp'], Combat: ['feint'], Support: ['hello'] }
const JOY: readonly ActName[] = ['adore', 'twirl', 'nuzzle']
// Kicked, sneezed or bitten first, sulking after
const SULKS = 0.5
// How much of its element somebody of this grade brings along
const PLENTY: Record<Grade, number> = { 1: 0.16, 2: 0.32, 3: 0.75, 4: 1, 5: 1, 6: 1 }
const AFTERGLOW = 3
// From this grade on the element gathers before anybody steps out
const CLOSES_IN: Grade = 3
const WALKS_OFF = 1.1
const TO_HARBOUR = 330
// Half the width of the glade, for the ears
const EARSHOT = 260

// Without a frame it moves as it likes
const REST: Body = { x: 0, y: 0, lift: 0, show: true }
const HIDDEN: Body = { ...REST, x: HOLLOW[0], y: HOLLOW[1], frame: 0, dark: 1, wide: 0.94, tall: 0.94 }

export class Company {
  private members: Member[] = []
  // On their way to the harbour, with a charm around the neck
  private friends: Friend[] = []
  private seats: readonly Spot[] = [[0, 0]]
  private shade = 0
  private narrow = false
  private act: Act = { kind: 'rest' }
  private t = 0
  private time = 0

  constructor(private readonly onLand: (guest: Guest, seat: Spot, grade: Grade) => void) {}

  // Where they stand, and how dark it is in the back row
  look(seats: readonly Spot[], { shade, narrow }: { shade: number; narrow: boolean }) {
    Object.assign(this, { seats, shade, narrow })
  }

  private seatOf = ({ seat }: Member): Spot => this.seats[seat] ?? this.seats[0]!

  private welcome(guest: Guest, seat: number): Member {
    const performer = new Performer({ form: guest.sprite, seed: guest.id }, { scene: { place: 'player' }, onCall: (call) => this.call(member, call) })
    const member: Member = { guest, performer, seat, from: this.seats[seat] ?? [0, 0], moved: HOP }
    return member
  }

  // Small talk waits while somebody makes an entrance
  private call(member: Member, call: Call) {
    if (call === 'idle' && this.act.kind === 'reveal') return
    speak({ form: member.guest.sprite, call, pan: clamp(this.seatOf(member)[0] / EARSHOT, -0.7, 0.7), own: false })
  }

  // Who stands here, seat 0 has the light
  stand(guests: readonly Guest[], seats: Seats) {
    const known = new Map(this.members.map((member) => [member.guest.id, member]))
    for (const member of this.members) if (member.performer.art && !guests.some(({ id }) => id === member.guest.id)) this.friends.push({ member, age: 0 })
    this.members = guests.map((guest) => {
      const seat = seats.get(guest.id) ?? 0
      const member = known.get(guest.id) ?? this.welcome(guest, seat)
      this.move(member, seat)
      return member
    })
  }

  private move(member: Member, seat: number) {
    if (member.seat === seat) return
    Object.assign(member, { from: this.seatOf(member), moved: 0, seat })
  }

  follow(act: Act, t: number) {
    this.act = act
    this.t = t
  }

  clear() {
    this.members = []
  }

  step(dt: number, before: number) {
    this.time += dt
    for (const friend of this.friends) this.walkOff(friend, dt)
    this.friends = this.friends.filter(({ age }) => age < WALKS_OFF)
    for (const member of this.members) {
      member.moved = Math.min(HOP, member.moved + dt)
      this.live(member, (at) => at > before && at <= this.t)
      if (!this.isHiding(member)) member.performer.step(dt)
    }
  }

  settle() {
    this.friends = []
    for (const member of this.members) {
      member.moved = HOP
      member.performer.living.face(-1)
      member.performer.settle()
    }
  }

  // What it does of its own accord, whatever the scene does with it
  private live(member: Member, passed: (at: number) => boolean) {
    const { act, t } = this
    const { living } = member.performer
    living.face(-1, act.kind === 'call')
    if (act.kind === 'call') return living.leap(clamp(t / LEAVES))
    if (member.moved < HOP) return living.leap(member.moved / HOP)
    const entrance = this.entranceOf(member)
    if (entrance && passed(entrance.land)) {
      living.perform(...HELLO[member.guest.role])
      this.onLand(member.guest, this.seatOf(member), entrance.grade)
    }
    if (member.seat) return
    if (act.kind === 'offer' && passed(act.plan.flight)) living.perform('tilt')
    if (act.kind !== 'answer') return
    if (act.result.caught && passed(0)) living.perform(...JOY)
    if (!act.result.caught && passed(SULKS)) living.perform('refuse')
  }

  private walkOff(friend: Friend, dt: number) {
    const { living } = friend.member.performer
    const before = glide(friend.age / WALKS_OFF)
    friend.age += dt
    living.face(1)
    living.travel((glide(friend.age / WALKS_OFF) - before) * TO_HARBOUR, 'run')
    friend.member.performer.step(dt)
  }

  private entranceOf({ guest }: Member): Entrance | undefined {
    return this.act.kind === 'reveal' ? this.act.script.entrances.find(({ id }) => id === guest.id) : undefined
  }

  private isHiding(member: Member) {
    const entrance = this.entranceOf(member)
    return entrance !== undefined && this.t < entrance.land
  }

  private standing(member: Member): Body {
    const [x, y] = this.seatOf(member)
    const share = glide(member.moved / HOP)
    const place = { x: member.from[0] + (x - member.from[0]) * share, y: member.from[1] + (y - member.from[1]) * share, lift: share < 1 ? Math.sin(share * Math.PI) * 22 : 0 }
    // Those who wait stand a little in the shade
    return { ...REST, ...place, lit: member.seat ? { ink: '#0b1830', share: this.shade } : undefined }
  }

  private leaving(member: Member): Body {
    const share = this.t / LEAVES
    const { x, y } = this.standing(member)
    return { ...REST, x: x + (HOLLOW[0] - x) * share, y: y + (HOLLOW[1] - y) * share, lift: Math.sin(share * Math.PI) * 18, dark: clamp(share * 1.4), show: share < 0.96 }
  }

  private landing(member: Member, after: number): Body {
    const squash = Math.sin(clamp(after / 0.22) * Math.PI)
    return { ...this.standing(member), lit: undefined, tall: 1 - squash * 0.13, wide: 1 + squash * 0.09 }
  }

  private entering(member: Member, { shape, leap, land, grade }: Entrance): Body {
    const { t } = this
    const solo = soloOf(member.guest.sprite)
    if (t < shape) return { ...REST, show: false }
    if (t < leap) return { ...HIDDEN, show: grade < 6 && t > shape + (leap - shape) * 0.3 }
    if (t >= land) return this.landing(member, t - land)
    return { ...REST, frame: 0, ...(solo ?? WAYS[member.guest.elements[0]!]).body((t - leap) / (land - leap), this.seatOf(member), this.narrow) }
  }

  // The charm hangs around its neck, and its element answers
  private thanksOf({ guest: { id, tier } }: Member): Entrance | undefined {
    const { act, t } = this
    if (act.kind !== 'answer' || !act.result.caught || act.guest.id !== id || t < GIVES) return undefined
    return { id, grade: gradeOf(tier), shape: GIVES, leap: GIVES, land: GIVES }
  }

  // What the one with the charm thinks of it
  private feeling(member: Member): Body {
    const { act, t } = this
    const still = this.standing(member)
    if (member.seat) return still
    if (act.kind === 'offer' && t > act.plan.flight) {
      const wonder = Math.sin(clamp(((t - act.plan.flight) % act.plan.beat) / act.plan.beat) * Math.PI)
      return { ...still, lean: -wonder * 0.05, tall: 1 - wonder * 0.03 }
    }
    if (act.kind !== 'answer') return still
    if (act.result.caught || t > SULKS) return still
    return { ...still, frame: t < 0.2 ? POSES.windup : POSES.strike }
  }

  private bodyOf(member: Member): Body {
    const entrance = this.entranceOf(member)
    if (entrance) return this.entering(member, entrance)
    if (this.act.kind === 'call') return this.leaving(member)
    return this.feeling(member)
  }

  // Still behind the bark
  private isInside(member: Member, body: Body) {
    const entrance = this.entranceOf(member)
    if (entrance) return this.t < entrance.leap || (body.x === HOLLOW[0] && body.y === HOLLOW[1] && (body.dark ?? 0) > 0)
    return this.act.kind === 'call' && this.t > LEAVES / 2
  }

  drawInside(ctx: Ctx, x: number, y: number, view: Room) {
    for (const member of this.members) {
      const body = this.bodyOf(member)
      if (!member.performer.art || !this.isInside(member, body)) continue
      const entrance = this.entranceOf(member)
      if (entrance && entrance.grade >= CLOSES_IN && this.t >= entrance.shape && !soloOf(member.guest.sprite)) LOOKS[member.guest.elements[0]!].backdrop?.(this.airOf(ctx, member, entrance, x, y, view))
      if (body.show) this.paint(ctx, member, body, x, y)
    }
  }

  // The scene has a pose for it, or it moves as it likes
  private paint(ctx: Ctx, { performer }: Member, body: Body, x: number, y: number) {
    if (body.frame === undefined) performer.draw(ctx, x + body.x, y + body.y, body)
    else performer.art?.draw(ctx, x + body.x, y + body.y - body.lift, body)
  }

  private airOf(ctx: Ctx, member: Member, { shape, leap, land, grade }: Entrance, x: number, y: number, view: Room): Air {
    const [sx, sy] = this.seatOf(member)
    const { t } = this
    const { art } = member.performer
    const way = during(t, leap, land)
    return {
      ctx, width: view.width, height: view.height, x: x + sx, y: y + sy, half: art!.half, tall: art!.tall, plenty: PLENTY[grade] * (view.tall ? 0.62 : 1),
      moment: { t: this.time, gather: during(t, shape, leap), light: during(way, 0, 0.7), swap: during(way, 0.2, 0.85), hold: glide(during(way, 0.6, 1)), lift: 0, since: -1, after: t - land },
    }
  }

  private drawFriends(ctx: Ctx, x: number, y: number) {
    for (const { member: { performer, from, seat }, age } of this.friends) {
      const [sx, sy] = this.seats[seat] ?? from
      const at = x + sx + glide(age / WALKS_OFF) * TO_HARBOUR
      drawShadow(ctx, at + 3, y + sy - 3, 26, 5, '#0a1a28', 0.4)
      performer.draw(ctx, at, y + sy)
    }
  }

  // Everybody outside, those in the back row first
  drawOutside(ctx: Ctx, x: number, y: number, view: Room) {
    this.drawFriends(ctx, x, y)
    for (const member of [...this.members].sort((a, b) => b.seat - a.seat)) {
      const { art, living: { shown } } = member.performer
      if (!art) continue
      const body = this.bodyOf(member)
      const entrance = this.entranceOf(member) ?? this.thanksOf(member)
      const paint = () => {
        if (!body.show || this.isInside(member, body)) return
        const [dx, lift] = body.frame === undefined ? [shown.dx, shown.lift] : [0, 0]
        if (!body.sink) drawShadow(ctx, x + body.x + dx + 3, y + body.y - 3, Math.max(12, (art.half * 0.86) * (body.wide ?? 1) - (body.lift + lift) * 0.12), 5, '#0a1a28', 0.46)
        this.paint(ctx, member, body, x, y)
      }
      if (entrance && this.t >= entrance.shape && this.t < entrance.land + AFTERGLOW) this.drawArrival(ctx, member, entrance, x, y, view, paint)
      else paint()
    }
  }

  private drawArrival(ctx: Ctx, member: Member, entrance: Entrance, x: number, y: number, view: Room, paint: () => void) {
    const { guest } = member
    const { leap, land, grade } = entrance
    const { t } = this
    const air = this.airOf(ctx, member, entrance, x, y, view)
    const solo = soloOf(guest.sprite)
    const way = solo ?? WAYS[guest.elements[0]!]
    const look = LOOKS[guest.elements[0]!]
    const second = guest.elements[1] && grade > 1 ? LOOKS[guest.elements[1]] : null
    const landed = t >= land
    // The element closes in on the rare, for the others it only bursts
    const full = landed || (grade >= CLOSES_IN && !solo)
    const trace: Trace = { ctx, x, y, half: air.half, tall: air.tall, way: during(t, leap, land), time: this.time, seat: this.seatOf(member), narrow: this.narrow }
    const reach = look.waves.reach * (0.4 + PLENTY[grade] * 0.6)
    if (full) look.behind({ ...air, inside: t < leap })
    if (t >= leap && !landed) way.behind?.(trace)
    if (grade > 1) shockwave(air, look.waves.inks, reach, 'back')
    paint()
    if (grade > 1) shockwave(air, look.waves.inks, reach, 'front')
    if (t >= leap && !landed) way.before?.(trace)
    // Nothing may hide the greatest at their landing
    if (full) look.before({ ...air, bare: solo !== undefined })
    if (second && landed) second.before({ ...air, bare: true, plenty: air.plenty * 0.5, moment: { ...air.moment, after: air.moment.after - 0.14 } })
  }
}
