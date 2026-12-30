import type { Element, EncounterView, Touch } from '@hollowtide/contracts'
import type { Art } from '../../../stage/art'
import { clamp, during, glide, seeded, type Ctx, type RGB, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { seenThrough, type Shot } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import type { Playing } from '../approach/Playing'
import type { Seen } from '../approach/ringStage'
import { JoinScene } from '../join/JoinScene'
import type { JoinScript } from '../join/joinScript'
import type { Adorn } from '../approach/materials'
import { quietAt, type Act, type Director } from '../show/Director'
import { BREATH, closeUpOf, gradeOf, isGreatest, type Grade, type Script } from '../show/script'
import { Company, type Guest } from './Company'
import type { Door } from './door'
import { Eye, type Moment } from './Eye'
import { drawGlint } from './Glint'
import type { HollowScene } from './hollow'
import { FEET, SEAT, spotIn } from './layout'
import { drifted, moodOf, verseMood, type Mood } from './mood'
import { partingOf, TO_HARBOUR } from './partings'
import { Reflection } from './Reflection'
import { Shade } from './Shade'
import { Veil } from './Veil'

// From the landing to the last chord
const CHORDS: Partial<Record<Grade, number>> = { 5: 3, 6: 4.3 }
const WARMTH: RGB = [96, 70, 30]
// The reflection of somebody grown promises more than anybody can keep
const PROMISES = 1.6
const REFLECTS = 1.2

// Where the camera looks while somebody comes, from the ground before the door
export interface Focus { door: Spot; landing: Spot }

export type ActOf<Kind extends Act['kind']> = Extract<Act, { kind: Kind }>

export const guestOf = ({ id, nature, grown, species: { sprite, role, tier, elements } }: EncounterView): Guest => ({ id, sprite, role, tier, elements, nature, grown: grown !== null })

// What every hollow does the same way: it follows the director, looks after its guests,
// the camera, the rings and the dark. A place brings its painting and its answers
export abstract class BaseHollow implements HollowScene, Moment {
  // These are only for its helpers
  view!: View
  spot: Spot = [0, 0]
  act: Act = { kind: 'rest' }
  t = 0
  rings: Playing | null = null
  readonly company: Company

  protected readonly random = seeded(Date.now())
  protected readonly eye = new Eye(this)
  protected readonly veil = new Veil()
  protected time = 20
  protected mood: Mood = moodOf(this.act, 0, null)
  // Follows the pointer, from -1 to 1
  protected gaze = 0
  // Whose light it is, until the next tier has been told
  protected ruler: Guest | undefined
  // Somebody new has the whole page
  protected joining: JoinScene | null = null
  protected abstract readonly focus: Focus

  private readonly shade = new Shade(this)
  private readonly reflection = new Reflection()
  private hosted: Guest | null = null
  private found = false
  private pointer: Spot | null = null
  // Seconds of the act at the end of the last frame
  protected before = -1
  // Seconds until the theme ends
  private chord = 0
  // How many rings it has answered
  private heard = 0

  constructor(protected readonly art: Art, private readonly director: Director, door: Door) {
    this.company = new Company(door, (guest, grade) => {
      this.chord = CHORDS[grade] ?? 0
      this.land(guest, grade)
    })
  }

  // ---- What a place brings ----

  // Lays everything out for a new size of the page
  protected abstract arrange(view: View): void
  // A new act begins
  protected begin?(act: Act): void
  // Every frame of an act. Passed says whether a moment lies in this frame
  protected abstract happen(act: Act, dt: number): void
  // A ring was touched, or missed
  protected abstract answer(verdict: Touch): void
  // Somebody new stands on the ground
  protected abstract land(guest: Guest, grade: Grade): void
  // The theme of the greatest has ended
  protected chordEnds?(): void
  // Its own small lives
  protected abstract animate(dt: number): void
  // Reduced motion: nothing flies any more
  protected abstract still(): void
  // The pointer has moved, in dots from the ground before the door
  protected feel?(at: Spot | null, before: Spot | null): void
  // The place with everybody in it
  protected abstract paint(ctx: Ctx): void
  // Where something small may lie, once a day
  protected get nook(): Spot | null { return null }
  // How great somebody is who waits out of reach. The place tells it in advance
  protected get lurking(): Grade | null { return null }
  // What the rings are made of here, instead of the element of the guest
  protected readonly finish?: Adorn
  // What the greatest shows of itself before the light returns. True once it has painted
  protected dream?(ctx: Ctx, share: number): boolean

  // ---- For the page ----

  get busy() {
    const { act, t } = this
    return (act.kind !== 'rest' && !(act.kind === 'answer' && t >= quietAt(act))) || !this.eye.rests || this.shade.isSeen
  }
  get urgent() { return this.act.kind === 'approach' }

  // Stays until the next guest, so its light can fade
  attend(rings: Playing | null) {
    if (!rings) return
    this.rings = rings
    if (this.finish) rings.wear(this.finish)
  }
  seen(): Seen | null {
    const { act, verdicts } = this.director
    return this.view ? this.eye.seen(act, verdicts) : null
  }

  look(view: View) {
    this.view = view
    this.spot = spotIn(view)
    this.veil.look(view)
    this.arrange(view)
    this.company.look(view.width, this.spot[1] + FEET + SEAT[1])
    this.joining?.look(view)
  }

  finding = (there: boolean) => { this.found = there }
  findingSpot = () => (this.found && this.nook ? this.onPage(this.nook) : null)

  // Screen pixels, null when the pointer has left
  point(at: Spot | null) {
    const { pointer: before, spot: [x, y] } = this
    this.pointer = at && this.view ? [at[0] / this.view.scale - x, at[1] / this.view.scale - y] : null
    this.feel?.(this.pointer, before)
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

  // ---- For the place ----

  protected get standing(): Guest | null {
    return this.act.kind === 'call' || this.act.kind === 'reveal' ? null : this.hosted
  }
  // Whether a second of the act lies in this frame
  protected passed = (at: number) => this.before < at && this.t >= at
  // The script of whoever is on the way
  protected get script(): Script | null { return this.act.kind === 'reveal' ? this.act.script : null }
  // What the light is dyed with, the second verse is of the second element
  protected get element(): Element | null {
    return this.ruler?.elements[this.verse] ?? this.ruler?.elements[0] ?? null
  }

  // Pixels of the page for a dot counted from the ground before the door
  protected onPage([dx, dy]: Spot): Spot {
    const at: Spot = [this.spot[0] + dx, this.spot[1] + dy]
    const { x, y } = seenThrough(this.camera() ?? { zoom: 1, at }, this.view, at)
    return [x, y]
  }

  // ---- One frame ----

  private follow() {
    const { act, t, verdicts } = this.director
    if (act !== this.act) {
      this.act = act
      this.before = -1
      this.start(act)
    }
    this.t = t
    this.company.follow(act, t, verdicts)
    if (verdicts.length > this.heard) this.answer(verdicts.at(-1)!)
    this.heard = verdicts.length
  }

  private start(act: Act) {
    if (act.kind === 'call' || act.kind === 'reveal') this.rings = null
    if (this.joining) this.shade.shut()
    if (act.kind !== 'reveal') this.place()
    this.joining = act.kind === 'answer' && act.join ? this.joinWith(act.guest, act.join) : null
    if (act.kind === 'reveal') {
      this.company.clear()
      this.company.stand(guestOf(act.guest), TO_HARBOUR)
    }
    this.begin?.(act)
  }
  private joinWith(guest: EncounterView, script: JoinScript): JoinScene | null {
    if (script.idea === 'hop') return null
    const scene = new JoinScene(guestOf(guest), script, this.art, this.random)
    scene.look(this.view)
    return scene
  }

  step(passed: number) {
    // A good touch makes everything stand still for a moment
    const dt = this.act.kind === 'approach' ? (this.rings?.step(passed) ?? passed) : passed
    if (this.act.kind === 'decide') this.rings?.step(passed)
    this.time += dt
    this.follow()
    this.happen(this.act, dt)
    this.company.step(dt, this.before)
    this.before = this.t
    this.turn(dt)
    this.rule()
    this.mood = drifted(this.mood, this.goal, dt, this.act.kind === 'answer' || this.act.kind === 'rest')
    if (this.chord > 0 && (this.chord -= dt) <= 0) this.chordEnds?.()
    this.animate(dt)
    this.eye.step(dt)
    this.shade.step(dt, this.joining && this.act.kind === 'answer' && this.act.join ? this.act.join.cut : null)
    this.joining?.step(dt, this.t)
  }
  // The rings need a guest who stays in the middle
  private turn(dt: number) {
    const plays = this.act.kind === 'approach'
    const aside = plays ? 0 : ((this.pointer?.[0] ?? 0) / this.view.width) * 2
    this.gaze += (aside - this.gaze) * Math.min(1, dt * (plays ? 8 : 2))
  }

  settle() {
    this.follow()
    this.before = this.t
    this.company.settle()
    this.rule()
    this.mood = this.goal
    this.eye.settle()
    this.shade.settle()
    this.joining?.settle(this.t)
    this.still()
  }

  private rule() {
    const { act, t, standing } = this
    this.ruler = (act.kind === 'reveal' && t >= act.script.told ? guestOf(act.guest) : standing) ?? this.ruler
  }
  private get goal(): Mood {
    const { standing, verse, rings } = this
    const mood = moodOf(this.act, this.t, standing ? gradeOf(standing.tier) : this.lurking)
    return verse || rings?.pause != null ? verseMood(mood, verse, rings?.pause ?? null) : mood
  }
  private get verse(): 0 | 1 {
    const { act: { kind }, rings } = this
    return kind === 'approach' || kind === 'decide' ? (rings?.verse ?? 0) : 0
  }

  // The place is out of sight
  private get isAway() {
    const { act, t, joining } = this
    return act.kind === 'answer' && joining !== null && t >= act.join!.cut
  }

  // A cut to the door, one step closer with every beat of the heart
  camera(): Shot | null {
    const { act, t, joining, focus, spot: [x, floor] } = this
    if (joining && this.isAway) return joining.camera
    if (act.kind !== 'reveal') return this.eye.shot
    const { grade, entrance, named } = act.script
    if (isGreatest(grade) && t >= entrance.land && t < named) return { zoom: 4 / 3, at: [x + focus.landing[0], floor + focus.landing[1]] }
    const shot = closeUpOf(act.script)
    const steps = shot && t < shot.to ? shot.beats.filter((beat) => beat <= t).length : 0
    return steps ? { zoom: 1 + steps / 3, at: [x + focus.door[0], floor + focus.door[1]] } : null
  }

  draw(ctx: Ctx) {
    if (this.isAway) return this.joining!.draw(ctx)
    this.paint(ctx)
    this.shade.draw(ctx, this.eye.aim)
  }

  // The light it stands in grows with its trust. The rings lie over it
  protected drawTrust(ctx: Ctx, x: number, y: number) {
    const { rings, company: { middle, trust }, act: { kind } } = this
    if (kind !== 'approach' && kind !== 'decide') return
    const at = Math.round(x + middle.x)
    const warm = 0.35 + trust * 0.65
    drawGlow(ctx, at, y + SEAT[1], Math.round(34 + trust * 44), WARMTH, warm)
    drawGlow(ctx, at, y + middle.y, Math.round(16 + trust * 26), WARMTH, warm * (0.8 + Math.sin(this.time * 5) * 0.2))
    rings?.under(ctx, { x: at, y: y + middle.y, glow: middle.glow, far: this.eye.farRing })
  }

  // Somebody grown is seen in the water before it stands above it. The line is where its feet are
  protected drawReflection(ctx: Ctx, x: number, line: number) {
    const { script, t, time, company: { art } } = this
    if (!art || !script || script.mirror === null) return
    const { mirror, entrance: { shape, leap, land } } = script
    if (t < mirror || t >= land + REFLECTS) return
    const size = PROMISES + (1 - PROMISES) * glide(during(t, shape, land))
    const power = during(t, mirror, mirror + 0.8) * (1 - during(t, land, land + REFLECTS))
    const clear = during(t, mirror + (shape - mirror) * 0.5, leap)
    this.reflection.draw(ctx, art, { x, y: line, size, room: this.view.height - line - 3, power, clear, sway: 2 + 3 * during(t, leap, land), time })
  }

  protected drawFinding(ctx: Ctx, x: number, y: number) {
    if (this.found && this.nook) drawGlint(ctx, x + this.nook[0], y + this.nook[1], this.time)
  }

  // Only once in a very long while
  protected drawDark(ctx: Ctx) {
    const { t, mood, script } = this
    if (script?.grade === 6 && t >= script.told) {
      const share = during(t, script.told, script.turned)
      if (this.dream?.(ctx, share)) return
      if (share < 1 && share > BREATH.dark) return this.fill(ctx, 1)
    }
    if (mood.dark > 0) this.fill(ctx, clamp(mood.dark))
  }
  private fill(ctx: Ctx, share: number) {
    ctx.globalAlpha = share
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, this.view.width, this.view.height)
    ctx.globalAlpha = 1
  }
}
