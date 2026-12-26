import type { CornerId, CoveSpotView, CreatureView, NatureId, SpeciesView, TideId } from '@hollowtide/contracts'
import type { Ctx } from '../../hub/scene/canvas'
import type { SceneData } from '../../hub/scene/data'
import { habitOf } from '../../hub/crew/habits'
import type { Land } from '../../../life/ground'
import { Pack, type Spot, type World } from '../../../life/pack'
import { seeded, seedOf } from '../../../life/random'
import type { Reactions } from '../../../life/reactions'
import { HAUNTS, HEARTH, LANDMARKS, SHELF, SIGNS, SPOTS, STALL, STALL_SOLID, START, STRANDED, type Place } from '../coveMap'
import { boxAround, boxesOf, boxOf, boxOfBody } from '../boxes'
import { groundOf, isFree, nearestFree, viewLimits, type Ground } from '../ground'
import type { Point, Surface } from '../land'
import { Paths } from '../paths'
import { hitTarget, pickTarget, PULL, type Target, type TargetKind } from '../targets'
import { Camera, lensFor, type Attention } from './camera'
import { Cat, Crabs, Flutters, SeaFolk, ShoreGulls } from './critters'
import { beingOf, enliven, spotOf, strangerOf, type Being, type CoveFamiliar } from './familiar'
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
// Half a creature, so none is cut in two
const EDGE = 34
const FLAMES = boxAround(HEARTH.x - 13, HEARTH.y - 31, 26, 26, HEARTH.y)
// Where the prompt hangs, over the head of each kind
const TALL: Partial<Record<TargetKind, number>> = { familiar: 84, stranger: 84, spot: 58, landmark: 58, stall: 104 }
const LEAVES = 7
const NATURES: readonly NatureId[] = ['playful', 'shy', 'sleepy']
const NOBODY: Heading = { x: 0, y: 0 }
const PLACES = HAUNTS.map(spotOf)
const STANDS_STILL = 4
const isStranger = ({ id }: { id: string }) => id.startsWith('stranger:')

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
  private land!: Land
  private spots: readonly Spot[] = []
  private readonly pack = new Pack<CoveFamiliar>()
  private leaving = 0
  // Stays, even if the news of it come late
  private chosen: string | null = null
  private names = new Map<string, string>()
  private manners = new Map<string, NatureId>()
  private time = 0
  private target: Target | null = null
  private called: string | null = null
  private attended: string | null = null
  // Whoever the open text is about, and what it hides of the picture
  private actor: string | null = null
  private covered = 0
  private holds: string | null = null
  private goal: { x: number; y: number; age: number } | null = null
  private invitation = 0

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
    this.tread(this.ground)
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
      this.tread(groundOf(open, market ? [STALL_SOLID] : []))
      ;[this.walker.x, this.walker.y] = nearestFree(this.ground, ...this.walker.at)
    }
    for (const one of this.pack.members) one.living.set({ hour: state.hour })
    this.light()
    const morning = state.landmarks.length > 0
    if (!before || open.join() !== before.corners.filter((corner) => corner.open).map(({ id }) => id).join() || morning !== before.landmarks.length > 0) this.settle(open, morning)
    if (!before || state.tide !== before.tide) {
      const kit = { ...this.tools, isFree: (x: number, y: number) => isFree(this.ground, x, y), reach: [this.ground.left, this.ground.right] as const }
      this.tide = state.tide && tideScene(state.tide, kit)
    }
  }

  // Where everybody may go from now on
  private tread(ground: Ground) {
    const paths = new Paths(ground)
    this.ground = ground
    this.land = { solids: ground.solids, isFree: (x, y) => isFree(ground, x, y), near: (x, y) => nearestFree(ground, x, y), route: (from, to) => paths.route(from, to) }
    this.spots = PLACES.filter(({ x, y }) => isFree(ground, x, y))
  }

  private settle(open: readonly CornerId[], morning: boolean) {
    this.bottle = new Bottle(this.tools, morning)
    this.living = [
      this.fire, this.cat, this.bottle, this.oddities, new Crabs(this.tools), new ShoreGulls(this.tools, open), new SingingShells(this.tools), new Crystals(this.tools),
      ...(open.includes('grove') ? [new Flutters(this.tools), new StoneRing(this.tools)] : []), ...(open.includes('jetty') ? [this.seaFolk] : []),
    ]
  }

  private get familiars() { return this.pack.members.filter((one) => !isStranger(one)) }
  private get strangers() { return this.pack.members.filter(isStranger) }
  private panOf = (x: number) => Math.max(-1, Math.min(1, ((x - this.camera.left) / this.camera.lens.width) * 2 - 1))
  private readonly dress = (beings: readonly Being[]) => Promise.all(beings.map((being) => this.painter.sheets.load(being).catch(() => undefined)))

  private welcome(being: Being, at: Point): CoveFamiliar {
    const { sheets, bits } = this.painter
    const one = enliven(being, at, { sheets, bits, light: () => this.painter.light, panOf: this.panOf })
    one.living.set({ hour: this.state?.hour })
    this.pack.add(one)
    return one
  }

  // Asleep next to the boat, on the first morning
  sleep() { this.walker.perform('sit') }
  rise() { this.walker.perform('stand') }
  put([x, y]: Point) { [this.walker.x, this.walker.y] = nearestFree(this.ground, x, y) }

  // Everybody who lives here comes to look who it is
  async invite(crew: readonly CreatureView[]) {
    const beings = crew.map(beingOf)
    const turn = ++this.invitation
    await this.dress(beings)
    if (turn !== this.invitation) return
    for (const { id, species } of crew) this.names.set(id, species.name)
    for (const { id, form } of this.familiars) if (!beings.some((being) => being.id === id && being.sprite === form)) this.pack.remove(id)
    beings.forEach((being, place) => {
      const known = this.pack.members.find(({ id }) => id === being.id)
      if (known) return known.be(being.who)
      const met = this.strangers.find(({ id }) => id === `stranger:${crew[place]!.species.id}`)
      if (met) this.pack.remove(met.id)
      if (met && met.id === this.actor) this.actor = being.id
      const [x, y] = met ? [met.x, met.y] : nearestFree(this.ground, this.walker.x + (place % 2 ? -1 : 1) * (70 + place * 34), this.walker.y + ((place * 23) % 50) - 14)
      this.welcome(being, [x, y]).react('greet')
    })
    this.painter.sheets.keep(this.pack.members.map(({ id }) => id))
  }

  // The liveliest runs up, the quietest sleeps, the one between hides
  async strand(options: readonly SpeciesView[]) {
    const bold = [...options].sort((a, b) => habitOf(b.sprite).pep - habitOf(a.sprite).pep).slice(0, NATURES.length)
    const beings = bold.map((species, i) => strangerOf(species, NATURES[i]!))
    await this.dress(beings)
    if (this.strangers.length || this.leaving) return
    this.actor = beings[0]?.id ?? null
    beings.forEach((being, i) => {
      const haunt = STRANDED[i]!
      this.names.set(being.id, bold[i]!.name)
      this.manners.set(being.id, NATURES[i]!)
      const one = this.welcome(being, [haunt.x, haunt.y])
      if (haunt.stays) one.visit(this.land, spotOf(haunt))
    })
  }

  mannerOf = (id: string): NatureId => this.manners.get(id) ?? 'curious'

  // The other two go to find their own way
  part(chosen: string) {
    this.leaving = LEAVES
    this.chosen = this.actor = chosen
    this.strangers.forEach((one, i) => {
      if (one.id === chosen) return one.react('loved')
      one.visit(this.land, { id: `away ${i}`, x: 1690, y: 336 + i * 24, acts: ['look'], stays: true })
      one.mode = 'run'
    })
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
      ...landmarks.flatMap(({ id, name, seen }): Target[] => (LANDMARKS[id] ? [{ id: `landmark:${id}`, kind: 'landmark', name, verb: seen ? 'Look again' : 'Look at', reach: 46, done: seen, ...this.placed(LANDMARKS[id]!) }] : [])),
      ...(alone ? [] : spots.flatMap(({ id, name, searched }): Target[] => (SPOTS[id] ? [{ id: `spot:${id}`, kind: 'spot', name, verb: searched ? 'Search again' : 'Search', reach: 44, done: searched, ...this.placed(SPOTS[id]!) }] : []))),
      ...corners.flatMap(({ id, open }): Target[] => (!open && SIGNS[id] && SIGNS[id]!.x < this.ground.right ? [{ id: `sign:${id}`, kind: 'sign', name: SIGN_NAMES[id], verb: 'Read', reach: 42, ...this.placed(SIGNS[id]!) }] : [])),
      ...(finds.length ? [{ id: 'shelf', kind: 'shelf' as const, name: 'Your shelf', verb: 'Look at', reach: 40, ...this.placed(SHELF) }] : []),
      ...(tide === 'marketDay' ? [{ id: 'stall', kind: 'stall' as const, name: "Oddment's stall", verb: 'Swap at', reach: 60, ...this.placed(STALL) }] : []),
      ...(alone ? [] : this.toys()),
      ...(this.tide?.targets() ?? []),
      ...this.strangers.filter(({ id }) => !this.leaving && id !== this.chosen).map((one) => this.personOf(one, 'stranger')),
      ...this.familiars.map((one) => this.personOf(one, 'familiar')),
    ]
  }

  private placed({ x, y, stand, drawn }: Place) {
    return { x, y, stand, boxes: boxesOf(this.painter.atlas, drawn) }
  }

  private toys(): Target[] {
    const { x, y, z } = this.cat.at
    const { bell, bottle } = LANDMARKS as Record<'bell' | 'bottle', Place>
    return [
      { id: 'toy:cat', kind: 'toy', name: 'A cat', verb: 'Greet', x, y: y + z + 30, stand: [x, y + 24], reach: 36, boxes: [boxOf(this.painter.atlas, { sprite: 'cat', x, y: y + z }, y + 1)] },
      { id: 'toy:fire', kind: 'toy', name: 'The fire', verb: 'Poke', ...HEARTH, stand: [HEARTH.x + 34, HEARTH.y + 6], reach: 34, boxes: [boxOf(this.painter.atlas, { sprite: 'hearth', ...HEARTH }), FLAMES] },
      { id: 'toy:bell', kind: 'toy', name: 'Bell without a rope', verb: 'Knock on', reach: 38, ...this.placed(bell) },
      ...(this.bottle.here ? [{ id: 'toy:bottle', kind: 'toy' as const, name: 'A bottle', verb: 'Open', reach: 34, ...this.placed(bottle), ...BEACHED, stand: [BEACHED.x + 14, BEACHED.y + 12] as const }] : []),
    ]
  }

  private personOf(one: CoveFamiliar, kind: 'familiar' | 'stranger'): Target {
    const { x, y, z, living: { height } } = one
    const side = this.walker.x < x ? -1 : 1
    return { id: `${kind}:${one.id}`, kind, name: this.names.get(one.id) ?? '', verb: kind === 'familiar' ? 'Be with' : 'Meet', x, y, stand: [x + side * BESIDE, y + 3], reach: 52, boxes: [boxOfBody(x, y, z, height)] }
  }

  // What matters most comes first
  listed = () => this.targets().sort((a, b) => PULL[b.kind] - PULL[a.kind])

  private find = (id: string) => this.targets().find((target) => target.id === id) ?? null
  private being = (id: string) => this.pack.members.find((one) => one.id === id) ?? null

  // Walks up to it, then turns to it
  goTo(id: string, arrived: (target: Target) => void) {
    const target = this.find(id)
    if (!target || this.walker.busy) return
    const reached = () => {
      const now = this.find(id) ?? target
      this.walker.look(now.x, now.y)
      this.actor = this.called ?? id
      this.called = null
      arrived(now)
    }
    this.called = target.kind === 'familiar' || target.kind === 'stranger' ? id.slice(id.indexOf(':') + 1) : null
    if (Math.hypot(target.stand[0] - this.walker.x, target.stand[1] - this.walker.y) < 12) return reached()
    const path = this.land.route(this.walker.at, target.stand)
    if (path) this.walker.walk(path, reached)
    else reached()
  }

  walkTo(x: number, y: number) {
    if (this.walker.busy) return
    const path = this.land.route(this.walker.at, [x, y])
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
  // A text lies over this much of the screen, counted from below
  cover(pixels: number) { this.covered = pixels }
  react(id: string, kind: Reactions) { this.being(id)?.react(kind) }
  cheer(id: string, count = 4) {
    const one = this.being(id)
    if (one) for (let i = 0; i < count; i++) this.painter.bits.mark('heart', one.x + (i - 1.5) * 9, one.y - one.living.height - (i % 2) * 8)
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
    this.meet()
    this.moveFamiliars(dt)
    if (!this.calm) for (const life of this.living) life.step(dt, this.guests, this.time)
    this.tide?.step(dt, this.guests, this.time, this.calm)
    this.painter.step(dt, this.guests, this.state!.tideBack, this.calm)
    const heading = this.calm ? 0 : Math.max(-1, Math.min(1, walker.vx / 122))
    this.camera.follow(walker.at, heading, viewLimits(this.ground), this.calm ? 1 : dt, this.attention())
  }

  // Both of them in the picture, and nobody behind the text
  private attention(): Attention {
    const { walker, covered, camera: { lens: { width, height, scale } } } = this
    const clear = height - covered / scale
    const other = this.attended ? this.being(this.attended) : covered ? this.company() : null
    if (!other) return { feet: walker.y, clear }
    const isNear = Math.abs(other.x - walker.x) < width - EDGE * 2
    return { focus: isNear || this.attended ? (other.x + walker.x) / 2 : null, feet: Math.max(walker.y, isNear ? other.y : 0), clear }
  }
  private company = () => (this.actor && this.walker.speed < STANDS_STILL ? this.being(this.actor) ?? this.find(this.actor) : null)

  private meet() {
    const { x, y, speed } = this.walker
    const all = this.pack.members
    this.guests.length = all.length + 1
    this.guests[0] = { x, y, speed, cheerful: false, drifter: true }
    all.forEach((one, i) => {
      const old = this.guests[i + 1]
      const moved = old ? Math.hypot(one.x - old.x, one.y - old.y) / SLICE : 0
      this.guests[i + 1] = { x: one.x, y: one.y, speed: moved, cheerful: one.cheerful, drifter: false }
    })
  }

  private moveFamiliars(dt: number) {
    const { x, y, side, speed } = this.walker
    const wonder = this.tide?.wonder()
    const world: World = { land: this.land, spots: this.spots, wonder: wonder && { x: wonder[0], y: wonder[1] } }
    for (const one of this.pack.members) {
      one.held = one.id === this.attended || one.id === this.called
      one.living.calm = this.calm
    }
    this.pack.step(dt, world, { x, y, side, speed, moving: speed > STANDS_STILL })
    if (this.leaving && (this.leaving -= dt) <= 0) {
      this.leaving = 0
      for (const { id, x, y } of this.strangers.filter(({ id }) => id !== this.chosen)) {
        this.painter.bits.mark('puff', x, y - 30)
        this.pack.remove(id)
      }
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
    const { camera, time, walker, living, seaFolk, oddities, tide, holds, goal, state } = this
    this.painter.draw(this.ctx, {
      camera, time, walker, familiars: this.pack.members, living, seaFolk, oddities, tide, holds, goal,
      market: state!.tide === 'marketDay', tideBack: state!.tideBack, finds: state!.finds, searched: new Set(state!.spots.filter(({ searched }) => searched).map(({ id }) => id)),
    })
  }
}
