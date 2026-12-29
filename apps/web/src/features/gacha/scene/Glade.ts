import type { EncounterView, Touch } from '@hollowtide/contracts'
import { loadArt, type Art } from '../../../stage/art'
import { clamp, during, glide, makeSheet, seeded, type Ctx, type RGB, type Sheet, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import { seenThrough, type Shot } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import type { Playing } from '../approach/Playing'
import { meadowOf, shotOf } from '../join/booth'
import { JoinScene } from '../join/JoinScene'
import type { JoinScript } from '../join/joinScript'
import { PART, wordsAfter } from '../join/partScript'
import { CLOSER, type Seen } from '../approach/ringStage'
import { quietAt, type Act, type Director } from '../show/Director'
import { beatAt, HOLDS_FROM, LAID, thoughtAt } from '../show/deciding'
import { BREATH, closeUpOf, gradeOf, isGreatest, momentAt, type Grade } from '../show/script'
import { Bait, LANDS, LOST } from './Bait'
import { Company, trustIn, type Guest } from './Company'
import { drawLand, drawSky } from './drawFar'
import { Fireflies } from './Fireflies'
import { Grass } from './Grass'
import { Hangings } from './Hangings'
import { Iris } from './Iris'
import { FEET, layoutFor, SEAT, sizeOf, type Layout } from './layout'
import { mannerFor } from './manners'
import { drifted, moodOf, veilOf, verseMood, type Mood } from './mood'
import { drawAurora, drawMirror } from './Night'
import { drawHint } from './Omens'
import { partingOf, TO_HARBOUR } from './partings'
import { Prints } from './Prints'
import { drawRays } from './Rays'
import { Shafts } from './Shafts'
import { soloOf } from './solos'
import { Spiral, type Carving } from './Spiral'
import { Stir } from './Stir'
import { dimmed, lifted, tierLight } from './tierLight'
import { Vista } from './Vista'
import { Watchers } from './Watchers'
import type { HollowScene } from './hollow'
import { HOLLOW } from './ways'

const RUSTLE = 150
const CALLING: RGB = [84, 150, 133]
// From the landing to the last chord
const CHORDS: Partial<Record<Grade, number>> = { 5: 3, 6: 4.3 }
const WATER = 13
// How far its prints reach into the grass
const FAR = 170
const TAKES_NOTICE = 0.5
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
// From far outside to right around its light
const [WIDE_OPEN, OPENED] = [150, 260]
const SNUG = -8
const ARRIVED = 0.012
const FAR_RING = 118
const WARMTH: RGB = [96, 70, 30]
// The grass inside the hollow, around the feet of the tree
const INSIDE = { left: 72, up: 72, wide: 144, high: 88 }

type Area = [x: number, y: number, width: number, height: number]

const guestOf = ({ id, nature, species: { sprite, role, tier, elements } }: EncounterView): Guest => ({ id, sprite, role, tier, elements, nature })

// Paints what the director says, second by second
export class Glade implements HollowScene {
  private readonly random = seeded(Date.now())
  private readonly grass: Grass
  private readonly hangings: Hangings
  private readonly spiral: Spiral
  private readonly shafts = new Shafts()
  private readonly flies = new Fireflies(this.random)
  private readonly watchers = new Watchers(this.random)
  private readonly stir = new Stir(this.random)
  private readonly bait = new Bait()
  private readonly prints = new Prints()
  private readonly company = new Company((guest, grade) => this.onLand(guest, grade))
  private readonly iris = new Iris()
  // How far the dark is away, and how dark it is
  private shade = { radius: OPENED, power: 0 }
  // Somebody new has the whole page
  private joining: JoinScene | null = null
  private vista: Vista | null = null
  private near!: Sheet
  private glass!: Sheet
  private view!: View
  private layout!: Layout
  private time = 20
  private act: Act = { kind: 'rest' }
  private t = 0
  private before = -1
  private mood: Mood = moodOf(this.act, 0, null)
  private hosted: Guest | null = null
  private side = 1
  private gaze = 0
  private pointer: Spot | null = null
  // Seconds until the theme ends
  private chord = 0
  // How many rings it has answered, and how long ago
  private heard = 0
  // The game that is being played here, and the one that was
  private rings: Playing | null = null
  private zoom = 1
  private aimed = false
  // Whose light it is, until the next tier has been told
  private ruler: Guest | undefined

  static open = async (director: Director) => new Glade(await loadArt('glade'), director)

  constructor(private readonly art: Art, private readonly director: Director) {
    this.grass = new Grass(art)
    this.hangings = new Hangings(art)
    this.spiral = new Spiral(art)
  }

  get busy() {
    const { act, t } = this
    return (act.kind !== 'rest' && !(act.kind === 'answer' && t >= quietAt(act))) || !this.aimed || this.shade.power > 0.02
  }
  get urgent() { return this.act.kind === 'approach' }

  // Stays until the next guest, so its light can fade
  attend(rings: Playing | null) {
    if (rings) this.rings = rings
  }
  // Where the page sees the light around the guest, once the view has settled
  seen(): Seen | null {
    if (!this.view) return null
    const { x, y } = this.aim
    const { glow } = this.company.middle
    const { act, verdicts } = this.director
    const spot = seenThrough({ zoom: this.closenessAt(trustIn(act, verdicts)), at: [x, y] }, this.view, [x, y])
    return { x: spot.x, y: spot.y, glow: glow * spot.dot }
  }

  private get spot(): Spot {
    return [Math.round(this.view.width / 2), Math.round(this.view.height * (1 - this.layout.floor))]
  }

  look(view: View) {
    this.view = view
    this.layout = layoutFor(view)
    this.near = makeSheet(view.width, view.height)
    this.glass = makeSheet(view.width, view.height)
    const { back, hollow, roots, front, hangings, eyes, pool } = this.layout
    this.grass.look([back, hollow, roots, front])
    this.hangings.look(hangings)
    this.watchers.look(eyes)
    this.flies.look(view)
    this.bait.look([-Math.min(70, view.width * 0.3), view.height * this.layout.floor], pool)
    this.company.look(view.width)
    this.joining?.look(view)
  }

  // Screen pixels, null when the pointer has left
  point(at: Spot | null) {
    if (!at || !this.view) {
      this.pointer = null
      this.watchers.notice(null)
      return
    }
    const [sx, sy] = this.spot
    const [x, y] = [at[0] / this.view.scale - sx, at[1] / this.view.scale - sy]
    if (this.pointer) this.hangings.touch(x, y, x - this.pointer[0])
    if (this.pointer && Math.abs(x - this.pointer[0]) > 1.5) this.grass.part(x, y + 12, Math.min(26, Math.abs(x - this.pointer[0]) * 4))
    this.pointer = [x, y]
    this.watchers.notice(this.pointer)
  }

  // Who stands here, as far as the player knows
  host(guest: EncounterView | null) {
    this.hosted = guest && guestOf(guest)
    if (this.director.act.kind !== 'call' && this.director.act.kind !== 'reveal') this.place()
  }
  private place() {
    const { act } = this.director
    // It has gone ahead already
    if (this.joining) this.company.clear()
    this.company.stand(this.hosted, act.kind === 'answer' && act.result.escaped ? partingOf(act.guest.nature) : TO_HARBOUR)
  }

  private get standing(): Guest | null {
    return this.act.kind === 'call' || this.act.kind === 'reveal' ? null : this.hosted
  }

  private follow() {
    const { act, t, verdicts } = this.director
    if (act !== this.act) {
      this.act = act
      this.before = -1
      this.begin(act)
    }
    this.t = t
    this.company.follow(act, t, verdicts)
    if (verdicts.length > this.heard) this.answerTouch(verdicts.at(-1)!)
    this.heard = verdicts.length
  }

  // The whole glade has seen it
  private answerTouch(verdict: Touch) {
    const [x, y] = [this.company.middle.x, SEAT[1] - FEET]
    if (verdict === 'perfect') {
      this.grass.part(x, y, 190)
      this.hangings.push(0.5)
      this.stir.ripple(x, SEAT[1], 92)
    }
    if (verdict === 'good') this.grass.part(x, y, 80)
    if (verdict === 'startled') {
      this.hangings.push(1.1)
      this.watchers.hide(1.2)
      this.stir.land([x, SEAT[1]], 0.1)
    }
  }

  private begin(act: Act) {
    if (act.kind === 'call' || act.kind === 'reveal') this.rings = null
    if (act.kind === 'call') {
      this.side = this.random() < 0.5 ? -1 : 1
      this.watchers.hide(1.6)
    }
    if (this.joining) this.shade = { radius: 0, power: 1 }
    if (act.kind !== 'reveal') this.place()
    if (act.kind !== 'rest') this.prints.release()
    this.joining = act.kind === 'answer' && act.join ? this.joinWith(act.guest, act.join) : null
    if (act.kind !== 'reveal') return
    this.company.clear()
    this.company.stand(guestOf(act.guest), TO_HARBOUR)
    if (act.guest.trail) this.prints.run([this.side * FAR, 26], [0, -10])
    // Steps in the grass, and nobody there
    else if (act.script.grade >= 4) this.prints.run([-this.side * FAR, 30], [-this.side * 16, -8])
    if (act.script.grade === 6 && !this.vista) void Vista.open().then((vista) => { this.vista = vista }).catch(() => undefined)
  }

  private joinWith(guest: EncounterView, script: JoinScript): JoinScene | null {
    if (script.idea === 'hop') return null
    const scene = new JoinScene(guestOf(guest), script, this.art, this.random)
    scene.look(this.view)
    return scene
  }

  private passed = (at: number) => this.before < at && this.t >= at

  // What happens once, at one moment of the act
  private happen(dt: number) {
    const { act, t } = this
    if (act.kind === 'call') {
      if (act.lure && this.passed(0)) this.stir.scatter(act.lure, [0, this.view.height * this.layout.floor * 0.7], Math.min(150, this.view.width * 0.42))
      this.rustle(clamp((t - (act.lure ? TAKES_NOTICE : 0)) / 0.9, 0, 0.85), dt)
    }
    if (act.kind === 'reveal') this.unfold(act, dt)
    if (act.kind === 'bait' && this.passed(LAID)) this.stir.land(LANDS, 0)
    if (act.kind === 'answer') this.reply(act)
  }

  private unfold({ script, guest }: Extract<Act, { kind: 'reveal' }>, dt: number) {
    const { climb, told, turned, grade, named, entrance } = script
    if (this.t < told) this.rustle(0.85 + (this.t / told) * 0.2, dt)
    else if (this.t < entrance.leap && !this.elsewhere) this.stir.seep(LOOKS[guest.species.elements[0]!].waves.inks, 0.4 + grade * 0.14, dt)
    climb.forEach((at, i) => {
      if (!this.passed(at)) return
      this.stir.spill(this.art.marks('tree', 'spiral')[0]!, tierLight((i + 1) as Guest['tier']))
      this.hangings.push(0.1 + i * 0.05)
    })
    if (this.passed(told) && grade > 1) this.hangings.push(0.7 + grade * 0.25)
    if (this.passed(turned) && grade === 6) this.stir.still()
    if (this.passed(named) && grade > 3) this.watchers.peek()
  }

  private reply({ guest, charm, result, join }: Extract<Act, { kind: 'answer' }>) {
    if (join) {
      if (join.idea !== 'hop' || !this.passed(join.reveal)) return
      this.hangings.push(2.4)
      this.watchers.peek()
      this.stir.celebrate(tierLight(guest.species.tier), charm)
      return
    }
    if (result.escaped) {
      if (this.passed(PART.trail)) this.leaveTrail(guest)
      return
    }
    const manner = mannerFor(guest.id, guest.refusals)
    if (!this.passed(LOST[manner])) return
    if (manner === 'kick') this.stir.splash(this.layout.pool)
    if (manner === 'sneeze') this.stir.sneeze()
    if (manner === 'bite') this.stir.crumbs(charm)
  }

  private leaveTrail({ nature }: EncounterView) {
    const { to } = partingOf(nature)
    const { away, climb } = this.company
    this.prints.run([0, 4], to === 'hollow' ? [0, -16] : [to === 'right' ? away : -away, 4 - climb], true)
  }

  private onLand({ role }: Guest, grade: Grade) {
    this.chord = CHORDS[grade] ?? 0
    const heavy = clamp((grade - 1) / 5 + (role === 'Tanker' ? 0.25 : 0))
    this.grass.part(SEAT[0], SEAT[1] - FEET, 150 + heavy * 200)
    this.stir.land([SEAT[0], SEAT[1] - FEET], heavy)
    this.hangings.push(0.4 + heavy)
  }

  // Something moves through the reeds towards the hollow
  private rustle(share: number, dt: number) {
    if (share > 1.05) return
    const x = this.side * RUSTLE * (1 - Math.min(1, share)) + Math.sin(this.time * 19) * 4
    this.grass.part(x, x > -50 && x < 50 ? -8 : -26, 900 * dt)
    if (this.random() < dt * 22) this.stir.rustle(x)
  }

  // The last chord of a great theme leaves one ring on the water
  private answerTheme(dt: number) {
    if (this.chord <= 0) return
    this.chord -= dt
    if (this.chord <= 0 && this.mood.flood > 0.5) this.stir.chord()
  }

  private rule() {
    const { act, t, standing } = this
    const now = act.kind === 'reveal' && t >= act.script.told ? guestOf(act.guest) : standing
    this.ruler = now ?? this.ruler
  }

  private get goal(): Mood {
    const { standing } = this
    const mood = moodOf(this.act, this.t, standing ? gradeOf(standing.tier) : null)
    const { verse } = this
    return verse || this.rings?.pause != null ? verseMood(mood, verse, this.rings?.pause ?? null) : mood
  }
  private get verse(): 0 | 1 {
    const { act: { kind } } = this
    return kind === 'approach' || kind === 'decide' ? (this.rings?.verse ?? 0) : 0
  }

  step(passed: number) {
    // A good touch makes everything stand still for a moment
    const dt = this.act.kind === 'approach' ? (this.rings?.step(passed) ?? passed) : passed
    if (this.act.kind === 'decide') this.rings?.step(passed)
    this.time += dt
    this.follow()
    this.happen(dt)
    this.company.step(dt, this.before)
    this.before = this.t
    // The rings need a guest who stays in the middle
    const aside = this.act.kind === 'approach' ? 0 : ((this.pointer?.[0] ?? 0) / this.view.width) * 2
    this.gaze += (aside - this.gaze) * Math.min(1, dt * (this.act.kind === 'approach' ? 8 : 2))
    this.rule()
    this.mood = drifted(this.mood, this.goal, dt, this.act.kind === 'answer' || this.act.kind === 'rest')
    this.answerTheme(dt)
    this.stir.breeze(dt, this.view.width / 2, -this.spot[1] * 0.75, this.layout.pool)
    this.grass.step(dt)
    this.hangings.step(dt, this.time)
    this.stir.step(dt)
    this.prints.step(dt)
    this.watchers.step(dt)
    const { act, t } = this
    const suspense = act.kind === 'call' || (act.kind === 'reveal' && t < act.script.entrance.land)
    this.flies.step(dt, act.kind === 'answer' && act.result.caught ? 1 : this.company.trust * 0.85, suspense)
    this.approach(dt)
    this.darken(dt)
    this.joining?.step(dt, t)
  }

  // Where the dark stands: around whoever decides, shut before a joining, gone otherwise
  private get dusk(): { radius: number; power: number } {
    const { act, t } = this
    const { glow } = this.company.middle
    if (act.kind === 'decide' && act.plan.thoughts.length) {
      return { radius: WIDE_OPEN + (glow + SNUG - WIDE_OPEN) * glide(during(t, 0, act.plan.end * 0.8)), power: Math.min(0.9, 0.42 + gradeOf(act.guest.species.tier) * 0.11) }
    }
    if (act.kind === 'answer' && act.result.escaped && t < wordsAfter(act.guest.nature)) return { radius: 120, power: 0.4 }
    return { radius: OPENED, power: 0 }
  }
  private darken(dt: number) {
    const { act, t, shade, dusk } = this
    if (this.joining && act.kind === 'answer' && act.join) {
      const { cut } = act.join
      this.shade = { radius: Math.min(shade.radius, WIDE_OPEN) * (t >= cut ? 0 : 1 - during(t, 0, cut) ** 2), power: Math.max(shade.power, during(t, 0, cut * 0.5)) }
      return
    }
    const share = 1 - Math.exp(-dt * 5)
    this.shade = { radius: shade.radius + (dusk.radius - shade.radius) * share, power: shade.power + (dusk.power - shade.power) * share }
  }

  // The eye of the player comes closer, and never jumps
  private approach(dt: number) {
    const way = this.closeness - this.zoom
    this.aimed = Math.abs(way) < ARRIVED
    this.zoom = this.aimed ? this.closeness : this.zoom + way * (1 - Math.exp(-dt * (this.act.kind === 'answer' ? LETS_GO : FOLLOWS)))
  }

  settle() {
    this.follow()
    this.before = this.t
    this.company.settle()
    this.rule()
    this.mood = this.goal
    this.zoom = this.closeness
    this.aimed = true
    this.shade = this.act.kind === 'decide' ? this.dusk : { radius: OPENED, power: 0 }
    this.joining?.settle(this.t)
    this.stir.clear()
    this.prints.clear()
  }

  // The middle of the guest, in dots of the scene
  private get aim() {
    const [cx, floor] = this.spot
    const { x, y } = this.company.middle
    return { x: cx + Math.round(x), y: floor + FEET + y }
  }
  // As close as the whole light still fits between the words
  private get closest() {
    const { view, company: { middle: { glow } } } = this
    const room = 2 * glow + 14
    return clamp(Math.min(view.width / room, (view.height - WORDS[sizeOf(view) === 'low' ? 'low' : 'high'] / view.scale) / room), 1, CLOSEST)
  }
  private get closeness() {
    const { act, rings } = this
    const { kind } = act
    if (kind === 'answer' && act.join) return act.join.idea === 'hop' ? this.meadow.zoom : this.zoom
    if (kind !== 'bait' && kind !== 'approach' && kind !== 'decide') return 1
    if (kind === 'decide') return this.closenessAt(this.company.trust) * Math.min(LEANS_MOST, 1 + beatAt(act.plan, this.t) * LEANS)
    // Steps back while the guest shows its other side
    if (rings?.pause != null && rings.pause < 0.7) return Math.max(1, this.closenessAt(0) * 0.85)
    return this.closenessAt(this.company.trust)
  }
  private closenessAt(trust: number) {
    const first = Math.min(CLOSER, this.closest)
    return first + (this.closest - first) * trust
  }
  private get meadow() {
    const [x, y] = this.spot
    return meadowOf(this.view, [x, y + FEET + SEAT[1]])
  }
  private get closeUp(): Shot | null {
    const { zoom, aimed, rings, act, t, view } = this
    if (zoom <= 1.001) return null
    const { x, y } = this.aim
    if (act.kind === 'answer' && act.join?.idea === 'hop') {
      const { plate } = act.join
      const beside = glide(during(t, plate - 0.2, plate + 0.25))
      return { ...shotOf({ ...this.meadow, zoom, retreat: zoom, width: view.width / zoom, height: view.height / zoom }, beside), loose: !aimed || beside < 1 }
    }
    const thought = act.kind === 'decide' && gradeOf(act.guest.species.tier) >= HOLDS_FROM ? thoughtAt(act.plan, t) : null
    if (thought) return { zoom: zoom * (1 + BEATS * Math.exp((thought.at - t) * 9)), at: [x, y], loose: true, steady: true }
    const [punch, jolt] = rings && act.kind === 'approach' ? [rings.feel.punch, rings.feel.jolt] : [0, 0]
    return { zoom: zoom * (1 + punch), at: [x + jolt, y], loose: !aimed || punch !== 0, steady: true }
  }

  // A cut to the hollow, one step closer with every beat of the heart
  camera(): Shot | null {
    const { act, t, joining } = this
    const [x, floor] = this.spot
    if (joining && this.isAway) return joining.camera
    if (act.kind !== 'reveal') return this.closeUp
    const { grade, entrance, named } = act.script
    if (isGreatest(grade) && t >= entrance.land && t < named) return { zoom: 4 / 3, at: [x, floor - 20] }
    const shot = closeUpOf(act.script)
    const steps = shot && t < shot.to ? shot.beats.filter((beat) => beat <= t).length : 0
    return steps ? { zoom: 1 + steps / 3, at: [x + HOLLOW[0], floor - 46] } : null
  }

  // The glade is out of sight
  private get isAway() {
    const { act, t } = this
    return act.kind === 'answer' && this.joining !== null && t >= act.join!.cut
  }

  private get carving(): Carving {
    const { act, t, standing } = this
    if (act.kind === 'call') return { kind: 'idle', called: t }
    if (act.kind === 'reveal') {
      const { script } = act
      const { reached, fresh } = momentAt(script, t)
      if (!reached) return { kind: 'idle', called: t + 1 }
      if (script.grade === 6 && t > script.told && t < script.turned) return { kind: 'out' }
      const told = t >= script.told
      return { kind: 'lit', color: tierLight(Math.max(1, reached) as Guest['tier']), fresh, omen: t - script.told, rings: told && script.grade > 2 ? script.grade - 2 : 0 }
    }
    return standing ? { kind: 'lit', color: tierLight(standing.tier), fresh: 9, omen: 9, rings: 0 } : { kind: 'idle', called: 0 }
  }

  // The hollow glows in the colour of whoever comes
  private drawBacklight(ctx: Ctx, x: number, y: number) {
    const { act, t } = this
    if (act.kind === 'call') return drawGlow(ctx, x, y - 40, 60, CALLING, clamp(t / 0.8) * (0.42 + Math.sin(t * 6) * 0.12))
    if (act.kind !== 'reveal') return
    const { script } = act
    const { leap, land } = script.entrance
    const power = (0.35 + 0.65 * during(t, script.told, script.turned)) * (1 - during(t, leap, land))
    if (this.elsewhere && t > script.told) return
    const color = t < script.told ? tierLight(Math.max(1, momentAt(script, t).reached) as Guest['tier']) : tierLight(script.tier)
    const tint = lifted(color, 0.2)
    drawGlow(ctx, x, y - 42, 66, dimmed(tint, 0.8), power)
    drawGlow(ctx, x, y - 34, 40, dimmed(tint, 0.5), power)
  }

  // Some never set foot in the hollow
  private get elsewhere() {
    const { act } = this
    return act.kind === 'reveal' && soloOf(act.guest.species.sprite)?.elsewhere === true
  }

  private drawOmen(ctx: Ctx, x: number, y: number) {
    const { act, t } = this
    if (act.kind !== 'reveal' || act.script.grade < 3 || this.elsewhere) return
    const { script } = act
    const { leap, land } = script.entrance
    const rise = glide(during(t, script.told, leap))
    const fade = 1 - during(t, land - 0.1, land + 0.5)
    drawRays(ctx, x, y - 34, tierLight(script.tier), rise * fade * (0.4 + script.grade * 0.12), this.time)
  }

  // The land, up to the dark inside of the tree
  private drawGround(ctx: Ctx, x: number, y: number, slide: (depth: number) => number) {
    const { art, layout, time } = this
    drawLand(ctx, art, layout, { far: slide(1), mid: slide(2), floor: y })
    art.draw(ctx, 'ground', x, y)
    if (layout.marker) art.draw(ctx, 'marker', x + layout.marker[0], y + layout.marker[1])
    this.grass.draw(ctx, layout.back, x, y, time)
    art.draw(ctx, 'tree-back', x, y - 6)
  }

  // Everything else that stands behind the guests
  private drawTrees(ctx: Ctx, x: number, y: number, slide: (depth: number) => number) {
    const { art, layout, time, view } = this
    art.draw(ctx, 'tree', x, y - 6)
    this.watchers.draw(ctx, x, y)
    art.draw(ctx, 'crown', x, y - 6)
    this.hangings.draw(ctx, x, y - 6)
    if (!view.tall) {
      art.draw(ctx, 'woods-front', slide(4) - Math.max(212, view.width / 2 + 10), y - 58)
      art.draw(ctx, 'woods-front', slide(4) + Math.max(216, view.width / 2 + 12), y - 58, { flip: true })
    }
    for (const thing of layout.things) art.draw(ctx, thing.name, x + thing.x, y + thing.y, thing)
    this.grass.draw(ctx, layout.roots, x, y, time)
  }

  // Dyes only what was painted, the sky behind it stays as it is
  private drawVeiled(ctx: Ctx, veil: string | null, paint: (ctx: Ctx) => void, area: Area = [0, 0, this.view.width, this.view.height]) {
    if (!veil) return paint(ctx)
    const { near, glass } = this
    for (const sheet of [near, glass]) sheet.ctx.clearRect(...area)
    paint(near.ctx)
    glass.ctx.drawImage(near.canvas, ...area, ...area)
    near.ctx.globalCompositeOperation = 'multiply'
    near.ctx.fillStyle = veil
    near.ctx.fillRect(...area)
    near.ctx.globalCompositeOperation = 'destination-in'
    near.ctx.drawImage(glass.canvas, ...area, ...area)
    near.ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(near.canvas, ...area, ...area)
  }

  // Lights that no dusk can dim
  private drawLights(ctx: Ctx, x: number, y: number) {
    this.drawOmen(ctx, x, y)
    this.spiral.draw(ctx, x, y - 6, this.time, this.carving)
    this.hangings.drawShine(ctx, x, y - 6, this.mood.charms, this.time)
  }

  draw(ctx: Ctx) {
    if (this.isAway) return this.joining!.draw(ctx)
    this.drawGlade(ctx)
    const { x, y } = this.aim
    this.iris.draw(ctx, this.view, [x, y], this.shade.radius, this.shade.power)
  }

  private drawGlade(ctx: Ctx) {
    const { time, view, mood, act, t, ruler } = this
    const [cx, floor] = this.spot
    const y = floor + this.stir.jolt
    // Near things move more than far ones
    const slide = (depth: number) => cx - Math.round(this.gaze * depth)
    const x = slide(3)
    const element = ruler?.elements[this.verse] ?? ruler?.elements[0] ?? null
    const veil = veilOf(mood, element)
    const aurora = ruler?.sprite === 'borealynx' ? clamp(mood.night * 1.2 - 0.2) : 0
    drawSky(ctx, this.art, { width: view.width, far: slide(1), floor: y, time, night: mood.night, aurora })
    const sky = mood.night < 1 ? veilOf({ ...mood, night: 0 }, element) : null
    if (sky) {
      ctx.globalCompositeOperation = 'multiply'
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, view.width, y - 80)
      ctx.globalCompositeOperation = 'source-over'
    }
    this.drawVeiled(ctx, veil, (pen) => this.drawGround(pen, x, y, slide))
    this.drawBacklight(ctx, x, y)
    this.drawVeiled(ctx, veil, (pen) => this.grass.draw(pen, this.layout.hollow, x, y, time), [x - INSIDE.left, y - INSIDE.up, INSIDE.wide, INSIDE.high])
    this.company.drawInside(ctx, x, y + FEET, view)
    this.drawVeiled(ctx, veil, (pen) => this.drawTrees(pen, x, y, slide))
    // The northern light comes down between the trees
    if (aurora) drawAurora(ctx, { width: view.width, horizon: y - 62, time, power: aurora * (act.kind === 'reveal' ? 0.62 : 0.3) })
    this.shafts.draw(ctx, x, y + 26, time, 1 - Math.min(1, mood.dusk * 2 + mood.night))
    this.drawLights(ctx, x, y)
    this.bait.drawLight(ctx, act, t, x, y + FEET)
    if (mood.flood < 0.5) this.stir.drawRings(ctx, x, y + FEET)
    this.prints.draw(ctx, x, y + FEET)
    if (act.kind === 'reveal') drawHint(ctx, act.script, t, x, y, this.layout.pool)
    this.drawTrust(ctx, x, y + FEET)
    this.company.drawOutside(ctx, x, y + FEET, view)
    this.bait.draw(ctx, act, t, x, y + FEET)
    drawMirror(ctx, this.glass, view, y + WATER, mood.flood, time)
    if (mood.flood >= 0.5) this.stir.drawRings(ctx, x, y + FEET)
    this.drawVeiled(ctx, veil, (pen) => this.drawNear(pen, x, y, 1 - mood.flood))
    this.stir.drawMotes(ctx, x, y + FEET)
    this.flies.draw(ctx, x, y, time)
    if (act.kind === 'approach') this.rings?.over(ctx)
    this.drawDark(ctx)
  }

  // The light it stands in grows with its trust
  private drawTrust(ctx: Ctx, x: number, y: number) {
    const { rings, company: { middle, trust }, act: { kind } } = this
    if (kind !== 'approach' && kind !== 'decide') return
    const at = Math.round(x + middle.x)
    const warm = 0.35 + trust * 0.65
    drawGlow(ctx, at, y + SEAT[1], Math.round(34 + trust * 44), WARMTH, warm)
    drawGlow(ctx, at, y + middle.y, Math.round(16 + trust * 26), WARMTH, warm * (0.8 + Math.sin(this.time * 5) * 0.2))
    rings?.under(ctx, { x: at, y: y + middle.y, glow: middle.glow, far: this.farRing })
  }
  // On one axis at least a ring is in sight from the beginning
  private get farRing() {
    const { view, closest, company: { middle: { glow } } } = this
    return Math.round(clamp(Math.max(view.width, view.height * 0.85) / closest / 2 - 4, glow + 34, FAR_RING))
  }

  private drawNear(ctx: Ctx, x: number, y: number, dry: number) {
    const { art, layout, view, time } = this
    ctx.globalAlpha = dry
    this.grass.draw(ctx, layout.front, x, y, time)
    ctx.globalAlpha = 1
    for (const { name, in: inset, down, right } of layout.near) {
      const at = right ? view.width - inset : inset
      art.bend(ctx, name, at - Math.round(this.gaze * 6), view.height + down, Math.sin(time * 0.8 + inset) * 2.6, { flip: right })
    }
  }

  // Only once in a very long while
  private drawDark(ctx: Ctx) {
    const { act, t, mood, view, vista } = this
    if (act.kind === 'reveal' && act.script.grade === 6 && t >= act.script.told) {
      const share = during(t, act.script.told, act.script.turned)
      if (vista && Vista.shows(share)) return vista.draw(ctx, view, share, this.time)
      if (share < 1 && share > BREATH.dark) return this.fillDark(ctx, 1)
    }
    if (mood.dark > 0) this.fillDark(ctx, mood.dark)
  }
  private fillDark(ctx: Ctx, share: number) {
    ctx.globalAlpha = share
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, this.view.width, this.view.height)
    ctx.globalAlpha = 1
  }
}
