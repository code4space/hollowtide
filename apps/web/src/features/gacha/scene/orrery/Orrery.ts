import type { Element, EncounterView, Tier, Touch } from '@hollowtide/contracts'
import { loadArt, type Art } from '../../../../stage/art'
import { clamp, type Ctx, type RGB, type Spot } from '../../../../stage/canvas'
import { drawGlow } from '../../../../stage/glow'
import { bar } from '../../../../stage/strokes'
import type { View } from '../../../../stage/view'
import { PART } from '../../join/partScript'
import { LAID } from '../../show/deciding'
import type { Act, Director } from '../../show/Director'
import { gradeOf, type Grade } from '../../show/script'
import { Bait, CHARM_COLORS, LANDS, LOST } from '../Bait'
import { BaseHollow, type ActOf } from '../BaseHollow'
import type { Guest } from '../Company'
import { FEET, floorOf, SEAT } from '../layout'
import { mannerFor } from '../manners'
import { veilOf } from '../mood'
import { partingOf } from '../partings'
import { css, lifted, tierLight } from '../tierLight'
import { drawStar, NIGHT_GOLD, puffs } from './arrivals'
import { brassed } from './brassed'
import { Dome } from './dome'
import { Giant } from './Giant'
import { Heights } from './Heights'
import { orreryLayoutFor, type OrreryLayout } from './layout'
import { Lens } from './Lens'
import { Mosaic } from './Mosaic'
import { aimOf, eased, lightsOf, poseOf } from './poses'
import type { Band } from './Raster'
import { Rings, RING_COUNT, type Pose } from './Rings'
import { Runner } from './Runner'
import { LEANS, MIDDLE, STANDS } from './space'
import { Stardust } from './Stardust'
import { Tinted } from './Tinted'
import { Wanderer } from './Wanderer'
import { Weather } from './Weather'
import { Wind } from './Wind'

const [WARM, FLAME]: [RGB, RGB] = [[128, 82, 34], [150, 92, 32]]
const PLAIN: RGB = [255, 255, 255]
const HEAVY: Record<Grade, number> = { 1: 0, 2: 0.04, 3: 0.1, 4: 0.16, 5: 0.24, 6: 0.34 }
// Seconds between two sparks at rest, and while somebody searches
const SPARKS = { rest: 1.9, busy: 0.3 }
const GUSTS = 0.8
// How much faster the clouds run while the lens looks for gale
const GALE = 5
const FAR = 160
// The ring that has come down
const BROKEN = { radius: 25, gap: 0.24, depth: -62 }
const near = { a: { name: 'shard-a', in: 22, down: 12 }, b: { name: 'shard-b', in: 24, down: 10 } }

// Brass keeps some of its own warmth, whatever the hour
const KEEPS = 0.42
const dyeOf = (veil: string | null): RGB => (veil ? (veil.match(/\d+/g)!.map((c) => Number(c) + (255 - Number(c)) * KEEPS) as unknown as RGB) : PLAIN)
// Where it lays down what it has brought back
const GIFT: Spot = [34, 22]

// The Broken Orrery: a cracked dome above the clouds, and works of brass that never stopped
export class Orrery extends BaseHollow {
  protected override readonly finish = brassed
  private readonly tinted: Tinted
  private readonly heights: Heights
  private readonly rings3d = new Rings()
  private readonly glass = new Lens()
  private readonly mosaic = new Mosaic()
  private readonly weather = new Weather()
  private readonly wind = new Wind(this.random)
  private readonly dust = new Stardust()
  private readonly bait = new Bait()
  private readonly giant = new Giant()
  private readonly runner = new Runner()
  private readonly wanderer = new Wanderer(this.random, (at) => this.wind.ring(at, 16, '#ffe9a8', { life: 0.5 }))
  private layout!: OrreryLayout
  private pose: Pose = poseOf({ kind: 'rest' }, 0, null)
  private side = 1
  private sparkIn = 1
  private gustIn = 0.4
  private touched: number | null = null
  // The page has said once where the lens points
  private isTold = false

  static open = async (director: Director) => new Orrery(await loadArt('orrery'), director)

  constructor(art: Art, director: Director, private readonly dome = new Dome()) {
    super(art, director, dome)
    this.tinted = new Tinted(art)
    this.heights = new Heights(art, this.tinted, this.random)
  }

  // It looks at the lens while the light gathers, then at whoever has come
  protected get focus() { return { door: [0, this.glass.spot[1] + 14], landing: [0, -20] } as const }
  protected override get nook() { return this.layout.nook }

  protected arrange(view: View) {
    this.layout = orreryLayoutFor(view)
    const [x, y] = this.spot
    this.rings3d.look(this.layout, view.width, x, y)
    this.glass.look(this.layout)
    this.bait.look([-Math.min(70, view.width * 0.3), view.height * floorOf(view)], [this.layout.gone[0], this.layout.gone[1] - FEET])
  }

  // ---- What the page asks for ----

  lens = (element: Element | null) => {
    this.glass.turnTo(element)
    if (this.isTold) return
    // It has stood there long before anybody came in
    this.isTold = true
    this.glass.settle(this.aim)
    this.weather.settle(element, this.isSearching)
  }
  private get isSearching() { return this.act.kind === 'call' || this.act.kind === 'reveal' }
  private get aim() { return aimOf(this.act, this.t) }

  // ---- What it answers ----

  protected override feel(at: Spot | null, before: Spot | null) {
    if (!at || !before) return void (this.touched = null)
    const [dx, dy] = [at[0] - before[0], at[1] - before[1]]
    this.wind.push(dx * 2.6)
    if (Math.abs(dx) > 3) this.wind.gust([at[0], at[1] + (this.random() - 0.5) * 20], { long: 24 + Math.min(40, Math.abs(dx) * 3), life: 0.7 })
    const ring = this.act.kind === 'approach' ? null : this.rings3d.near(at)
    if (ring === null) return void (this.touched = null)
    this.rings3d.push(ring, clamp((dx + dy) * 0.05, -2, 2))
    if (ring !== this.touched) this.rings3d.shake(ring, 0.6)
    this.touched = ring
  }

  protected answer(verdict: Touch) {
    const at: Spot = [this.company.middle.x, SEAT[1] + FEET]
    if (verdict === 'perfect') {
      this.glass.flare(1)
      this.sparkAll(3)
      this.wind.ring(at, 170, '#ffe9a8', { count: 3, wait: 0.1 })
    }
    if (verdict === 'good') {
      this.glass.flare(0.4)
      this.wind.ring(at, 90, '#ffe9a8')
    }
    if (verdict === 'missed') this.wind.ring(at, 40, '#8375b3')
    if (verdict === 'startled') {
      this.rings3d.shakeAll(1.2)
      this.heights.strike(1)
      this.wind.tremble(0.12)
    }
  }

  protected override begin(act: Act) {
    if (act.kind !== 'rest') this.dust.release()
    if (act.kind === 'call') {
      this.side = this.random() < 0.5 ? -1 : 1
      this.wanderer.clear()
    }
    if (act.kind === 'reveal' && act.guest.trail) this.dust.run([this.side * FAR, 34], [this.side * 14, 22])
  }

  protected happen(act: Act, dt: number) {
    if (act.kind === 'call') this.search(act)
    if (act.kind === 'reveal') this.unfold(act, dt)
    if (act.kind === 'bait' && this.passed(LAID)) this.wind.ring([LANDS[0], LANDS[1] + FEET], 24, '#ffe9a8')
    if (act.kind === 'answer') this.reply(act)
  }

  // The charm is thrown up into the light, or the light goes alone
  private search({ lure }: ActOf<'call'>) {
    if (!this.passed(0)) return
    if (lure) this.wind.spray([0, 20], 46, CHARM_COLORS[lure], { force: 190, life: 1.1, pull: 40, up: 1 })
    this.wind.push(this.side * 120)
    this.rings3d.shakeAll(0.4)
  }

  private unfold({ script, guest }: ActOf<'reveal'>, dt: number) {
    const { t } = this
    const { hint, climb, told, turned, grade, tier, named, entrance: { leap, land } } = script
    const ink = (step: number) => css(lifted(tierLight(Math.max(1, step) as Tier), 0.4))
    climb.forEach((at, i) => {
      if (!this.passed(at)) return
      this.rings3d.shake(i, 1)
      this.glass.flare(0.3 + i * 0.08)
      const [x, y] = this.rings3d.hoopOnPage(i)
      const reach = this.rings3d.radiusOf(i)
      for (const side of [-1, 1]) this.wind.spray([x + side * reach, y], 5 + i, ['#ffffff', ink(i + 1)], { force: 50, life: 0.5 })
    })
    if (hint && t < hint && grade === 6) this.rings3d.shakeAll(0.35)
    if (hint && this.passed(hint * 0.5) && grade > 3) this.heights.strike(1)
    if (this.passed(told)) {
      this.wind.ring([0, MIDDLE], 60 + grade * 26, tierLight(tier), { count: Math.min(3, grade) })
      if (grade > 2 && grade < 6) this.sparkAll(grade)
      this.wind.tremble(grade === 6 ? 0.4 : 0)
      if (guest.trail) this.wind.spray([this.side * 14, 22], 12, ['#ffe9a8', '#ffffff'])
    }
    const isRunning = grade === 6 && t > told && t < told + (turned - told) * 0.22
    if (isRunning && this.random() < dt * 14) this.sparkAll(2)
    // Light climbs up along the shaft before anybody falls down through it
    if (grade < 6 && t > told && t < leap && this.random() < dt * (6 + grade * 9)) this.wind.mote([(this.random() - 0.5) * 70, MIDDLE + (this.random() - 0.5) * 20], ink(tier), { vy: -40 - this.random() * 70, life: 1.1, size: this.random() > 0.7 ? 2 : 1 })
    if (grade >= 5 && t > leap && t < land && this.random() < dt * 3) this.heights.strike(0.7 + this.random() * 0.3)
    if (this.passed(named) && grade > 3) this.sparkAll(3)
  }

  private reply({ guest, charm, result, join }: ActOf<'answer'>) {
    if (join) {
      if (join.idea === 'hop' && this.passed(join.reveal)) this.celebrate(tierLight(guest.species.tier), CHARM_COLORS[charm])
      return
    }
    if (result.escaped) {
      if (this.passed(PART.trail)) this.leaveTrail(guest)
      return
    }
    const manner = mannerFor(guest.id, guest.refusals)
    if (!this.passed(LOST[manner])) return
    // A long way down, and then a small light
    if (manner === 'kick') this.heights.strike(0.8, 0.08)
    if (manner === 'sneeze') {
      this.rings3d.shakeAll(1)
      for (let i = 0; i < RING_COUNT; i++) this.rings3d.push(i, -3 - (i % 3))
      this.wind.push(-240)
      for (let i = 0; i < 7; i++) this.wind.gust([20 - i * 12, -30 + i * 7], { long: 60, life: 0.8, ink: '#f0ecff' })
    }
    if (manner === 'bite') this.wind.spray([LANDS[0] + 14, LANDS[1] - 18], 16, CHARM_COLORS[charm], { force: 46, life: 0.7 })
  }
  private celebrate(color: RGB, inks: readonly string[]) {
    this.glass.flare(1)
    this.sparkAll(5)
    for (let i = 0; i < RING_COUNT; i++) this.rings3d.push(i, 4)
    this.wind.ring([0, SEAT[1] + FEET], 190, lifted(color, 0.3), { count: 3 })
    this.wind.spray([0, -20], 60, ['#ffffff', css(lifted(color, 0.3)), ...inks], { force: 150, life: 1.3, pull: 110 })
  }
  private leaveTrail({ nature }: EncounterView) {
    const { to } = partingOf(nature)
    if (to === 'hollow') this.dust.run([-10, 20], [this.dome.at[0] + 20, 28])
    else this.dust.run([0, 18], [(to === 'right' ? 1 : -1) * this.company.away, 6], 40)
  }

  protected land({ role }: Guest, grade: Grade) {
    const heavy = clamp((grade - 1) / 5 + (role === 'Tanker' ? 0.25 : 0))
    this.wind.tremble(HEAVY[grade] + (role === 'Tanker' ? 0.1 : 0))
    this.rings3d.shakeAll(0.5 + heavy)
    for (let i = 0; i < RING_COUNT; i++) this.rings3d.push(i, (i % 2 ? -1 : 1) * heavy * 5)
    this.wind.spray([SEAT[0], SEAT[1] + FEET], 10 + Math.round(heavy * 40), ['#c6b9dc', '#ffffff', '#ffe9a8'], { force: 50 + heavy * 90, life: 0.8 })
    if (grade >= 4) this.heights.strike(1)
  }
  protected override chordEnds() {
    this.wind.ring([0, MIDDLE], 200, '#ffe9a8', { count: 2, wait: 0.3, life: 2.4 })
    this.sparkAll(4)
  }

  // Lightning from one world to the next
  private sparkAll(count: number) {
    const { beads } = this.rings3d
    for (let i = 0; i < count; i++) {
      const from = Math.floor(this.random() * beads.length)
      this.wind.arc(beads[from]!, beads[(from + 1 + Math.floor(this.random() * 2)) % beads.length]!)
    }
  }

  // ---- Its own small lives ----

  private get grade(): Grade | null { return this.standing ? gradeOf(this.standing.tier) : null }

  protected animate(dt: number) {
    const { act, t, script } = this
    this.pose = eased(this.pose, poseOf(act, t, this.grade), dt)
    this.rings3d.step(dt, this.pose)
    this.glass.step(dt, this.aim)
    this.weather.step(dt, this.glass.wants, this.isSearching)
    this.heights.step(dt, 1 + this.wind.speed / 40 + this.weather.blows * GALE)
    this.wind.step(dt)
    this.dust.step(dt)
    this.wanderer.step(dt, act.kind === 'rest')
    this.breathe(dt, act.kind === 'call' || (script !== null && t < script.entrance.land))
  }
  private breathe(dt: number, isBusy: boolean) {
    const { view: { width, height }, spot: [, floor], act } = this
    if ((this.gustIn -= dt) < 0) {
      const { blows } = this.weather
      this.gustIn = GUSTS * (0.4 + this.random()) * (isBusy ? 0.4 : 1) * (1 - blows * 0.55)
      const ahead = this.wind.speed < 0 ? 1 : -1
      this.wind.gust([ahead * width * (0.1 + this.random() * 0.4), -this.random() * floor * 0.8 + (height - floor) * 0.3], { long: 30 + this.random() * 50, life: 1.1, bend: 4 + this.random() * 8, ink: this.random() < blows * 0.7 ? '#9af0d0' : this.random() > 0.5 ? '#aeb4ee' : '#e4e2ff' })
    }
    // Small lights come down through the crack
    if (this.random() < dt * 5 * this.weather.shines) this.wind.mote([(this.random() - 0.5) * width * 0.6, -40 - this.random() * floor * 0.5], this.random() > 0.4 ? '#ffe9a8' : '#ffffff', { vy: 9 + this.random() * 12, life: 3, sway: 7 })
    // No surprise while somebody has to look at the rings
    if (act.kind === 'approach' || act.kind === 'decide' || (this.sparkIn -= dt) > 0) return
    const { crackles } = this.weather
    this.sparkIn = (isBusy ? SPARKS.busy : SPARKS.rest) * (0.4 + this.random() * 1.2) * (1 - crackles * 0.6)
    this.sparkAll(1)
    if (this.random() < crackles * 0.3) this.heights.strike(0.6 + this.random() * 0.4, clamp(0.5 + this.glass.spot[0] / width))
  }
  protected still() {
    this.wind.clear()
    this.dust.clear()
    this.wanderer.clear()
    this.heights.settle()
    this.pose = poseOf(this.act, this.t, this.grade)
    this.rings3d.settle(this.pose)
    // Nothing swings to and fro, so it looks straight down
    this.glass.settle(this.act.kind === 'call' ? aimOf(this.act, 0) : this.aim)
    this.weather.settle(this.glass.wants, this.isSearching)
  }

  // ---- The picture ----

  protected paint(ctx: Ctx) {
    const { time, view, mood, act, t, element, script, spot: [cx, floor] } = this
    const y = floor + this.wind.jolt
    const slide = (depth: number) => cx - Math.round(this.gaze * depth)
    const x = slide(3)
    const veil = veilOf(mood, element)
    const weather = { night: mood.night, flood: mood.flood, wind: this.wind.speed }
    this.heights.drawFar(ctx, view, cx, y, time, weather, slide)
    this.weather.draw(ctx, slide(1), y, this.layout.rail, time)
    this.tinted.wear(veil)
    this.drawPlace(ctx, slide, x, y, weather)
    this.mosaic.draw(ctx, x, y, lightsOf(act, t, this.shining, time), this.glass.pool, time, this.rings3d.isDue(time))
    this.drawLamps(ctx, x, y)
    this.wind.drawRings(ctx, x, y)
    this.glass.drawBeam(ctx, x, y, time)
    const falls = script !== null && t >= script.entrance.leap && t < script.entrance.land
    this.drawGate(ctx, x, y)
    this.rings3d.draw(ctx, x, y, dyeOf(veil), time, [this.broken, ...this.glass.bands], falls)
    this.drawSun(ctx, x, y)
    this.glass.drawGlass(ctx, x, y)
    this.wind.drawArcs(ctx, x, y)
    this.drawGiant(ctx, x, y)
    this.drawFinding(ctx, x, y)
    this.dust.draw(ctx, x, y)
    this.wanderer.draw(ctx, x, y, time)
    if (this.isGiven) drawStar(ctx, x + GIFT[0], y + GIFT[1] - Math.abs(Math.sin(time * 1.6)) * 3, 4, NIGHT_GOLD, time)
    this.bait.drawLight(ctx, act, t, x, y + FEET)
    this.drawTrust(ctx, x, y + FEET)
    this.dome.ferry = null
    this.company.drawOutside(ctx, x, y + FEET, view)
    this.drawFerry(ctx, x, y + FEET)
    if (falls) this.rings3d.drawFront(ctx, x, y)
    this.bait.draw(ctx, act, t, x, y + FEET)
    this.wind.drawAir(ctx, x, y)
    this.drawEdges(ctx, y, weather)
    if (act.kind === 'approach') this.rings?.over(ctx)
    this.drawDark(ctx)
  }

  private get shining() { return this.standing && { grade: gradeOf(this.standing.tier), tier: this.standing.tier } }

  private drawPlace(ctx: Ctx, slide: (depth: number) => number, x: number, y: number, weather: Parameters<Heights['drawNear']>[3]) {
    const { tinted, view, layout } = this
    this.heights.drawSailors(ctx, view, slide(2), y)
    // At night the shell turns to glass
    ctx.globalAlpha = 1 - weather.night * 0.72
    tinted.draw(ctx, 'dome', slide(2), y)
    ctx.globalAlpha = 1
    this.glass.drawRail(ctx, x, y, tinted)
    this.heights.drawNear(ctx, view, y, weather)
    tinted.draw(ctx, 'floor', x, y)
    this.drawChain(ctx, x, y)
    for (const { name, x: px, y: py, flip } of layout.props) tinted.draw(ctx, name, x + px, y + py, { flip })
    tinted.draw(ctx, 'lamp', x + layout.lamp[0], y + layout.lamp[1])
  }

  private get sway(): number { return Math.sin(this.time * 0.9) * 0.05 + this.wind.speed / 2600 }
  private get broken(): Band {
    const { hangs: [hx, hy], size } = this.layout
    const swing = this.sway
    const depth = BROKEN.depth
    return {
      middle: [hx + swing * 46, (MIDDLE - hy + depth * LEANS) / STANDS, depth], radius: BROKEN.radius * size, half: 2, deep: 2.6, axis: [Math.sin(0.5 + swing * 3), 0.14, Math.cos(0.5 + swing * 3)], from: [Math.sin(2.2 + swing), Math.cos(2.2 + swing), 0],
      lit: 0, glow: 0, gap: BROKEN.gap, ticks: 20, warm: 0.7,
    }
  }
  private drawChain(ctx: Ctx, x: number, y: number) {
    const { hangs: [hx, hy], hook: [kx, ky], size } = this.layout
    const to: Spot = [x + hx + this.sway * 30, y + hy - BROKEN.radius * size * 0.8]
    bar(ctx, [x + kx, y + ky], to, this.tinted.inkOf('#42261c'), 2)
    bar(ctx, [x + kx, y + ky], to, this.tinted.inkOf('#9b6a28'))
  }

  private drawLamps(ctx: Ctx, x: number, y: number) {
    const [lx, ly] = this.layout.lamp
    const flicker = 0.86 + Math.sin(this.time * 7) * 0.05 + Math.sin(this.time * 11.3) * 0.05
    drawGlow(ctx, x + lx, y + ly - 41, 46, FLAME, flicker)
    drawGlow(ctx, x + lx, y + ly - 41, 18, FLAME, flicker)
  }
  private drawSun(ctx: Ctx, x: number, y: number) {
    const [sx, sy] = this.rings3d.sunAt
    const power = this.pose.sun
    drawGlow(ctx, x + sx, y + sy, Math.round(58 * this.layout.size), WARM, power * (0.62 + Math.sin(this.time * 2) * 0.06))
    drawGlow(ctx, x + sx, y + sy, 14, FLAME, power)
  }

  // Whoever comes at tier 8 brings the star back to your feet
  private get isGiven() {
    const { script, t, grade } = this
    return script ? script.grade === 6 && t >= script.entrance.land + 0.3 : grade === 6
  }

  // Behind the largest ring lies another sky
  private drawGate(ctx: Ctx, x: number, y: number) {
    const { pose: { chosen }, time, art } = this
    if (chosen === null) return
    const { at: [gx, gy], reach } = this.rings3d.gate
    const [cx, cy] = [Math.round(x + gx), Math.round(y + gy)]
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, reach, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = '#080616'
    ctx.globalAlpha = 0.72
    ctx.fillRect(cx - Math.ceil(reach), cy - Math.ceil(reach), Math.ceil(reach) * 2, Math.ceil(reach) * 2)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'lighter'
    art.draw(ctx, 'galaxy', cx, cy + Math.round(Math.sin(time * 0.5) * 2))
    ctx.restore()
    drawGlow(ctx, cx, cy, Math.round(reach * 0.5), [96, 66, 120], 0.6 + Math.sin(time * 1.3) * 0.12)
  }

  private drawGiant(ctx: Ctx, x: number, y: number) {
    const { script, t, time, company: { art }, element, spot: [, high] } = this
    if (!script || !art || script.mirror === null) return
    this.giant.draw(ctx, art, script, t, { x, y: y + 6, high: Math.min(high, 190), color: element ? this.glass.pool.color : PLAIN, time })
  }

  // The small cloud under whoever leaves
  private drawFerry(ctx: Ctx, x: number, y: number) {
    const { ferry } = this.dome
    if (ferry && ferry.show > 0.02) puffs({ ctx, x, y, time: this.time }, [ferry.x, SEAT[1] - ferry.lift + 3], 26, 1 - ferry.show)
  }

  // Closest to the eye
  private drawEdges(ctx: Ctx, y: number, weather: Parameters<Heights['drawNear']>[3]) {
    const { tinted, view } = this
    this.heights.drawBelow(ctx, view, y, weather)
    if (view.tall) return
    const shift = Math.round(this.gaze * 6)
    tinted.draw(ctx, near.a.name, near.a.in - shift, view.height + near.a.down)
    tinted.draw(ctx, near.b.name, view.width - near.b.in - shift, view.height + near.b.down, { flip: true })
  }

  protected override dream(ctx: Ctx, share: number) {
    this.runner.draw(ctx, this.view, share, this.time)
    return true
  }
}
