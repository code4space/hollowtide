import type { Element, NatureId, Role, Tier, Touch } from '@hollowtide/contracts'
import type { ActName, Call } from '../../../life/acts'
import { speak } from '../../../life/calls'
import { clamp, during, glide, type Ctx } from '../../../stage/canvas'
import { POSES } from '../../../stage/creature'
import { drawShadow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { Performer } from '../../../stage/performer'
import { shockwave, type Air } from '../../../stage/strokes'
import { answerOf, nearnessOf } from '../approach/natures'
import { reachOf } from '../approach/ringStage'
import { stepsAt, thoughtAt, type Doubt } from '../show/deciding'
import type { Act } from '../show/Director'
import { gradeOf, type Entrance, type Grade } from '../show/script'
import { NARROW, SEAT } from './layout'
import { LOOKS_BACK, type Parting } from './partings'
import { soloOf } from './solos'
import { HOLLOW, WAYS, type Body, type Trace } from './ways'

export interface Guest { id: string; sprite: string; role: Role; tier: Tier; elements: readonly Element[]; nature: NatureId | null }

interface Room { width: number; height: number; tall: boolean }
interface Member { guest: Guest; performer: Performer }
interface Leaver extends Member { parting: Parting; from: number; age: number }

const LEAVES = 0.42
const HELLO: Record<Role, readonly ActName[]> = { Tanker: ['stamp'], Combat: ['feint'], Support: ['hello'] }
const JOY: readonly ActName[] = ['adore', 'twirl', 'nuzzle', 'bounce']
const DOUBTS: Record<Doubt, ActName> = { looks: 'still', away: 'still', closer: 'tiptoe', back: 'fidget', sniffs: 'inspect' }
// Dots of one step, to the side and towards the player
const [STEP, NEARER] = [9, 3]
// Kicked, sneezed or bitten first, sulking after
const SULKS = 0.5
// How much of its element somebody of this grade brings along
const PLENTY: Record<Grade, number> = { 1: 0.16, 2: 0.32, 3: 0.75, 4: 1, 5: 1, 6: 1 }
const AFTERGLOW = 3
// From this grade on the element gathers before anybody steps out
const CLOSES_IN: Grade = 3
const OUT_OF_SIGHT = 330
// Dots beyond the edge of a narrow page
const BEYOND = 46
// Up towards the trees, on a narrow page above the words
const CLIMBS = { wide: 20, narrow: 46 }
// A narrow page ends sooner, so it looks back sooner
const SOONER = 0.72
const HOP = 26
// Seconds in which somebody shy still looks out of the hollow
const PEEKS = 3.4
// Where it waits during an approach, and how far the bait can bring it
const [SHYEST, BRAVEST] = [13, -11]

// Without a frame it moves as it likes
const REST: Body = { x: 0, y: 0, lift: 0, show: true }
const HIDDEN: Body = { ...REST, x: HOLLOW[0], y: HOLLOW[1], frame: 0, dark: 1, wide: 0.94, tall: 0.94 }

// From 0 to 1, how much it trusts the hand so far. Who trusts the lead comes nearly all the way
export function trustIn(act: Act, verdicts: readonly Touch[]): number {
  if (act.kind !== 'approach' && act.kind !== 'decide') return 0
  return act.kind === 'decide' && !verdicts.length ? 0.8 : nearnessOf(verdicts, act.guest.approach?.rings.length ?? 0)
}

// Whoever stands in the glade, and whoever is just leaving it
export class Company {
  private member: Member | null = null
  private leavers: Leaver[] = []
  private narrow = false
  // Dots from its place until nobody sees it, and how far up that is
  away = OUT_OF_SIGHT
  climb = CLIMBS.wide
  private act: Act = { kind: 'rest' }
  private t = 0
  private time = 0
  private verdicts: readonly Touch[] = []
  private shift = 0

  constructor(private readonly onLand: (guest: Guest, grade: Grade) => void) {}

  look(width: number) {
    this.narrow = width < NARROW
    this.away = Math.min(OUT_OF_SIGHT, Math.round(width / 2) + BEYOND)
    this.climb = this.narrow ? CLIMBS.narrow : CLIMBS.wide
  }

  private welcome(guest: Guest): Member {
    const { sprite, id, nature } = guest
    return { guest, performer: new Performer({ form: sprite, seed: id, nature }, { scene: { place: 'player' }, onCall: (call) => this.call(guest, call) }) }
  }

  // Small talk waits while somebody makes an entrance
  private call({ sprite }: Guest, call: Call) {
    if (call === 'idle' && this.act.kind === 'reveal') return
    speak({ form: sprite, call, pan: 0, own: false })
  }

  // Null once nobody is here any more
  stand(guest: Guest | null, parting: Parting) {
    const { member } = this
    if (member?.guest.id === guest?.id) return
    if (member?.performer.art) this.leavers.push({ ...member, parting, from: SEAT[0] + this.shift, age: 0 })
    this.member = guest && this.welcome(guest)
    this.shift = 0
  }
  clear() {
    this.member = null
  }

  follow(act: Act, t: number, verdicts: readonly Touch[]) {
    this.act = act
    this.t = t
    if (verdicts.length > this.verdicts.length && this.member) this.member.performer.living.perform(...answerOf(this.member.guest.nature, verdicts.at(-1)!))
    this.verdicts = verdicts
  }

  step(dt: number, before: number) {
    this.time += dt
    for (const leaver of this.leavers) this.walkOff(leaver, dt)
    this.leavers = this.leavers.filter(({ age, parting: { waits, lasts, to } }) => age < waits + lasts + (to === 'hollow' ? PEEKS : 0))
    this.shift += (this.nearness - this.shift) * Math.min(1, dt * 4)
    if (!this.member) return
    this.live(this.member, (at) => at > before && at <= this.t)
    if (!this.isHiding) this.member.performer.step(dt)
  }

  settle() {
    this.leavers = []
    this.shift = this.nearness
    this.member?.performer.living.face(-1)
    this.member?.performer.settle()
  }

  // Whom the rings close in on, from the ground where it stands
  get middle() {
    const { glow, chest } = reachOf(this.member?.performer.art ?? null)
    return { x: SEAT[0] + this.shift, y: SEAT[1] - chest, glow }
  }

  get trust() { return trustIn(this.act, this.verdicts) }

  // Steps away from its place, towards the bait
  private get nearness() {
    const { act: { kind }, trust, steps } = this
    return kind === 'approach' || kind === 'decide' ? SHYEST + (BRAVEST - SHYEST) * trust - steps * STEP : 0
  }
  private get steps() {
    return this.act.kind === 'decide' ? stepsAt(this.act.plan, this.t) : 0
  }

  // What it does of its own accord, whatever the scene does with it
  private live({ guest, performer: { living } }: Member, passed: (at: number) => boolean) {
    const { act, t } = this
    const thought = act.kind === 'decide' ? thoughtAt(act.plan, t) : null
    living.face(thought?.doubt === 'away' ? 1 : -1, act.kind === 'call')
    if (act.kind === 'call') return living.leap(clamp(t / LEAVES))
    if (act.kind === 'reveal' && passed(act.script.entrance.land)) {
      living.perform(...HELLO[guest.role])
      this.onLand(guest, act.script.grade)
    }
    if (act.kind === 'bait' && passed(0)) living.perform('peek')
    if (thought && passed(thought.at)) living.perform(DOUBTS[thought.doubt])
    if (act.kind !== 'answer') return
    if (act.join?.idea === 'hop' && passed(act.join.reveal)) living.perform(...JOY)
    if (!act.result.caught && passed(SULKS)) living.perform('refuse')
  }

  private walkOff(leaver: Leaver, dt: number) {
    const { performer: { living }, parting: { acts, waits, lasts, to, gait } } = leaver
    const back = this.backOf(leaver)
    const before = this.wayOf(leaver)
    if (!leaver.age && acts.length) living.perform(...acts)
    const looks = waits + lasts * LOOKS_BACK[0]
    if (back !== undefined && leaver.age < looks && leaver.age + dt >= looks) living.perform('gaze')
    leaver.age += dt
    const way = this.wayOf(leaver)
    const looksBack = back !== undefined && Math.abs(way - back) < 0.05
    const side = to === 'right' ? 1 : -1
    living.face(leaver.age < waits ? -1 : looksBack ? (side === 1 ? -1 : 1) : side, to === 'hollow' && leaver.age >= waits)
    if (way > before) living.travel((way - before) * this.away, gait)
    leaver.performer.step(dt)
  }
  private backOf({ parting: { back } }: Leaver) {
    return back && back * (this.narrow ? SOONER : 1)
  }
  // Stands still for a moment where it looks back
  private wayOf(leaver: Leaver) {
    const { age, parting: { waits, lasts } } = leaver
    const share = during(age, waits, waits + lasts)
    const back = this.backOf(leaver)
    if (back === undefined) return glide(share)
    const [stops, goes] = LOOKS_BACK
    return back * during(share, 0, stops) + (1 - back) * during(share, goes, 1)
  }

  private get entrance(): Entrance | undefined {
    return this.act.kind === 'reveal' ? this.act.script.entrance : undefined
  }
  private get isHiding() {
    return this.entrance !== undefined && this.t < this.entrance.land
  }

  private get standing(): Body {
    return { ...REST, x: SEAT[0] + this.shift, y: SEAT[1] }
  }

  private get leaving(): Body {
    const share = this.t / LEAVES
    const [x, y] = SEAT
    return { ...REST, x: x + (HOLLOW[0] - x) * share, y: y + (HOLLOW[1] - y) * share, lift: Math.sin(share * Math.PI) * 18, dark: clamp(share * 1.4), show: share < 0.96 }
  }

  private landing(after: number): Body {
    const squash = Math.sin(clamp(after / 0.22) * Math.PI)
    return { ...this.standing, tall: 1 - squash * 0.13, wide: 1 + squash * 0.09 }
  }

  private entering({ guest }: Member, { shape, leap, land, grade }: Entrance): Body {
    const { t } = this
    const way = soloOf(guest.sprite) ?? WAYS[guest.elements[0]!]
    if (t < shape) return { ...REST, show: false }
    if (t < leap) return { ...HIDDEN, show: grade < 6 && t > shape + (leap - shape) * 0.3 }
    if (t >= land) return this.landing(t - land)
    return { ...REST, frame: 0, ...way.body((t - leap) / (land - leap), SEAT, this.narrow) }
  }

  // The charm hangs around its neck, and its element answers
  private thanksOf({ guest: { id, tier } }: Member): Entrance | undefined {
    const { act, t } = this
    if (act.kind !== 'answer' || act.join?.idea !== 'hop' || act.guest.id !== id) return undefined
    const { reveal } = act.join
    return t < reveal ? undefined : { grade: gradeOf(tier), shape: reveal, leap: reveal, land: reveal }
  }

  // What it thinks of the bait
  private get feeling(): Body {
    const { act, t, standing } = this
    const thought = act.kind === 'decide' ? thoughtAt(act.plan, t) : null
    if (thought) {
      const wonder = Math.sin(clamp((t - thought.at) / thought.lasts) * Math.PI)
      const lean = thought.doubt === 'looks' ? 0 : thought.doubt === 'back' ? 0.05 : -0.05
      return { ...standing, y: standing.y + this.steps * NEARER, lean: wonder * lean, tall: 1 - wonder * 0.03 }
    }
    if (act.kind !== 'answer' || act.result.caught || t > SULKS) return standing
    return { ...standing, frame: t < 0.2 ? POSES.windup : POSES.strike }
  }

  private bodyOf(member: Member): Body {
    if (this.entrance) return this.entering(member, this.entrance)
    return this.act.kind === 'call' ? this.leaving : this.feeling
  }

  // Still behind the bark
  private isInside(body: Body) {
    if (this.entrance) return this.t < this.entrance.leap || (body.x === HOLLOW[0] && body.y === HOLLOW[1] && (body.dark ?? 0) > 0)
    return this.act.kind === 'call' && this.t > LEAVES / 2
  }

  drawInside(ctx: Ctx, x: number, y: number, view: Room) {
    const { member, entrance } = this
    if (!member?.performer.art) return
    const body = this.bodyOf(member)
    if (!this.isInside(body)) return
    if (entrance && entrance.grade >= CLOSES_IN && this.t >= entrance.shape && !soloOf(member.guest.sprite)) LOOKS[member.guest.elements[0]!].backdrop?.(this.airOf(ctx, member, entrance, x, y, view))
    if (body.show) this.paint(ctx, member, body, x, y)
  }

  // The scene has a pose for it, or it moves as it likes
  private paint(ctx: Ctx, { performer }: Member, body: Body, x: number, y: number) {
    if (body.frame === undefined) performer.draw(ctx, x + body.x, y + body.y, body)
    else performer.art?.draw(ctx, x + body.x, y + body.y - body.lift, body)
  }

  private airOf(ctx: Ctx, { performer: { art } }: Member, { shape, leap, land, grade }: Entrance, x: number, y: number, view: Room): Air {
    const { t } = this
    const way = during(t, leap, land)
    return {
      ctx, width: view.width, height: view.height, x: x + SEAT[0], y: y + SEAT[1], half: art!.half, tall: art!.tall, plenty: PLENTY[grade] * (view.tall ? 0.62 : 1),
      moment: { t: this.time, gather: during(t, shape, leap), light: during(way, 0, 0.7), swap: during(way, 0.2, 0.85), hold: glide(during(way, 0.6, 1)), lift: 0, since: -1, after: t - land },
    }
  }

  private drawLeaver(ctx: Ctx, leaver: Leaver, x: number, y: number) {
    const { performer, parting: { to, hops = 0 }, from } = leaver
    const way = this.wayOf(leaver)
    const [sy, hollow] = [y + SEAT[1], to === 'hollow']
    const at = x + from + (hollow ? (HOLLOW[0] - from) * way : (to === 'right' ? 1 : -1) * way * this.away)
    const ground = Math.round(sy + (hollow ? HOLLOW[1] - SEAT[1] : -this.climb) * way)
    if (way >= 0.96) {
      // Two eyes in the dark, for as long as it dares
      const blinks = Math.sin(leaver.age * 2.6) < -0.94
      if (hollow && !blinks) performer.art?.drawEyes(ctx, x + HOLLOW[0], y + HOLLOW[1])
      return
    }
    if (!hollow) drawShadow(ctx, at + 3, ground - 3, 26, 5, '#0a1a28', 0.4)
    performer.draw(ctx, at, ground, { dark: hollow ? clamp(way * 1.3) : 0, lift: hops ? Math.abs(Math.sin(way * hops * Math.PI)) * HOP : hollow ? Math.sin(way * Math.PI) * 14 : 0 })
  }

  drawOutside(ctx: Ctx, x: number, y: number, view: Room) {
    for (const leaver of this.leavers) this.drawLeaver(ctx, leaver, x, y)
    const { member } = this
    if (!member?.performer.art) return
    const { art, living: { shown } } = member.performer
    const body = this.bodyOf(member)
    const entrance = this.entrance ?? this.thanksOf(member)
    const paint = () => {
      if (!body.show || this.isInside(body)) return
      const [dx, lift] = body.frame === undefined ? [shown.dx, shown.lift] : [0, 0]
      if (!body.sink) drawShadow(ctx, x + body.x + dx + 3, y + body.y - 3, Math.max(12, (art.half * 0.86) * (body.wide ?? 1) - (body.lift + lift) * 0.12), 5, '#0a1a28', 0.46)
      this.paint(ctx, member, body, x, y)
    }
    if (entrance && this.t >= entrance.shape && this.t < entrance.land + AFTERGLOW) this.drawArrival(ctx, member, entrance, x, y, view, paint)
    else paint()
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
    const trace: Trace = { ctx, x, y, half: air.half, tall: air.tall, way: during(t, leap, land), time: this.time, seat: SEAT, narrow: this.narrow }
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
