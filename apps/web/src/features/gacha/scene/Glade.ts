import type { EncounterView, Touch } from '@hollowtide/contracts'
import { loadArt, type Art } from '../../../stage/art'
import { clamp, during, glide, type Ctx, type RGB, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { LOOKS } from '../../../stage/looks'
import type { View } from '../../../stage/view'
import { PART } from '../join/partScript'
import { LAID } from '../show/deciding'
import type { Act, Director } from '../show/Director'
import { momentAt, type Grade } from '../show/script'
import { arrivalOf } from './arrivals'
import { Bait, LANDS, LOST } from './Bait'
import { BaseHollow, guestOf, type ActOf } from './BaseHollow'
import type { Guest } from './Company'
import { REEDS } from './door'
import { drawLand, drawSky } from './drawFar'
import { Fireflies } from './Fireflies'
import { Grass } from './Grass'
import { Hangings } from './Hangings'
import { FEET, layoutFor, SEAT, type Layout } from './layout'
import { mannerFor } from './manners'
import { veilOf } from './mood'
import { drawAurora, drawMirror } from './Night'
import { drawHint } from './Omens'
import { partingOf } from './partings'
import { Prints } from './Prints'
import { drawRays } from './Rays'
import { Shafts } from './Shafts'
import { Spiral, type Carving } from './Spiral'
import { Stir } from './Stir'
import { dimmed, lifted, tierLight } from './tierLight'
import { Vista } from './Vista'
import { Watchers } from './Watchers'
import { HOLLOW } from './ways'

const RUSTLE = 150
const CALLING: RGB = [84, 150, 133]
const WATER = 13
// How far its prints reach into the grass
const FAR = 170
const TAKES_NOTICE = 0.5
const NOOK: Spot = [62, 20]
// The grass inside the hollow, around the feet of the tree
const INSIDE = { left: 72, up: 72, wide: 144, high: 88 }

type Slide = (depth: number) => number

// The Reed Hollow: a tree by the shore, and everything that answers from the grass
export class Glade extends BaseHollow {
  // Between the roots, where the light reaches
  protected override get nook(): Spot { return NOOK }
  protected readonly focus = { door: [HOLLOW[0], -46], landing: [0, -20] } as const
  private readonly grass: Grass
  private readonly hangings: Hangings
  private readonly spiral: Spiral
  private readonly shafts = new Shafts()
  private readonly flies = new Fireflies(this.random)
  private readonly watchers = new Watchers(this.random)
  private readonly stir = new Stir(this.random)
  private readonly bait = new Bait()
  private readonly prints = new Prints()
  private vista: Vista | null = null
  private layout!: Layout
  // Where the rustling comes from
  private side = 1

  static open = async (director: Director) => new Glade(await loadArt('glade'), director)

  constructor(art: Art, director: Director) {
    super(art, director, REEDS)
    this.grass = new Grass(art)
    this.hangings = new Hangings(art)
    this.spiral = new Spiral(art)
  }

  protected arrange(view: View) {
    this.layout = layoutFor(view)
    const { back, hollow, roots, front, hangings, eyes, pool, floor } = this.layout
    this.grass.look([back, hollow, roots, front])
    this.hangings.look(hangings)
    this.watchers.look(eyes)
    this.flies.look(view)
    this.bait.look([-Math.min(70, view.width * 0.3), view.height * floor], pool)
  }

  protected override feel(at: Spot | null, before: Spot | null) {
    if (at && before) {
      const moved = at[0] - before[0]
      this.hangings.touch(at[0], at[1], moved)
      if (Math.abs(moved) > 1.5) this.grass.part(at[0], at[1] + 12, Math.min(26, Math.abs(moved) * 4))
    }
    this.watchers.notice(at)
  }

  protected answer(verdict: Touch) {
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

  protected override begin(act: Act) {
    if (act.kind === 'call') {
      this.side = this.random() < 0.5 ? -1 : 1
      this.watchers.hide(1.6)
    }
    if (act.kind !== 'rest') this.prints.release()
    if (act.kind !== 'reveal') return
    if (act.guest.trail) this.prints.run([this.side * FAR, 26], [0, -10])
    // Steps in the grass, and nobody there
    else if (act.script.grade >= 4) this.prints.run([-this.side * FAR, 30], [-this.side * 16, -8])
    if (act.script.grade === 6 && !this.vista) void Vista.open().then((vista) => { this.vista = vista }).catch(() => undefined)
  }

  protected happen(act: Act, dt: number) {
    const { t } = this
    if (act.kind === 'call') {
      if (act.lure && this.passed(0)) this.stir.scatter(act.lure, [0, this.view.height * this.layout.floor * 0.7], Math.min(150, this.view.width * 0.42))
      this.rustle(clamp((t - (act.lure ? TAKES_NOTICE : 0)) / 0.9, 0, 0.85), dt)
    }
    if (act.kind === 'reveal') this.unfold(act, dt)
    if (act.kind === 'bait' && this.passed(LAID)) this.stir.land(LANDS, 0)
    if (act.kind === 'answer') this.reply(act)
  }

  private unfold({ script, guest }: ActOf<'reveal'>, dt: number) {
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

  private reply({ guest, charm, result, join }: ActOf<'answer'>) {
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

  protected land({ role }: Guest, grade: Grade) {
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

  // It leaves one ring on the water
  protected override chordEnds() {
    if (this.mood.flood > 0.5) this.stir.chord()
  }

  protected animate(dt: number) {
    const { act, t, script } = this
    this.stir.breeze(dt, this.view.width / 2, -this.spot[1] * 0.75, this.layout.pool)
    this.grass.step(dt)
    this.hangings.step(dt, this.time)
    this.stir.step(dt)
    this.prints.step(dt)
    this.watchers.step(dt)
    const suspense = act.kind === 'call' || (script !== null && t < script.entrance.land)
    this.flies.step(dt, act.kind === 'answer' && act.result.caught ? 1 : this.company.trust * 0.85, suspense)
  }
  protected still() {
    this.stir.clear()
    this.prints.clear()
  }

  private get carving(): Carving {
    const { act, t, standing, script } = this
    if (act.kind === 'call') return { kind: 'idle', called: t }
    if (script) {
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
    const { act, t, script } = this
    if (act.kind === 'call') return drawGlow(ctx, x, y - 40, 60, CALLING, clamp(t / 0.8) * (0.42 + Math.sin(t * 6) * 0.12))
    if (!script || (this.elsewhere && t > script.told)) return
    const { leap, land } = script.entrance
    const power = (0.35 + 0.65 * during(t, script.told, script.turned)) * (1 - during(t, leap, land))
    const color = t < script.told ? tierLight(Math.max(1, momentAt(script, t).reached) as Guest['tier']) : tierLight(script.tier)
    const tint = lifted(color, 0.2)
    drawGlow(ctx, x, y - 42, 66, dimmed(tint, 0.8), power)
    drawGlow(ctx, x, y - 34, 40, dimmed(tint, 0.5), power)
  }

  // Some never set foot in the hollow
  private get elsewhere() {
    const { act } = this
    return act.kind === 'reveal' && arrivalOf(REEDS.place, guestOf(act.guest)).elsewhere === true
  }

  private drawOmen(ctx: Ctx, x: number, y: number) {
    const { t, script } = this
    if (!script || script.grade < 3 || this.elsewhere) return
    const { leap, land } = script.entrance
    const rise = glide(during(t, script.told, leap))
    const fade = 1 - during(t, land - 0.1, land + 0.5)
    drawRays(ctx, x, y - 34, tierLight(script.tier), rise * fade * (0.4 + script.grade * 0.12), this.time)
  }

  // The land, up to the dark inside of the tree
  private drawGround(ctx: Ctx, x: number, y: number, slide: Slide) {
    const { art, layout, time } = this
    drawLand(ctx, art, layout, { far: slide(1), mid: slide(2), floor: y })
    art.draw(ctx, 'ground', x, y)
    if (layout.marker) art.draw(ctx, 'marker', x + layout.marker[0], y + layout.marker[1])
    this.grass.draw(ctx, layout.back, x, y, time)
    art.draw(ctx, 'tree-back', x, y - 6)
  }

  // Everything else that stands behind the guests
  private drawTrees(ctx: Ctx, x: number, y: number, slide: Slide) {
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

  // Lights that no dusk can dim
  private drawLights(ctx: Ctx, x: number, y: number) {
    this.drawOmen(ctx, x, y)
    this.spiral.draw(ctx, x, y - 6, this.time, this.carving)
    this.hangings.drawShine(ctx, x, y - 6, this.mood.charms, this.time)
  }

  protected paint(ctx: Ctx) {
    const { time, view, mood, act, t, ruler, element, spot: [cx, floor], veil: { glass } } = this
    const y = floor + this.stir.jolt
    // Near things move more than far ones
    const slide: Slide = (depth) => cx - Math.round(this.gaze * depth)
    const x = slide(3)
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
    this.veil.draw(ctx, veil, (pen) => this.drawGround(pen, x, y, slide))
    this.drawBacklight(ctx, x, y)
    this.veil.draw(ctx, veil, (pen) => this.grass.draw(pen, this.layout.hollow, x, y, time), [x - INSIDE.left, y - INSIDE.up, INSIDE.wide, INSIDE.high])
    this.company.drawInside(ctx, x, y + FEET, view)
    this.veil.draw(ctx, veil, (pen) => this.drawTrees(pen, x, y, slide))
    // The northern light comes down between the trees
    if (aurora) drawAurora(ctx, { width: view.width, horizon: y - 62, time, power: aurora * (act.kind === 'reveal' ? 0.62 : 0.3) })
    this.shafts.draw(ctx, x, y + 26, time, 1 - Math.min(1, mood.dusk * 2 + mood.night))
    this.drawLights(ctx, x, y)
    this.bait.drawLight(ctx, act, t, x, y + FEET)
    if (mood.flood < 0.5) this.stir.drawRings(ctx, x, y + FEET)
    this.prints.draw(ctx, x, y + FEET)
    this.drawFinding(ctx, x, y)
    if (act.kind === 'reveal') drawHint(ctx, act.script, t, x, y, this.layout.pool)
    this.drawTrust(ctx, x, y + FEET)
    this.company.drawOutside(ctx, x, y + FEET, view)
    this.bait.draw(ctx, act, t, x, y + FEET)
    drawMirror(ctx, glass, view, y + WATER, mood.flood, time)
    this.drawReflection(ctx, x + SEAT[0], y + FEET + SEAT[1])
    if (mood.flood >= 0.5) this.stir.drawRings(ctx, x, y + FEET)
    this.veil.draw(ctx, veil, (pen) => this.drawNear(pen, x, y, 1 - mood.flood))
    this.stir.drawMotes(ctx, x, y + FEET)
    this.flies.draw(ctx, x, y, time)
    if (act.kind === 'approach') this.rings?.over(ctx)
    this.drawDark(ctx)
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

  // The wave that has stood there since the tide stopped
  protected override dream(ctx: Ctx, share: number) {
    if (!this.vista || !Vista.shows(share)) return false
    this.vista.draw(ctx, this.view, share, this.time)
    return true
  }
}
