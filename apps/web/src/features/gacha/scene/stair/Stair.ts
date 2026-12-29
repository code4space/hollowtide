import type { EncounterView, ShadowView, Tier, Touch } from '@hollowtide/contracts'
import { loadArt, type Art } from '../../../../stage/art'
import { clamp, during, glide, type Ctx, type RGB, type Spot } from '../../../../stage/canvas'
import type { View } from '../../../../stage/view'
import { PART } from '../../join/partScript'
import { LAID } from '../../show/deciding'
import type { Act, Director } from '../../show/Director'
import { gradeOf, momentAt, type Grade } from '../../show/script'
import { Bait, LANDS, LOST } from '../Bait'
import { BaseHollow, guestOf, type ActOf } from '../BaseHollow'
import type { Guest } from '../Company'
import { FEET, floorOf, SEAT } from '../layout'
import { mannerFor } from '../manners'
import { veilOf } from '../mood'
import { partingOf } from '../partings'
import { css, lifted, tierLight } from '../tierLight'
import { risingOf } from './arrivals'
import { Bubbles } from './Bubbles'
import { Depth, type Climb } from './Depth'
import { Dive } from './Dive'
import { WATER } from './door'
import { Lamps } from './Lamps'
import { stairLayoutFor, type StairLayout } from './layout'
import { rippled } from './rippled'
import { FLAT } from './ripples'
import { Roots } from './Roots'
import { drawUnder, Shadows } from './Shapes'
import { Surface } from './Surface'
import { LAMP_ACROSS, onStair, ROUNDS, SHAPES } from './well'

const BLACK = '#03060d'
const GLASS: RGB = [150, 236, 226]
// Where guests come out of the water
const [GX, GY]: Spot = [SEAT[0], SEAT[1] + FEET]
// Seconds until the lamp goes under, and until it is at the bottom
const [SET, SINKS] = [0.3, 1.5]
// After that light goes on running down, for as long as it takes
const EVERY = 1.15
const DOWN = 24
const SHINES = 3
const TREMBLES: Record<Grade, number> = { 1: 0, 2: 0.06, 3: 0.12, 4: 0.18, 5: 0.24, 6: 0.36 }
// How far up the light of each grade reaches in the end, in rounds from the bottom
const HEIGHTS: Record<Grade, number> = { 1: 1.2, 2: 2, 3: 3, 4: 4, 5: 5, 6: 5 }
const POWERS: Record<Grade, number> = { 1: 0.35, 2: 0.5, 3: 0.7, 4: 0.85, 5: 1, 6: 1 }
const NO_LIGHT: Climb = { color: GLASS, height: 0, power: 0 }
const FAR = 150
// Seconds in which the shape makes room for whoever it was
const FADES = 0.3
// Before anything is told, the water moves without a reason
const STIRS = [0.1, 0.4, 0.68] as const

// The Sunken Stair: a flooded well, and lamps that never went out
export class Stair extends BaseHollow {
  protected readonly focus = { door: [0, 2], landing: [0, -20] } as const
  protected override readonly finish = rippled
  private readonly surface = new Surface(this.random)
  private readonly shades = new Shadows()
  private readonly bubbles = new Bubbles()
  private readonly bait = new Bait()
  private readonly lamps: Lamps
  private readonly roots: Roots
  private readonly depth: Depth
  private readonly dive: Dive
  private layout!: StairLayout
  private climb = NO_LIGHT
  // How far the stone has come out, 1 is dry
  private stone = 0
  private side = 1
  private waiting: Grade | null = null
  private tint: RGB = GLASS
  private stirred = 0
  // Reduced motion
  private calm = false

  static open = async (director: Director) => new Stair(await loadArt('stair'), director)

  constructor(art: Art, director: Director) {
    super(art, director, WATER)
    this.lamps = new Lamps(art)
    this.roots = new Roots(art, this.random, (at) => this.surface.drop(at))
    this.depth = new Depth(art)
    this.dive = new Dive(art)
  }

  protected arrange(view: View) {
    this.layout = stairLayoutFor(view)
    const { build, roots, pool } = this.layout
    this.lamps.look(build)
    this.depth.look(build)
    this.roots.look(roots, this.spot[1])
    this.shades.look(this.layout)
    this.bait.look([-Math.min(70, view.width * 0.3), view.height * floorOf(view)], [pool[0], pool[1] - FEET])
  }

  // ---- What the page asks for ----

  shadows = (pair: readonly ShadowView[] | null, tier?: Tier) => {
    if (pair && !this.shades.here) this.surface.ring([0, GY], 90, { count: 3 })
    this.shades.show(pair)
    this.waiting = pair && tier ? gradeOf(tier) : null
    if (tier) this.tint = tierLight(tier)
  }
  shadowSpots = () => this.shades.spots.map((spot) => this.onPage(spot))
  // The water gives away what waits in it, before anybody is called
  protected override get lurking() { return this.shades.here ? this.waiting : null }
  protected override get nook() { return this.layout.nook }

  // ---- What it answers ----

  protected override feel(at: Spot | null, before: Spot | null) {
    this.lamps.notice(at)
    if (!at || !before) return
    const moved = Math.hypot(at[0] - before[0], at[1] - before[1])
    this.roots.touch(at, at[0] - before[0])
    this.stirred += moved
    // A finger through the water
    if (this.stirred < 15 || at[1] < -40 || this.act.kind === 'approach') return
    this.stirred = 0
    this.surface.ring(at, 12 + Math.min(16, moved), { life: 1.3, power: 0.7 })
  }

  protected answer(verdict: Touch) {
    const at: Spot = [this.company.middle.x, GY]
    if (verdict === 'perfect') {
      this.lamps.flare(1)
      this.surface.ring(at, 190, { count: 3, wait: 0.13 })
    }
    if (verdict === 'good') {
      this.lamps.flare(0.45)
      this.surface.ring(at, 100)
    }
    if (verdict === 'missed') this.surface.ring(at, 46, { power: 0.5 })
    if (verdict === 'startled') {
      this.lamps.duck(0.8)
      this.roots.push(9)
      this.surface.splash([at[0] + 58, GY + 6], 0.3)
      this.surface.tremble(0.12)
    }
  }

  protected override begin(act: Act) {
    if (act.kind !== 'rest') this.bubbles.release()
    this.lamps.lean(0)
    if (act.kind === 'call') {
      this.side = this.random() < 0.5 ? -1 : 1
      this.shades.sink()
    }
    if (act.kind !== 'reveal') return
    if (!this.shades.call(act.guest.species.sprite)) this.shades.sink()
    if (act.guest.trail) this.bubbles.run([this.side * FAR, 34], [this.side * 20, 18])
  }

  protected happen(act: Act, dt: number) {
    if (act.kind === 'call') this.search(act)
    if (act.kind === 'reveal') this.unfold(act, dt)
    if (act.kind === 'bait' && this.passed(LAID)) this.surface.ring([LANDS[0], LANDS[1] + FEET], 30)
    if (act.kind === 'answer') this.reply(act)
  }

  // A light goes down the stair, and everybody it passes answers
  private search({ lure }: ActOf<'call'>) {
    const { t } = this
    if (this.passed(0)) {
      if (lure) this.surface.scatter(lure, [0, this.view.height * floorOf(this.view) * 0.7], Math.min(150, this.view.width * 0.42))
      else this.surface.ring(this.layout.offer, 34, { count: 2 })
    }
    if (this.passed(SET) && !lure) this.surface.splash(this.layout.offer, 0.16)
    const sunk = this.sunk
    if (sunk !== null) this.lamps.answer(sunk * ROUNDS)
    if (t > SINKS && Math.floor(t / EVERY) !== Math.floor(this.before / EVERY)) this.surface.ring([0, GY], 60, { count: 2 })
  }
  // Share of the stair the light has gone down
  private get sunk(): number | null {
    const { act, t } = this
    if (act.kind !== 'call' || t < SET || this.calm) return null
    if (t < SINKS) return during(t, SET, SINKS) ** 0.8
    return ((t - SINKS) % EVERY) / EVERY
  }

  private unfold({ script, guest }: ActOf<'reveal'>, dt: number) {
    const { t } = this
    const { hint, climb, told, turned, grade, named, entrance } = script
    const { leap } = entrance
    climb.forEach((at, i) => {
      if (!this.passed(at)) return
      this.surface.ring([0, GY], 34 + i * 16)
      this.roots.push(0.8 + i * 0.4)
    })
    // The wave of light touches every lamp on its way up
    const { fresh } = momentAt(script, t)
    if (fresh < 0.5) this.lamps.answer(ROUNDS * (1 - fresh / 0.5), 0.3)
    // One last ring, and then the greatest want no other
    if (this.passed(told) && grade > 2) this.surface.ring([0, GY], 130 + grade * 24, { count: grade > 4 ? 1 : grade - 1, wait: 0.2 })
    for (const share of STIRS) if (hint && this.passed(hint * share)) this.surface.ring([0, GY], 90, { count: 2, wait: 0.3 })
    this.lamps.lean(grade > 2 ? during(t, 0, hint) * (1 - during(t, leap, entrance.land)) : 0)
    if (this.passed(told) && guest.trail) this.surface.splash([this.side * 20, 24], 0.1)
    if (t > told && t < leap && this.random() < dt * (3 + grade * 5)) this.surface.bubble([(this.random() - 0.5) * 60, GY + (this.random() - 0.5) * 14])
    if (t > turned && grade >= 5 && this.random() < dt * 26) this.surface.mote((this.random() - 0.5) * this.view.width * 0.8, 10 + this.random() * 50, css(lifted(tierLight(script.tier), 0.4)), 16)
    if (this.passed(named) && grade > 3) this.lamps.flare(0.8)
  }

  private reply({ guest, charm, result, join }: ActOf<'answer'>) {
    if (join) {
      if (join.idea !== 'hop' || !this.passed(join.reveal)) return
      this.lamps.flare(1)
      this.surface.celebrate(tierLight(guest.species.tier), charm)
      return
    }
    if (result.escaped) {
      const { waits, lasts } = partingOf(guest.nature)
      if (this.passed(waits + lasts * 0.35)) this.surface.splash([this.leavesTo(guest) * 62, GY + 4], 0.36)
      if (this.passed(PART.trail)) this.bubbles.run([this.leavesTo(guest) * 74, GY + 8], [this.leavesTo(guest) * Math.min(this.company.away, 210), GY + 20], true)
      return
    }
    const manner = mannerFor(guest.id, guest.refusals)
    if (!this.passed(LOST[manner])) return
    if (manner === 'kick') this.surface.splash(this.layout.pool, 0.4)
    if (manner === 'sneeze') this.surface.sneeze()
    if (manner === 'bite') this.surface.crumbs(charm)
  }
  private leavesTo = ({ nature }: EncounterView) => (partingOf(nature).to === 'right' ? 1 : -1)

  protected land({ role }: Guest, grade: Grade) {
    const heavy = clamp((grade - 1) / 5 + (role === 'Tanker' ? 0.25 : 0))
    this.surface.splash([GX, GY + 14], 0.12 + heavy * 0.8)
    this.surface.tremble(TREMBLES[grade] + (role === 'Tanker' ? 0.1 : 0))
    this.roots.push(3 + heavy * 9)
  }
  protected override chordEnds() {
    if (this.mood.flood > 0.5) this.surface.ring([0, GY], 230, { count: 2, wait: 0.3, life: 3 })
  }

  // ---- Its own small lives ----

  private get isStill() { return this.mood.flood > 0.5 }
  private get isAsleep() { return this.act.kind === 'reveal' || this.act.kind === 'decide' }

  protected animate(dt: number) {
    const { mood, time } = this
    this.calm = false
    this.surface.step(dt)
    this.roots.step(dt, time, this.isStill && this.act.kind === 'reveal')
    this.lamps.step(dt, mood.night, mood.dusk)
    this.depth.step(dt, this.isAsleep)
    this.shades.step(dt)
    this.bubbles.step(dt)
    this.stone = this.stoneAt(dt)
    const goal = this.light
    const share = 1 - Math.exp(-dt * (goal.power > this.climb.power ? 7 : 1.6))
    this.climb = { color: goal.power ? goal.color : this.climb.color, height: this.climb.height + (goal.height - this.climb.height) * share, power: this.climb.power + (goal.power - this.climb.power) * share }
  }
  protected still() {
    this.calm = true
    // A calm reveal may be over before anybody has seen it
    if (this.standing) this.shades.sink()
    this.surface.clear()
    this.bubbles.clear()
    this.roots.settle()
    this.shades.settle()
    this.lamps.settle(this.mood.night, this.mood.dusk)
    this.climb = this.light
    this.stone = this.standing || this.script ? 1 : 0
  }

  // It comes up under whoever arrives, and goes down once nobody needs it
  private stoneAt(dt: number) {
    const { act, t, script } = this
    if (act.kind === 'reveal' && script) {
      const { leap, land } = script.entrance
      const [from, to] = risingOf(guestOf(act.guest)).stone
      return glide(during((t - leap) / (land - leap), from, to))
    }
    const needed = this.standing !== null || (act.kind === 'answer' && !act.result.caught && t < partingOf(act.guest.nature).waits + 1.2)
    return clamp(this.stone + (needed ? dt * 2.6 : -dt * 2.2))
  }

  // How far up the light has climbed, and in whose colour
  private get light(): Climb {
    const { script, t, standing, act } = this
    if (act.kind === 'call') return { color: GLASS, height: 0.8, power: 0.4 * during(t, 0.6, 1.6) }
    if (script) {
      const { reached } = momentAt(script, t)
      if (!reached) return { color: GLASS, height: 0.6, power: 0.25 * during(t, 0, script.hint) }
      const { grade } = script
      const color = tierLight(reached as Tier)
      if (t < script.told) return { color, height: 0.7 + reached * 0.28, power: 0.55 }
      // The greatest wait until every lamp is out
      const open = grade >= 5 ? glide(during(t, script.turned - (grade === 5 ? 0.4 : 0), script.entrance.leap)) : during(t, script.told, script.turned)
      return { color, height: Math.max(0.7, HEIGHTS[grade] * open), power: 0.5 + (POWERS[grade] - 0.5) * open }
    }
    const grade = standing ? gradeOf(standing.tier) : this.lurking
    if (!grade) return { ...NO_LIGHT, color: this.climb.color }
    const color = standing ? tierLight(standing.tier) : this.tint
    return { color, height: HEIGHTS[grade] * (standing ? 0.8 : 1), power: POWERS[grade] * (standing ? 0.6 : 0.9) }
  }

  // ---- The picture ----

  protected paint(ctx: Ctx) {
    const { time, view, mood, act, t, element, climb, layout: { build }, spot: [cx, floor] } = this
    const y = floor + this.surface.jolt
    const slide = (depth: number) => cx - Math.round(this.gaze * depth)
    const x = slide(3)
    const veil = veilOf(mood, element)
    ctx.fillStyle = BLACK
    ctx.fillRect(0, 0, view.width, view.height)
    this.veil.draw(ctx, veil, (pen) => this.drawWalls(pen, slide(2), y, build))
    this.depth.drawWell(ctx, x, y, time, 1.3 * (1 - mood.flood))
    this.depth.drawLantern(ctx, x, y, time, (1 - mood.night * 0.6) * (act.kind === 'call' ? 0.6 : 1))
    this.drawCarving(ctx, slide(2), y)
    this.depth.drawPale(ctx, x, y, time)
    this.depth.drawClimb(ctx, x, y, climb, time)
    this.lamps.draw(ctx, x, y, time)
    this.drawOffer(ctx, x, y)
    this.shades.draw(ctx, x, y, time)
    this.drawComer(ctx, x, y)
    this.drawGlitter(ctx, x, y)
    this.surface.drawRings(ctx, x, y)
    this.drawFinding(ctx, x, y)
    this.bubbles.draw(ctx, x, y)
    // The stone rises through the reflection
    this.drawReflection(ctx, x + GX, y + GY)
    this.drawStone(ctx, x, y)
    this.bait.drawLight(ctx, act, t, x, y + FEET)
    this.drawTrust(ctx, x, y + FEET)
    this.company.drawOutside(ctx, x, y + FEET, view)
    this.bait.draw(ctx, act, t, x, y + FEET)
    this.roots.drawDrops(ctx, slide(4), y)
    this.veil.draw(ctx, veil, (pen) => this.drawRoots(pen, slide, y))
    this.surface.drawMotes(ctx, x, y)
    if (act.kind === 'approach') this.rings?.over(ctx)
    this.drawDark(ctx)
  }

  private drawWalls(ctx: Ctx, x: number, y: number, build: string) {
    const { art, time, mood } = this
    art.draw(ctx, `wall-${build}`, x, y)
    ctx.globalCompositeOperation = 'lighter'
    // One net of light fades into the next
    for (let net = 0; net < SHINES; net++) {
      const share = Math.max(0, Math.cos(((time * 0.22 + net / SHINES) % 1) * Math.PI * 2)) ** 1.4
      ctx.globalAlpha = share * (1 - mood.night * 0.7)
      if (share > 0.03) art.draw(ctx, `shine${net}-${build}`, x, y)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  // The spiral on the wall fills with light, from its middle to its end
  private drawCarving(ctx: Ctx, x: number, y: number) {
    const { climb: { color, height, power } } = this
    if (power < 0.06) return
    const line = this.art.marks(`wall-${this.layout.build}`, 'great')
    const until = Math.round(line.length * clamp(height / HEIGHTS[6]))
    ctx.fillStyle = css(lifted(color, 0.25))
    for (let i = 0; i < until; i++) {
      const [px, py] = line[i]!
      ctx.globalAlpha = clamp(power * (0.72 + Math.sin(this.time * 3 - i * 0.12) * 0.28))
      ctx.fillRect(x + px, y + py, i > until - 12 && height < 4.9 ? 2 : 1, 1)
    }
    ctx.globalAlpha = 1
  }

  // The lamp on the water, then under it
  private drawOffer(ctx: Ctx, x: number, y: number) {
    const { act, t, sunk, layout: { build, offer: [ox, oy] } } = this
    if (act.kind !== 'call') return
    if (t < SET || this.calm) {
      if (!act.lure) this.art.draw(ctx, 'float', x + ox, y + oy + (this.calm ? 0 : Math.round(Math.sin(t * 9))))
      return
    }
    if (sunk === null) return
    const [px, py] = onStair(SHAPES[build], sunk * (ROUNDS - 0.4), LAMP_ACROSS - 0.2)
    const from = during(t, SET, SET + 0.24)
    this.lamps.drawLoose(ctx, x + ox + (px - ox) * from, y + oy + (py - oy) * from, DOWN * (1 - sunk * 0.8), t < SINKS ? 1 : 0.6 * (1 - sunk))
  }

  // Whoever comes is a shape in the deep first
  private drawComer(ctx: Ctx, x: number, y: number) {
    const { script, t, act, time, company: { art } } = this
    if (!script || act.kind !== 'reveal' || !art || script.mirror !== null) return
    const { told, entrance: { leap, land } } = script
    const fallen = script.grade === 6 ? script.turned : told
    const near = glide(during(t, fallen, leap))
    const goes = during(t, leap, leap + Math.min(FADES, (land - leap) * 0.22))
    if (t < fallen || goes >= 1) return
    const angle = near * Math.PI * 1.5
    const far = 34 * (1 - near)
    drawUnder(ctx, art, act.guest.species.elements, { x: x + GX + Math.cos(angle) * far, y: y + GY + Math.sin(angle) * far * FLAT, size: 0.12 + near * 0.86, power: clamp(near * 2.4) * (1 - goes) }, time)
  }

  // Short lines of light, wherever the water lies flat
  private drawGlitter(ctx: Ctx, x: number, y: number) {
    const { time, view, mood } = this
    ctx.fillStyle = '#86c4bd'
    const count = Math.round(view.width / 14)
    for (let i = 0; i < count; i++) {
      const own = (i * 0.618034) % 1
      const power = clamp(Math.sin(time * (0.5 + own * 0.7) + i * 2.4)) * (0.5 - mood.night * 0.2)
      if (power < 0.06) continue
      ctx.globalAlpha = power
      ctx.fillRect(Math.round(x + (own - 0.5) * view.width), Math.round(y - 46 + ((i * 37) % 118)), 3 + (i % 4) * 2, 1)
    }
    ctx.globalAlpha = 1
  }

  private drawStone(ctx: Ctx, x: number, y: number) {
    const { stone, climb: { color, power }, time } = this
    if (stone <= 0.02) return
    const down = Math.round((1 - stone) * 22)
    ctx.globalAlpha = clamp(stone * 1.3)
    this.art.draw(ctx, 'drum', x + GX, y + GY + down)
    if (power > 0.06) {
      ctx.fillStyle = css(lifted(color, 0.3))
      this.art.marks('drum', 'spiral').forEach(([px, py], i) => {
        ctx.globalAlpha = clamp(stone * power * (0.8 + Math.sin(time * 2.6 - i * 0.16) * 0.3))
        ctx.fillRect(x + GX + px, y + GY + down + py, 1, 1)
      })
    }
    ctx.globalAlpha = 1
  }

  private drawRoots(ctx: Ctx, slide: (depth: number) => number, y: number) {
    this.roots.draw(ctx, slide(4), y)
    for (const { name, in: inset, up, right } of this.layout.near) this.art.draw(ctx, name, right ? this.view.width - inset + Math.round((1 - this.gaze) * 4) : inset - Math.round((1 + this.gaze) * 4), -up, { flip: right })
  }

  // Down through all of it, towards something that has already seen you
  protected override dream(ctx: Ctx, share: number) {
    if (!Dive.shows(share)) return false
    this.dive.draw(ctx, this.view, this.layout.build, share, this.time, { art: this.company.art, elements: this.ruler?.elements ?? ['tide'] })
    return true
  }
}
