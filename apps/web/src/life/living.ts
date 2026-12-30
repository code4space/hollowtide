import type { Gait } from '../features/hub/crew/habits'
import { actOf, beatOf, frameAt, type Act, type ActName, type Call, type Goal, type Posture } from './acts'
import { BODY_KEYS, clamp, ease, gapBetween, UPRIGHT, type Body, type Shown } from './body'
import { Chooser } from './chooser'
import type { Curve } from './curves'
import { F } from './frames'
import { gaitOf, leapBody, leapFrame, phaseOf, strideBody, strideFrame, strideOf, WINGBEATS, type Mode } from './gait'
import { seeded, type Random } from './random'
import { isUrgent, plainReactionOf, reactionOf, witnessOf, type Reactions } from './reactions'
import type { Sign } from './signs'
import { temperOf, weigh, type Scene, type Soul, type Temper, type Weights } from './temper'

export interface LivingOptions {
  onCall?: (call: Call) => void
  onSign?: (sign: Sign, living: Living) => void
  scene?: Partial<Scene>
  // Little motion, for those who asked for it
  calm?: boolean
  // Of the body, in pixels of the sheet
  height?: number
}
export type Side = 1 | -1

interface Planned {
  name: ActName
  // Somebody wanted this, it was not its own idea
  asked: boolean
}
interface Playing extends Planned {
  act: Act
  beat: number
  age: number
  left: number
  speed: number
  speaks: boolean
}
interface Aim { key: string; frame: number; body: Body; side: Side; back: boolean }

const [BLEND, LONGEST_BLEND] = [0.2, 0.55]
// Pixels a second a blend may cover
const RUSH = 120
const [TURN, THINNEST] = [0.2, 0.3]
const CALM_REACH = 0.35
const PROMPT = 1.5
const LONGEST_STEP = 0.1
const DEFAULT_HEIGHT = 72

const PAUSES: Record<Posture, ActName> = { up: 'breathe', down: 'lounge', asleep: 'slumber' }
// The next act on the way from one posture to another
const BRIDGES: Record<Posture, Partial<Record<Posture, ActName>>> = {
  up: { down: 'settle', asleep: 'settle' }, down: { up: 'rise', asleep: 'nodOff' }, asleep: { up: 'wake', down: 'wake' },
}
const within = (spans: Act['away'], share: number) => spans?.some(([from, to]) => share >= from && share < to) ?? false

export class Living {
  shown: Shown = { ...UPRIGHT, frame: 0, flip: false, back: false, thin: 1 }
  side: Side = -1
  back = false
  temper: Temper
  height: number
  calm: boolean

  private readonly random: Random
  private readonly chooser: Chooser
  private scene: Scene
  private time = 0
  private posture: Posture = 'up'
  private playing: Playing | null = null
  private queue: Planned[] = []
  private held: ActName | null = null
  // Paused last, so something may happen now
  private rested = false
  private pauseLeft = 0
  private stride: { mode: Mode | 'leap'; round: number } | null = null
  private walked = false
  private heading: Side = 1
  private along = 0
  private begun = 0
  private blend: { key: string; gap: Body; age: number; lasts: number }
  private blink = { next: 1, left: 0 }

  constructor(private soul: Soul, private readonly options: LivingOptions = {}) {
    this.temper = temperOf(soul)
    this.random = seeded(this.temper.seed ^ 0x51f15e)
    this.chooser = new Chooser(this.random)
    this.scene = { place: 'page', ...options.scene }
    this.height = options.height ?? DEFAULT_HEIGHT
    this.calm = options.calm ?? false
    this.blink.next = this.random() * 4
    // Nobody starts on the same breath
    this.pause()
    this.playing!.age = this.random() * this.playing!.beat
    const aim = this.aim()
    this.blend = { key: aim.key, gap: { ...UPRIGHT, wide: 0, tall: 0 }, age: 1, lasts: BLEND }
    this.show(aim, 0)
  }

  get gait(): Gait {
    return gaitOf(this.soul.form, this.temper.habit.gait)
  }
  get act(): ActName | null {
    return this.stride ? null : (this.playing?.name ?? null)
  }
  // In the middle of something it was asked for
  get busy() {
    return this.queue.some(({ asked }) => asked) || (this.playing?.asked ?? false)
  }
  // Where the act wants to be, for those who walk
  get goal(): Goal | null {
    return this.stride ? null : (this.playing?.act.goes ?? null)
  }
  get asleep() {
    return this.posture === 'asleep'
  }

  be(soul: Partial<Soul>) {
    const next = { ...this.soul, ...soul }
    if (Object.keys(next).every((key) => next[key as keyof Soul] === this.soul[key as keyof Soul])) return
    this.soul = next
    this.temper = temperOf(next)
  }

  set(scene: Partial<Scene>) {
    this.scene = { ...this.scene, ...scene }
  }

  face(side: Side, back = false) {
    this.side = side
    this.back = back
  }

  react(kind: Reactions) {
    const plain = this.calm || this.scene.place === 'battle'
    if (isUrgent(kind)) {
      this.posture = 'up'
      this.playing = null
    }
    const witnessed = this.calm ? null : witnessOf(kind, this.temper.nature)
    this.perform(...(witnessed ?? (plain ? plainReactionOf(kind) : reactionOf(kind, this.temper.nature, this.soul.rank ?? 1))))
  }

  // One after the other, in place of whatever it was doing
  perform(...names: ActName[]) {
    this.queue = names.map((name) => ({ name, asked: true }))
    if (!this.playing?.act.firm) this.playing = null
  }

  // Goes on until something else is held. Cut comes without getting up first
  hold(name: ActName | null, cut = false) {
    if (name === this.held) return
    this.held = name
    if (cut) {
      this.queue = []
      this.posture = (name && actOf(name).posture) ?? 'up'
      this.playing = null
    } else if (!this.busy) this.playing = null
  }

  // On its feet and free to leave. Gets up if it is not
  mayWalk(): boolean {
    if (this.busy) return false
    if (this.posture === 'up') return true
    this.begin(BRIDGES[this.posture].up!, true)
    return false
  }

  // Tells how far it went since the last step
  travel(distance: number, mode: Mode = 'walk') {
    if (this.stride?.mode !== mode) {
      this.begun++
      this.stride = { mode, round: this.stride?.round ?? this.random() }
    }
    this.playing = null
    this.posture = 'up'
    this.walked = true
    this.stride.round += distance / strideOf(this.gait, mode, this.height)
  }

  // On its way through the air, share runs from 0 to 1. Height and way are up to the scene
  leap(share: number) {
    if (this.stride?.mode !== 'leap') this.begun++
    this.stride = { mode: 'leap', round: share }
    this.playing = null
    this.posture = 'up'
    this.walked = true
  }

  step(dt: number): Shown {
    const passed = Math.min(LONGEST_STEP, Math.max(0, dt))
    this.time += passed
    if (this.stride && !this.walked) this.arrive()
    this.walked = false
    if (!this.stride) this.advance(passed)
    this.show(this.aim(), passed)
    return this.shown
  }

  private arrive() {
    this.stride = null
    this.rested = false
    this.begun++
  }

  private advance(dt: number) {
    if (!this.playing) this.next()
    const now = this.playing!
    const before = now.age / now.beat
    const moved = now.act.strides && this.forward(now.act, before)
    now.age += dt * now.speed
    this.tell(now, before, now.age / now.beat)
    if (now.act.strides) this.stepAlong(this.forward(now.act, clamp(now.age / now.beat)) - (moved || 0))
    if (this.isPause(now.name) && !this.held && !this.queue.length && (this.pauseLeft -= dt) <= 0) return this.next()
    if (now.age < now.beat) return
    if (--now.left > 0) {
      now.age %= now.beat
      this.begun++
      return
    }
    this.posture = now.act.to ?? now.act.posture ?? 'up'
    this.next()
  }

  private isPause = (name: ActName) => name === PAUSES[this.posture]

  private next() {
    const wanted = this.queue.shift()
    if (wanted) return this.approach(wanted.name, wanted.asked)
    if (this.held) return this.approach(this.held, false)
    if (!this.rested) return this.pause()
    this.rested = false
    const name = this.chooser.pick(this.chances(), this.time)
    if (name) this.approach(name, false)
    else this.pause()
  }

  private chances(): Weights {
    const all = weigh(this.soul, this.temper, this.scene)
    if (!this.calm) return all
    return Object.fromEntries(Object.entries(all).filter(([name]) => actOf(name as ActName).calm))
  }

  private pause() {
    const { energy, patience } = this.temper
    const [shortest, longest] = [0.9 + (1 - energy) * 2, 2.4 + (1 - energy) * 5.5]
    const hurry = this.scene.place === 'battle' ? 0.5 : this.posture === 'asleep' ? 3 : 1
    this.rested = true
    this.pauseLeft = (shortest + (longest - shortest) * this.random() ** 2) * patience * hurry
    this.begin(PAUSES[this.posture], false)
  }

  // Lies down before it sleeps, wakes up before it runs
  private approach(name: ActName, asked: boolean) {
    const bridge = BRIDGES[this.posture][actOf(name).posture ?? 'up']
    if (!bridge) return this.begin(name, asked)
    if (asked || name !== this.held) this.queue.unshift({ name, asked })
    this.begin(bridge, asked)
  }

  private begin(name: ActName, asked: boolean) {
    const act = actOf(name)
    const { tempo, talkative } = this.temper
    const [fewest, most] = act.beats ?? [1, 1]
    const chance = act.call?.chance ?? 0
    if (asked) this.chooser.note(name, this.time)
    this.playing = {
      name, act, asked, beat: beatOf(act), age: 0,
      left: fewest + Math.floor(this.random() * (most - fewest + 1)),
      speed: tempo * (0.94 + this.random() * 0.12) * (asked && act.to ? PROMPT : 1) * (this.calm ? 0.8 : 1),
      speaks: chance >= 1 || (chance > 0 && this.random() < chance * talkative),
    }
    this.begun++
  }

  // Sounds and signs that fell into this step
  private tell(now: Playing, before: number, after: number) {
    const passed = (at: number) => at >= before && at < after
    if (now.speaks && passed(now.act.call!.at ?? 0)) {
      now.speaks = false
      this.options.onCall?.(now.act.call!.call)
    }
    if (now.act.sign && this.options.onSign) for (const at of now.act.sign.at) if (passed(at)) this.options.onSign(now.act.sign.sign, this)
  }

  private get reach() {
    return this.temper.reach * (this.calm ? CALM_REACH : 1)
  }
  private forward = ({ dx }: Act, share: number) => (dx ? dx(share) * this.reach : 0)
  private stepAlong(distance: number) {
    if (Math.abs(distance) < 0.05) return
    this.heading = distance > 0 ? 1 : -1
    this.along += Math.abs(distance) / strideOf(this.gait, 'run', this.height)
  }

  // Those who glide never quite land
  private get hover() {
    return this.gait === 'glide' && this.posture === 'up' ? (1 + Math.sin(this.time * 1.8 + this.temper.seed)) * 1.6 : 0
  }

  private aim(): Aim {
    return this.stride ? this.striding(this.stride) : this.acting(this.playing!)
  }

  private striding({ mode, round }: { mode: Mode | 'leap'; round: number }): Aim {
    const phase = mode === 'fly' ? (this.time * WINGBEATS) % 1 : mode === 'leap' ? round : phaseOf(this.gait, round, mode)
    const body = mode === 'leap' ? leapBody(round) : strideBody(this.gait, mode, phase, this.height, this.time)
    const frame = mode === 'leap' ? leapFrame(round) : strideFrame(mode, phase)
    const quiet = this.calm ? { ...body, lift: body.lift * CALM_REACH } : body
    return { key: `${this.begun}|${this.side}`, frame, body: { ...quiet, lean: quiet.lean * this.side }, side: this.side, back: this.back }
  }

  private acting(now: Playing): Aim {
    const { act } = now
    const share = clamp(now.age / now.beat)
    const [away, behind] = [within(act.away, share), within(act.behind, share)]
    const side = (act.strides ? this.side * this.heading : away ? -this.side : this.side) as Side
    const back = behind ? !this.back : this.back && !away
    const at = (curve?: Curve) => (curve ? curve(share) * this.reach : 0)
    const [squash, grow] = [at(act.squash), at(act.grow)]
    const still = this.calm ? 0 : 1
    const body = {
      dx: at(act.dx) * this.side * still, lift: (at(act.lift) + this.hover) * still, lean: at(act.lean) * side,
      wide: (1 + grow) * (1 - squash * 0.6), tall: (1 + grow) * (1 + squash),
    }
    const pacing = act.strides && !this.calm
    const frame = pacing ? strideFrame('walk', phaseOf(this.gait, this.along)) : frameAt(act, now.age)
    return { key: `${this.begun}|${this.side}|${side}|${back}`, frame, body, side, back }
  }

  private show(aim: Aim, dt: number) {
    const body = this.blended(aim, dt)
    const flip = aim.back ? aim.side < 0 : aim.side > 0
    const turned = this.turned(flip, aim.back, dt)
    this.shown = { ...body, ...turned, frame: this.blinking(aim.frame, dt) }
  }

  private blended({ key, body }: Aim, dt: number): Body {
    if (key !== this.blend.key) {
      const gap = gapBetween(this.shown, body)
      this.blend = { key, gap, age: 0, lasts: clamp(Math.max(Math.abs(gap.dx), Math.abs(gap.lift)) / RUSH, BLEND, LONGEST_BLEND) }
    }
    const { gap, lasts } = this.blend
    this.blend.age += dt
    const left = 1 - ease(this.blend.age / lasts)
    if (left <= 0) return body
    const mixed = { ...body }
    for (const part of BODY_KEYS) mixed[part] += gap[part] * left
    return mixed
  }

  // Thin in the middle of a turn, like a card
  private turned(flip: boolean, back: boolean, dt: number): Pick<Shown, 'flip' | 'back' | 'thin'> {
    const { shown } = this
    if (this.calm || dt === 0) return { flip, back, thin: 1 }
    const change = (dt / TURN) * 2 * (1 - THINNEST)
    if (shown.flip === flip && shown.back === back) return { flip, back, thin: Math.min(1, shown.thin + change) }
    const thin = shown.thin - change
    return thin > THINNEST ? { flip: shown.flip, back: shown.back, thin } : { flip, back, thin: THINNEST }
  }

  private blinking(frame: number, dt: number): number {
    const { blink } = this
    blink.next -= dt
    blink.left -= dt
    if (blink.next <= 0) {
      const again = this.random() < 0.18
      blink.left = this.temper.nature === 'sleepy' ? 0.26 : 0.12
      blink.next = again ? 0.32 : 1.8 + this.random() * 4.6
    }
    return blink.left > 0 && frame <= F.idle[5] ? F.blink : frame
  }
}
