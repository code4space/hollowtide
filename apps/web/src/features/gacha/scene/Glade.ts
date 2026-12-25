import type { EncounterView } from '@hollowtide/contracts'
import { loadArt, type Art } from '../../../stage/art'
import { clamp, during, glide, makeSheet, seeded, type Ctx, type RGB, type Sheet, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import type { Play, Shot } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import { seated, type Seats } from '../seating'
import type { Act, Director } from '../show/Director'
import { BREATH, closeUps, gradeOf, inOrder, isGreatest, momentAt, type Grade } from '../show/script'
import { ANSWER, cheerFor, GIVES } from '../show/throwing'
import { Company, type Guest } from './Company'
import { drawLand, drawSky } from './drawFar'
import { Fireflies } from './Fireflies'
import { Grass } from './Grass'
import { Hangings } from './Hangings'
import { layoutFor, NARROW, seatsFor, type Layout } from './layout'
import { mannerFor } from './manners'
import { drifted, moodOf, veilOf, type Mood } from './mood'
import { drawAurora, drawMirror } from './Night'
import { soloOf } from './solos'
import { LOST, Offer } from './Offer'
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
const FEET = 8
// From the landing to the last chord
const CHORDS: Partial<Record<Grade, number>> = { 5: 3, 6: 4.3 }
const WATER = 13

export const guestOf = ({ id, species: { sprite, role, tier, elements } }: EncounterView): Guest => ({ id, sprite, role, tier, elements })

// Paints what the director says, second by second
export class Glade implements Play {
  private readonly random = seeded(Date.now())
  private readonly grass: Grass
  private readonly hangings: Hangings
  private readonly spiral: Spiral
  private readonly shafts = new Shafts()
  private readonly flies = new Fireflies(this.random)
  private readonly watchers = new Watchers(this.random)
  private readonly stir = new Stir(this.random)
  private readonly offer = new Offer()
  private readonly company = new Company((guest, seat, grade) => this.onLand(guest, seat, grade))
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
  private hosted: readonly Guest[] = []
  private seats: Seats = new Map()
  private side = 1
  private gaze = 0
  private pointer: Spot | null = null
  // Seconds until the theme ends
  private chord = 0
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
    return act.kind !== 'rest' && !(act.kind === 'answer' && t >= ANSWER)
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
    this.offer.look([-Math.min(70, view.width * 0.3), view.height * this.layout.floor], pool)
    this.company.look(seatsFor(view), { shade: view.tall ? 0.46 : 0.26, narrow: view.width < NARROW })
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

  // Those the server still counts as here
  host(guests: readonly EncounterView[], seats: Seats) {
    this.hosted = guests.map(guestOf)
    this.seats = seats
    if (this.act.kind !== 'call' && this.act.kind !== 'reveal') this.company.stand(this.hosted, seats)
  }

  private get standing(): Guest | undefined {
    return this.act.kind === 'call' || this.act.kind === 'reveal' ? undefined : this.hosted.find(({ id }) => this.seats.get(id) === 0)
  }

  private follow() {
    const { act, t } = this.director
    if (act !== this.act) {
      this.act = act
      this.before = -1
      this.begin(act)
    }
    this.t = t
    this.company.follow(act, t)
  }

  private begin(act: Act) {
    if (act.kind === 'rest' || act.kind === 'call') this.company.stand(this.hosted, this.seats)
    if (act.kind === 'call') {
      this.side = this.random() < 0.5 ? -1 : 1
      this.watchers.hide(1.6)
    }
    if (act.kind !== 'reveal') return
    this.company.clear()
    const guests = inOrder(act.cast.map(guestOf))
    this.company.stand(guests, seated(guests.map(({ id }) => id), guests.at(-1)!.id, new Map()))
    if (act.script.grade === 6 && !this.vista) void Vista.open().then((vista) => { this.vista = vista }).catch(() => undefined)
  }

  private passed = (at: number) => this.before < at && this.t >= at

  // What happens once, at one moment of the act
  private happen(dt: number) {
    const { act, t } = this
    if (act.kind === 'call') this.rustle(Math.min(0.85, t / 0.9), dt)
    if (act.kind === 'reveal') this.unfold(act, dt)
    if (act.kind === 'answer') this.reply(act)
  }

  private unfold({ script }: Extract<Act, { kind: 'reveal' }>, dt: number) {
    const { climb, told, turned, grade, named } = script
    if (this.t < told) this.rustle(0.85 + (this.t / told) * 0.2, dt)
    climb.forEach((at, i) => {
      if (!this.passed(at)) return
      this.stir.spill(this.art.marks('tree', 'spiral')[0]!, tierLight((i + 1) as Guest['tier']))
      this.hangings.push(0.1 + i * 0.05)
    })
    if (this.passed(told) && grade > 1) this.hangings.push(0.7 + grade * 0.25)
    if (this.passed(turned) && grade === 6) this.stir.still()
    if (this.passed(named) && grade > 3) this.watchers.peek()
  }

  private reply({ guest, charm, result }: Extract<Act, { kind: 'answer' }>) {
    if (result.caught) {
      if (this.passed(0)) {
        this.hangings.push(2.4)
        this.watchers.peek()
        this.stir.celebrate(tierLight(guest.species.tier), charm)
      }
      if (this.passed(0.95) && result.duplicate && !result.duplicate.starGained) this.stir.shards(result.duplicate.shards)
      return
    }
    const manner = mannerFor(guest.id, guest.failedThrows)
    if (!this.passed(LOST[manner])) return
    if (manner === 'kick') this.stir.splash(this.layout.pool)
    if (manner === 'sneeze') this.stir.sneeze()
    if (manner === 'bite') this.stir.crumbs(charm)
  }

  private onLand({ role }: Guest, seat: Spot, grade: Grade) {
    this.chord = CHORDS[grade] ?? 0
    const heavy = clamp((grade - 1) / 5 + (role === 'Tanker' ? 0.25 : 0))
    this.grass.part(seat[0], seat[1] - FEET, 150 + heavy * 200)
    this.stir.land([seat[0], seat[1] - FEET], heavy)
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
    const best = act.kind === 'reveal' && t >= act.script.told ? inOrder(act.cast.map(guestOf)).at(-1) : standing
    this.ruler = best ?? this.ruler
  }

  private get goal(): Mood {
    const { standing } = this
    return moodOf(this.act, this.t, standing ? gradeOf(standing.tier) : null)
  }

  step(dt: number) {
    this.time += dt
    this.follow()
    this.happen(dt)
    this.company.step(dt, this.before)
    this.before = this.t
    this.gaze += (((this.pointer?.[0] ?? 0) / this.view.width) * 2 - this.gaze) * Math.min(1, dt * 2)
    this.rule()
    this.mood = drifted(this.mood, this.goal, dt, this.act.kind === 'answer' || this.act.kind === 'rest')
    this.answerTheme(dt)
    this.stir.breeze(dt, this.view.width / 2, -this.spot[1] * 0.75, this.layout.pool)
    this.grass.step(dt)
    this.hangings.step(dt, this.time)
    this.stir.step(dt)
    this.watchers.step(dt)
    const { act, t } = this
    const suspense = act.kind === 'call' || (act.kind === 'reveal' && t < act.script.entrances.at(-1)!.land)
    this.flies.step(dt, act.kind === 'answer' && act.result.caught, suspense)
  }

  settle() {
    this.follow()
    this.before = this.t
    this.company.settle()
    this.rule()
    this.mood = this.goal
    this.stir.clear()
  }

  // A cut to the hollow, one step closer with every beat of the heart
  camera(): Shot | null {
    const { act, t } = this
    const [x, floor] = this.spot
    if (act.kind === 'answer' && act.result.caught) {
      const { tier } = act.guest.species
      return gradeOf(tier) >= 5 && t >= GIVES && t < cheerFor(tier) - 0.5 ? { zoom: 4 / 3, at: [x, floor - 20] } : null
    }
    if (act.kind !== 'reveal') return null
    const { grade, entrances, named } = act.script
    if (isGreatest(grade) && t >= entrances.at(-1)!.land && t < named) return { zoom: 4 / 3, at: [x, floor - 20] }
    const shot = closeUps(act.script).find(({ from, to }) => t >= from && t < to)
    const steps = shot?.beats.filter((beat) => beat <= t).length ?? 0
    return steps ? { zoom: 1 + steps / 3, at: [x + HOLLOW[0], floor - 46] } : null
  }

  private get carving(): Carving {
    const { act, t, standing } = this
    if (act.kind === 'call') return { kind: 'idle', called: t }
    if (act.kind === 'reveal') {
      const { script } = act
      const { reached, fresh } = momentAt(script, t)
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
    const last = script.entrances.at(-1)!
    const power = (0.35 + 0.65 * during(t, script.told, script.turned)) * (1 - during(t, last.leap, last.land))
    if (this.elsewhere && t > script.told) return
    const color = t < script.told ? tierLight(Math.max(1, momentAt(script, t).reached) as Guest['tier']) : tierLight(script.tier)
    const tint = lifted(color, 0.2)
    drawGlow(ctx, x, y - 42, 66, dimmed(tint, 0.8), power)
    drawGlow(ctx, x, y - 34, 40, dimmed(tint, 0.5), power)
  }

  // Some never set foot in the hollow
  private get elsewhere() {
    const { act } = this
    return act.kind === 'reveal' && soloOf(act.cast.find(({ id }) => id === act.script.entrances.at(-1)!.id)!.species.sprite)?.elsewhere === true
  }

  private drawOmen(ctx: Ctx, x: number, y: number) {
    const { act, t } = this
    if (act.kind !== 'reveal' || act.script.grade < 3 || this.elsewhere) return
    const { script } = act
    const last = script.entrances.at(-1)!
    const rise = glide(during(t, script.told, last.leap))
    const fade = 1 - during(t, last.land - 0.1, last.land + 0.5)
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
  private drawVeiled(ctx: Ctx, veil: string | null, paint: (ctx: Ctx) => void) {
    if (!veil) return paint(ctx)
    const { near, glass, view: { width, height } } = this
    for (const sheet of [near, glass]) sheet.ctx.clearRect(0, 0, width, height)
    paint(near.ctx)
    glass.ctx.drawImage(near.canvas, 0, 0)
    near.ctx.globalCompositeOperation = 'multiply'
    near.ctx.fillStyle = veil
    near.ctx.fillRect(0, 0, width, height)
    near.ctx.globalCompositeOperation = 'destination-in'
    near.ctx.drawImage(glass.canvas, 0, 0)
    near.ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(near.canvas, 0, 0)
  }

  // Lights that no dusk can dim
  private drawLights(ctx: Ctx, x: number, y: number) {
    this.drawOmen(ctx, x, y)
    this.spiral.draw(ctx, x, y - 6, this.time, this.carving)
    this.hangings.drawShine(ctx, x, y - 6, this.mood.charms, this.time)
  }

  draw(ctx: Ctx) {
    const { time, view, mood, act, t, ruler } = this
    const [cx, floor] = this.spot
    const y = floor + this.stir.jolt
    // Near things move more than far ones
    const slide = (depth: number) => cx - Math.round(this.gaze * depth)
    const x = slide(3)
    const element = ruler?.elements[0] ?? null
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
    this.drawVeiled(ctx, veil, (pen) => this.grass.draw(pen, this.layout.hollow, x, y, time))
    this.company.drawInside(ctx, x, y + FEET, view)
    this.drawVeiled(ctx, veil, (pen) => this.drawTrees(pen, x, y, slide))
    // The northern light comes down between the trees
    if (aurora) drawAurora(ctx, { width: view.width, horizon: y - 62, time, power: aurora * (act.kind === 'reveal' ? 0.62 : 0.3) })
    this.shafts.draw(ctx, x, y + 26, time, 1 - Math.min(1, mood.dusk * 2 + mood.night))
    this.drawLights(ctx, x, y)
    this.offer.drawLight(ctx, act, t, x, y + FEET)
    if (mood.flood < 0.5) this.stir.drawRings(ctx, x, y + FEET)
    this.company.drawOutside(ctx, x, y + FEET, view)
    this.offer.draw(ctx, act, t, x, y + FEET)
    drawMirror(ctx, this.glass, view, y + WATER, mood.flood, time)
    if (mood.flood >= 0.5) this.stir.drawRings(ctx, x, y + FEET)
    this.drawVeiled(ctx, veil, (pen) => this.drawNear(pen, x, y, 1 - mood.flood))
    this.stir.drawMotes(ctx, x, y + FEET)
    this.flies.draw(ctx, x, y, time)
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
