import type { CornerId, CoveSpotView, CreatureView, NatureId, SpeciesView, TideId } from '@hollowtide/contracts'
import type { Ctx } from '../../hub/scene/canvas'
import type { SceneData } from '../../hub/scene/data'
import { habitOf } from '../../hub/crew/habits'
import { seeded, seedOf } from '../../hub/scene/random'
import { HAUNTS, HEARTH, LANDMARKS, SHELF, SIGNS, SPOTS, STALL, STALL_SOLID, START, STRANDED } from '../coveMap'
import { groundOf, isFree, nearestFree, viewLimits, type Ground } from '../ground'
import type { Point, Surface } from '../land'
import { Paths } from '../paths'
import { hitTarget, pickTarget, PULL, type Target, type TargetKind } from '../targets'
import { Camera, lensFor } from './camera'
import { Cat, Crabs, Flutters, SeaFolk, ShoreGulls } from './critters'
import { beingOf, HarbourFamiliar, strangerOf, type CoveFamiliar, type CoveWorld, type Reaction } from './familiar'
import type { Guest, Living, Sound, Tools } from './living'
import { Painter } from './painter'
import { hourOf, tideScene, type TideScene } from './tides'
import { Walker, type Heading } from './walker'
import { SIGN_NAMES } from '../words'
import { BEACHED, Bottle, Campfire, Crystals, Oddities, SingingShells, StoneRing } from './wonders'

export interface Corner { id: CornerId; open: boolean; opensWith: string | null }
export interface LandmarkMark { id: string; name: string; seen: boolean }
// What the server knows about the place
export interface CoveState {
  corners: readonly Corner[]
  spots: readonly CoveSpotView[]
  finds: readonly string[]
  tide: TideId | null
  tideBack: boolean
  hour: number
  // Nobody has chosen you yet, so nothing else matters
  alone: boolean
  // Things to look at on the first morning, otherwise empty
  landmarks: readonly LandmarkMark[]
}
export interface StageEvents {
  sound: Sound
  say: (text: string) => void
  onStep: (surface: Surface) => void
  onTarget: (target: Target | null) => void
}

const [LONGEST, SLICE] = [0.12, 1 / 60]
const BESIDE = 54
// Where the prompt hangs, over the head of each kind
const TALL: Partial<Record<TargetKind, number>> = { familiar: 84, stranger: 84, spot: 58, landmark: 58, stall: 104 }
const TRAIL = 90
const LEAVES = 7
const NATURES: readonly NatureId[] = ['playful', 'shy', 'sleepy']
const NOBODY: Heading = { x: 0, y: 0 }

// The Cove itself: who is where, and what they do
export class CoveStage {
  readonly camera = new Camera()
  readonly walker: Walker
  held: Heading = NOBODY
  calm = false
  private readonly ctx: Ctx
  private readonly painter: Painter
  private readonly random = seeded(seedOf(new Date().toDateString()) + new Date().getMinutes())
  private readonly tools: Tools
  private readonly guests: Guest[] = []
  private readonly fire: Campfire
  private readonly seaFolk: SeaFolk
  private readonly oddities: Oddities
  private readonly cat: Cat
  private bottle: Bottle
  private living: readonly Living[] = []
  private tide: TideScene | null = null
  private state: CoveState | null = null
  private ground: Ground = groundOf(['shore'])
  private paths: Paths = new Paths(this.ground)
  private familiars: CoveFamiliar[] = []
  private strangers: CoveFamiliar[] = []
  private leaving = 0
  private names = new Map<string, string>()
  private manners = new Map<string, NatureId>()
  private trail: Point[] = [START]
  private time = 0
  private still = 0
  private target: Target | null = null
  private called: string | null = null
  private attended: string | null = null
  private holds: string | null = null
  private goal: { x: number; y: number; age: number } | null = null
  private invited = ''

  constructor(private readonly canvas: HTMLCanvasElement, data: SceneData, private readonly events: StageEvents) {
    this.ctx = canvas.getContext('2d')!
    this.painter = new Painter(data, this.random, events.sound)
    this.walker = new Walker(...START, (surface) => this.stepped(surface))
    this.tools = { atlas: this.painter.atlas, bits: this.painter.bits, floor: this.painter.floor, sound: events.sound, say: events.say, random: this.random, light: () => this.painter.light }
    this.fire = new Campfire(this.tools)
    this.seaFolk = new SeaFolk(this.tools)
    this.oddities = new Oddities(this.tools)
    this.cat = new Cat(this.tools)
    this.bottle = new Bottle(this.tools, false)
  }

  get ready() { return this.state !== null && this.camera.lens.width > 1 }
  get scale() { return this.camera.lens.scale }

  frame(width: number, height: number, ratio: number) {
    const lens = lensFor(width, height, ratio)
    this.camera.frame(lens)
    this.canvas.style.width = `${lens.width * lens.scale}px`
    if (this.canvas.width !== lens.width || this.canvas.height !== lens.height) {
      this.canvas.width = lens.width
      this.canvas.height = lens.height
      this.ctx.imageSmoothingEnabled = false
    }
    this.light()
  }

  private light() {
    if (this.ready) this.painter.dress(this.camera.lens, hourOf(this.state!.tide, this.state!.hour), this.ground.open)
  }

  set(state: CoveState) {
    const before = this.state
    this.state = state
    const open = state.corners.filter((corner) => corner.open).map(({ id }) => id)
    const market = state.tide === 'marketDay'
    if (!before || open.join() !== this.ground.open.join() || state.tide !== before.tide) {
      this.ground = groundOf(open, market ? [STALL_SOLID] : [])
      this.paths = new Paths(this.ground)
      ;[this.walker.x, this.walker.y] = nearestFree(this.ground, ...this.walker.at)
    }
    this.light()
    const morning = state.landmarks.length > 0
    if (!before || open.join() !== before.corners.filter((corner) => corner.open).map(({ id }) => id).join() || morning !== before.landmarks.length > 0) this.settle(open, morning)
    if (!before || state.tide !== before.tide) {
      const kit = { ...this.tools, isFree: (x: number, y: number) => isFree(this.ground, x, y), reach: [this.ground.left, this.ground.right] as const }
      this.tide = state.tide && tideScene(state.tide, kit)
    }
  }

  private settle(open: readonly CornerId[], morning: boolean) {
    this.bottle = new Bottle(this.tools, morning)
    this.living = [
      this.fire, this.cat, this.bottle, this.oddities, new Crabs(this.tools), new ShoreGulls(this.tools, open), new SingingShells(this.tools), new Crystals(this.tools),
      ...(open.includes('grove') ? [new Flutters(this.tools), new StoneRing(this.tools)] : []), ...(open.includes('jetty') ? [this.seaFolk] : []),
    ]
  }

  private get kit() { return { sheets: this.painter.sheets, bits: this.painter.bits, light: () => this.painter.light } }
  private load = (sprite: string) => this.painter.sheets.load(sprite).catch(() => undefined)

  // Asleep next to the boat, on the first morning
  sleep() { this.walker.perform('sit') }
  rise() { this.walker.perform('stand') }
  put([x, y]: Point) { [this.walker.x, this.walker.y] = nearestFree(this.ground, x, y) }

  // Everybody who lives here comes to look who it is
  async invite(crew: readonly CreatureView[]) {
    const key = crew.map(({ id, species }) => id + species.sprite).join()
    if (key === this.invited) return
    this.invited = key
    await Promise.all(crew.map(({ species }) => this.load(species.sprite)))
    if (key !== this.invited) return
    this.familiars = crew.map((creature, place) => {
      const known = this.familiars.find(({ id }) => id === creature.id) ?? this.strangers.find(({ id }) => id === `stranger:${creature.species.id}`)
      const [x, y] = known ? [known.at.x, known.at.y] : nearestFree(this.ground, this.walker.x + (place % 2 ? -1 : 1) * (70 + place * 34), this.walker.y + ((place * 23) % 50) - 14)
      this.names.set(creature.id, creature.species.name)
      const familiar = new HarbourFamiliar(beingOf(creature), place, [x, y], this.kit)
      if (!known) familiar.react('greet')
      return familiar
    })
    this.strangers = this.strangers.filter(({ id }) => !crew.some(({ species }) => id === `stranger:${species.id}`))
  }

  // The liveliest runs up, the quietest sleeps, the one between hides
  async strand(options: readonly SpeciesView[]) {
    await Promise.all(options.map(({ sprite }) => this.load(sprite)))
    if (this.strangers.length || this.leaving) return
    const bold = [...options].sort((a, b) => habitOf(b.sprite).pep - habitOf(a.sprite).pep)
    const natures = bold.length > 2 ? NATURES : NATURES.slice(0, bold.length)
    const order = [bold[0], bold[1], bold[2]].filter((one) => one !== undefined)
    this.strangers = order.map((species, i) => {
      const haunt = STRANDED[i]!
      this.names.set(`stranger:${species.id}`, species.name)
      this.manners.set(`stranger:${species.id}`, natures[i]!)
      const one = new HarbourFamiliar(strangerOf(species, natures[i]!), i, [haunt.x, haunt.y], this.kit)
      if (haunt.stays) one.setInterest(haunt)
      return one
    })
  }

  mannerOf = (id: string): NatureId => this.manners.get(id) ?? 'curious'

  // The other two go to find their own way
  part(chosen: string) {
    this.leaving = LEAVES
    this.strangers.forEach((one, i) => one.setInterest(one.id === chosen ? null : { id: 'away', x: 1690, y: 336 + i * 24, likes: [], does: 'look', stays: true }))
  }

  private stepped(surface: Surface) {
    const { x, y } = this.walker
    this.painter.print(x, y)
    if (surface === 'water') this.painter.floor.ripple(x, y, 0.7)
    this.events.onStep(surface)
  }

  targets(): Target[] {
    if (!this.state) return []
    const { corners, spots, landmarks, finds, tide, alone } = this.state
    return [
      ...landmarks.flatMap(({ id, name, seen }): Target[] => (LANDMARKS[id] ? [{ id: `landmark:${id}`, kind: 'landmark', name, verb: seen ? 'Look again' : 'Look at', reach: 46, done: seen, ...LANDMARKS[id]! }] : [])),
      ...(alone ? [] : spots.flatMap(({ id, name, searched }): Target[] => (SPOTS[id] ? [{ id: `spot:${id}`, kind: 'spot', name, verb: searched ? 'Search again' : 'Search', reach: 44, done: searched, ...SPOTS[id]! }] : []))),
      ...corners.flatMap(({ id, open }): Target[] => (!open && SIGNS[id] && SIGNS[id]!.x < this.ground.right ? [{ id: `sign:${id}`, kind: 'sign', name: SIGN_NAMES[id], verb: 'Read', reach: 42, ...SIGNS[id]! }] : [])),
      ...(finds.length ? [{ id: 'shelf', kind: 'shelf' as const, name: 'Your shelf', verb: 'Look at', reach: 40, ...SHELF }] : []),
      ...(tide === 'marketDay' ? [{ id: 'stall', kind: 'stall' as const, name: "Oddment's stall", verb: 'Swap at', reach: 60, ...STALL }] : []),
      ...(alone ? [] : this.toys()),
      ...(this.tide?.targets() ?? []),
      ...this.strangers.filter(() => !this.leaving).map((one) => this.personOf(one, 'stranger')),
      ...this.familiars.map((one) => this.personOf(one, 'familiar')),
    ]
  }

  private toys(): Target[] {
    const { x, y, z } = this.cat.at
    return [
      { id: 'toy:cat', kind: 'toy', name: 'A cat', verb: 'Greet', x, y: y + z + 30, stand: [x, y + 24], reach: 36 },
      { id: 'toy:fire', kind: 'toy', name: 'The fire', verb: 'Poke', ...HEARTH, stand: [HEARTH.x + 34, HEARTH.y + 6], reach: 34 },
      { id: 'toy:bell', kind: 'toy', name: 'Bell without a rope', verb: 'Knock on', ...LANDMARKS.bell!, reach: 38 },
      ...(this.bottle.here ? [{ id: 'toy:bottle', kind: 'toy' as const, name: 'A bottle', verb: 'Open', ...BEACHED, stand: [BEACHED.x + 14, BEACHED.y + 12] as const, reach: 34 }] : []),
    ]
  }

  private personOf(one: CoveFamiliar, kind: 'familiar' | 'stranger'): Target {
    const { x, y } = one.at
    const side = this.walker.x < x ? -1 : 1
    return { id: `${kind}:${one.id}`, kind, name: this.names.get(one.id) ?? '', verb: kind === 'familiar' ? 'Be with' : 'Meet', x, y, stand: [x + side * BESIDE, y + 3], reach: 52 }
  }

  // What matters most comes first
  listed = () => this.targets().sort((a, b) => PULL[b.kind] - PULL[a.kind])

  private find = (id: string) => this.targets().find((target) => target.id === id) ?? null
  private being = (id: string) => [...this.familiars, ...this.strangers].find((one) => one.id === id) ?? null

  // Walks up to it, then turns to it
  goTo(id: string, arrived: (target: Target) => void) {
    const target = this.find(id)
    if (!target || this.walker.busy) return
    const reached = () => {
      const now = this.find(id) ?? target
      this.walker.look(now.x, now.y)
      this.called = null
      arrived(now)
    }
    this.called = target.kind === 'familiar' || target.kind === 'stranger' ? id.slice(id.indexOf(':') + 1) : null
    if (Math.hypot(target.stand[0] - this.walker.x, target.stand[1] - this.walker.y) < 12) return reached()
    const path = this.paths.route(this.walker.at, target.stand)
    if (path) this.walker.walk(path, reached)
    else reached()
  }

  walkTo(x: number, y: number) {
    if (this.walker.busy) return
    const path = this.paths.route(this.walker.at, [x, y])
    if (!path) return
    this.called = null
    this.walker.walk(path)
    const [gx, gy] = path.at(-1)!
    this.goal = { x: gx, y: gy, age: 0 }
  }

  // What lies under a finger, in page pixels
  under(screenX: number, screenY: number): Target | null {
    return hitTarget(this.targets(), this.camera.toWorld(screenX, screenY))
  }

  // Things the server need not know about
  toy(id: string) {
    if (id === 'toy:cat') this.cat.greet()
    else if (id === 'toy:fire') this.fire.poke()
    else if (id === 'toy:bottle') this.bottle.open()
    else if (id === 'toy:bell') {
      this.events.sound('barrier', { pitch: 0.6 })
      this.events.say('Tunk. A bell without a rope still has opinions.')
    } else this.tide?.act(id)
  }

  attend(id: string | null) { this.attended = id }
  react(id: string, kind: Reaction) { this.being(id)?.react(kind) }
  cheer(id: string, count = 4) {
    const one = this.being(id)
    if (one) for (let i = 0; i < count; i++) this.painter.bits.mark('heart', one.at.x + (i - 1.5) * 9, one.at.y - one.height - (i % 2) * 8)
  }
  hold(find: string | null) {
    this.holds = find
    if (!find) return
    this.walker.perform('hold')
    for (let i = 0; i < 9; i++) this.painter.bits.mark('gleam', this.walker.x + Math.cos(i * 0.7) * 26, this.walker.y - 80 + Math.sin(i * 0.7) * 18)
  }

  // Over the head of a thing or a creature
  screenOf(id: string): Point | null {
    const target = this.find(id)
    if (!target) return null
    const tall = TALL[target.kind] ?? 46
    return this.camera.toScreen(target.x, target.y - tall)
  }

  step(seconds: number) {
    if (!this.ready) return
    const total = Math.min(LONGEST, seconds)
    const parts = Math.max(1, Math.ceil(total / SLICE - 0.01))
    for (let i = 0; i < parts; i++) this.advance(total / parts)
    this.choose()
  }

  private advance(dt: number) {
    const { walker } = this
    if (!this.calm) this.time += dt
    if (this.goal && (this.goal.age += dt) > 0.7) this.goal = null
    walker.step(dt, this.ground, this.held)
    if (!walker.walking) this.called = null
    this.still = walker.speed < 4 ? this.still + dt : 0
    this.follow()
    this.meet()
    this.moveFamiliars(dt)
    if (!this.calm) {
      for (const life of this.living) life.step(dt, this.guests, this.time)
      this.tide?.step(dt, this.guests, this.time)
    }
    this.painter.step(this.calm ? 0 : dt, this.guests, this.state!.tideBack)
    const heading = this.calm ? 0 : Math.max(-1, Math.min(1, walker.vx / 122))
    const focus = this.attended ? (this.being(this.attended)?.at.x ?? null) : null
    this.camera.follow(walker.at, heading, viewLimits(this.ground), this.calm ? 1 : dt, focus === null ? null : (focus + walker.x) / 2)
  }

  private follow() {
    const [last] = this.trail
    if (last && Math.hypot(last[0] - this.walker.x, last[1] - this.walker.y) < 5) return
    this.trail.unshift(this.walker.at)
    if (this.trail.length > TRAIL) this.trail.pop()
  }

  private meet() {
    const { x, y, speed } = this.walker
    const all = [...this.familiars, ...this.strangers]
    this.guests.length = all.length + 1
    this.guests[0] = { x, y, speed, cheerful: false, drifter: true }
    all.forEach((one, i) => {
      const old = this.guests[i + 1]
      const moved = old ? Math.hypot(one.at.x - old.x, one.at.y - old.y) / SLICE : 0
      this.guests[i + 1] = { x: one.at.x, y: one.at.y, speed: moved, cheerful: one.cheerful, drifter: false }
    })
  }

  private moveFamiliars(dt: number) {
    const { walker, familiars, strangers } = this
    const world: CoveWorld = {
      time: this.time, night: this.painter.light.night > 0.5, drifter: { x: walker.x, y: walker.y, speed: walker.speed, still: this.still, side: walker.side }, trail: this.trail,
      haunts: HAUNTS, others: strangers.length ? [...familiars, ...strangers] : familiars, wonder: this.tide?.wonder() ?? null,
      route: (from, to) => this.paths.route(from, to), isFree: (x, y) => isFree(this.ground, x, y),
    }
    for (const one of world.others) {
      one.held = one.id === this.attended || one.id === this.called
      one.update(dt, world)
    }
    if (this.leaving && (this.leaving -= dt) <= 0) {
      this.leaving = 0
      for (const { at } of this.strangers) this.painter.bits.mark('puff', at.x, at.y - 30)
      this.strangers = []
    }
  }

  private choose() {
    const next = this.attended || this.walker.busy ? null : pickTarget(this.targets(), this.walker.at, this.walker.side, this.target?.id)
    const same = next?.id === this.target?.id && next?.verb === this.target?.verb
    this.target = next
    if (!same) this.events.onTarget(next)
  }

  draw() {
    if (!this.ready) return
    const { camera, time, walker, familiars, strangers, living, seaFolk, oddities, tide, holds, goal, state } = this
    this.painter.draw(this.ctx, {
      camera, time, walker, familiars: strangers.length ? [...familiars, ...strangers] : familiars, living, seaFolk, oddities, tide, holds, goal,
      market: state!.tide === 'marketDay', tideBack: state!.tideBack, finds: state!.finds, searched: new Set(state!.spots.filter(({ searched }) => searched).map(({ id }) => id)),
    })
  }
}
