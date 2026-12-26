import type { CornerId } from '@hollowtide/contracts'
import { Atlas } from '../../hub/scene/atlas'
import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from '../../hub/scene/canvas'
import { drawShadow } from '../../hub/scene/crewView'
import type { SceneData } from '../../hub/scene/data'
import { drawGlow, FIRELIGHT, flicker, warmthAt } from '../../hub/scene/glow'
import { KinSheets } from '../../hub/scene/kinSheets'
import { blendAt, css, lightAt, type Light } from '../../hub/scene/light'
import { Particles } from '../../hub/scene/particles'
import type { Random } from '../../../life/random'
import { SPOTS, STALL, THINGS, type Thing } from '../coveMap'
import { stands } from '../ground'
import { CORNERS, COVE, surfaceAt, tideAt } from '../land'
import { Backdrop } from './backdrop'
import type { Camera, Lens } from './camera'
import type { SeaFolk } from './critters'
import { CLIFF_FEET, Floor, LEG_FEET, ring } from './floor'
import type { CoveFamiliar } from './familiar'
import type { Drawn, Guest, Living, Sound } from './living'
import { Sea } from './sea'
import { SETTING } from './setting'
import { Stems } from './stems'
import type { TideScene } from './tides'
import type { Walker } from './walker'
import { drawForeground } from './foreground'
import type { Oddities } from './wonders'

const [SHELF_X, SHELF_Y] = [898, 312]
const LANTERN = THINGS.find(({ sprite }) => sprite === 'lantern-post')!
// The hollow in the cliff, and the light that falls through its window
const CAVE = { x: 2022, half: 292, top: 116, floor: 300, rim: 0.16, dark: 0.4 }
const SHAFT = { left: 1996, top: 196, width: 224, height: 214, across: 116, slant: 62 }
// Close to us, so they pass faster
const NEAR = 1.32
const CLOSE: readonly { sprite: string; x: number; drop: number; corner?: CornerId }[] = [
  { sprite: 'near-reeds', x: 60, drop: 40 }, { sprite: 'near-leaves', x: 420, drop: 22 }, { sprite: 'near-reeds', x: 760, drop: 46 }, { sprite: 'near-rock', x: 1390, drop: 34 },
  { sprite: 'near-rock', x: 1960, drop: 40 }, { sprite: 'near-post', x: 2560, drop: 126, corner: 'jetty' }, { sprite: 'near-post', x: 3000, drop: 122, corner: 'jetty' },
]
const PRINT_LIFE = 9
const WET = 30

export interface Shot {
  camera: Camera
  time: number
  walker: Walker
  familiars: readonly CoveFamiliar[]
  living: readonly Living[]
  seaFolk: SeaFolk
  oddities: Oddities
  tide: TideScene | null
  market: boolean
  tideBack: boolean
  searched: ReadonlySet<string>
  finds: readonly string[]
  holds: string | null
  goal: { x: number; y: number; age: number } | null
}
interface Print { x: number; y: number; age: number; wet: boolean }

// Every layer of the Cove, back to front
export class Painter {
  readonly atlas: Atlas
  readonly sheets = new KinSheets()
  readonly bits: Particles
  readonly floor: Floor
  light!: Light
  private readonly backdrop: Backdrop
  private readonly sea = new Sea()
  private readonly stems: Stems
  private gloom: Sheet = makeSheet(1, 1)
  private shaft: Sheet = makeSheet(1, 1)
  private things: readonly Thing[] = []
  private open: readonly CornerId[] = []
  private prints: Print[] = []
  private dressed = ''
  private reach = 0

  constructor(data: SceneData, random: Random, sound: Sound) {
    this.atlas = new Atlas(data)
    this.bits = new Particles(random)
    this.floor = new Floor(this.atlas)
    this.backdrop = new Backdrop(this.atlas)
    this.stems = new Stems(this.atlas, sound)
  }

  // Recolouring is slow, skip what looks the same
  dress(lens: Lens, hour: number, open: readonly CornerId[]) {
    const light = lightAt(this.atlas.data, hour)
    const { from, to, share } = blendAt(hour)
    const key = [from, to, share.toFixed(2), light.lamps.toFixed(2), lens.width, lens.height, open.join()].join()
    if (key === this.dressed) return
    this.dressed = key
    this.light = light
    this.open = open
    this.things = THINGS.filter((thing) => stands(thing, open))
    for (const layer of [this.atlas, this.sheets, this.bits]) layer.relight(light)
    this.floor.relight(light, open)
    this.backdrop.frame(lens, light)
    this.sea.frame(lens.width, light)
    this.gloom = gloomOf(light)
    this.shaft = shaftOf(light)
  }

  print(x: number, y: number) {
    if (surfaceAt(x, y) !== 'sand') return
    this.prints.push({ x: Math.round(x), y: Math.round(y), age: 0, wet: y < tideAt(x) + WET })
    if (this.prints.length > 60) this.prints.shift()
  }

  // Calm stills the wind and the sea, but marks still fade
  step(dt: number, guests: readonly Guest[], tideBack: boolean, calm: boolean) {
    const wind = calm ? 0 : dt
    this.backdrop.step(wind, tideBack)
    this.floor.step(dt)
    this.bits.step(dt)
    this.stems.step(wind, this.things.filter(({ bend }) => bend), guests)
    for (const print of this.prints) print.age += dt * (print.wet ? 2 : 1)
    this.prints = this.prints.filter(({ age }) => age < PRINT_LIFE)
    this.reach += ((tideBack ? 6 : 0) - this.reach) * Math.min(1, dt)
  }

  draw(ctx: Ctx, shot: Shot) {
    const { camera, time, tideBack } = shot
    const { left, top, lens: { width } } = camera
    this.backdrop.paint(camera, time, tideBack)
    this.backdrop.draw(ctx, camera)
    this.sea.draw(ctx, this.backdrop.canvas, camera, time)
    ctx.save()
    ctx.translate(-left, -top)
    this.drawGround(ctx, shot)
    for (const { draw } of this.standing(shot, left, left + width)) draw(ctx)
    ctx.drawImage(this.gloom.canvas, CAVE.x - CAVE.half, CAVE.top)
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(this.shaft.canvas, SHAFT.left, SHAFT.top)
    ctx.globalCompositeOperation = 'source-over'
    this.drawLights(ctx, shot)
    for (const life of shot.living) life.glow?.(ctx, time)
    shot.tide?.glow?.(ctx, time)
    this.bits.draw(ctx, 0, 0, false)
    ctx.restore()
    this.drawClose(ctx, shot)
    ctx.save()
    ctx.translate(-left, -top)
    this.bits.draw(ctx, 0, 0, true)
    ctx.restore()
    shot.tide?.over?.(ctx, camera, time)
  }

  private drawGround(ctx: Ctx, shot: Shot) {
    const { camera, time, seaFolk, oddities, tide, walker, familiars, goal } = shot
    const [left, right] = [camera.left, camera.left + camera.lens.width]
    tide?.behind?.(ctx, camera, time)
    this.floor.drawCliff(ctx)
    if (right > CORNERS.jetty[0] - 40) seaFolk.drawBelow(ctx, time)
    this.sea.drawRocks(ctx, camera, time, CLIFF_FEET)
    this.floor.draw(ctx, left, right, time)
    this.sea.drawRocks(ctx, camera, time, LEG_FEET)
    this.sea.drawEdge(ctx, camera, time, Math.round(this.reach))
    if (this.open.includes('jetty')) oddities.drawBoard(ctx)
    drawForeground(ctx, camera, css(this.light.ink.one[3]!))
    this.drawPrints(ctx)
    this.floor.drawPools(ctx, time, (y) => {
      for (const one of familiars) upsideDown(ctx, one.y, y, () => one.draw(ctx, time))
      upsideDown(ctx, walker.y, y, () => this.drawDrifter(ctx, shot, false))
    })
    if (!goal) return
    ctx.fillStyle = css(this.light.ink.one[5]!)
    ctx.globalAlpha = Math.max(0, 1 - goal.age * 1.6)
    ring(ctx, goal.x, goal.y, 4 + goal.age * 16)
    ctx.globalAlpha = 1
  }

  private drawPrints(ctx: Ctx) {
    ctx.fillStyle = css(this.light.ink.one[3]!)
    this.prints.forEach(({ x, y, age }, i) => {
      ctx.globalAlpha = 0.3 * (1 - age / PRINT_LIFE)
      ctx.fillRect(x - 2, y + (i % 2 ? 2 : -1), 4, 2)
    })
    ctx.globalAlpha = 1
  }

  // Whoever stands lower on the picture stands in front
  private standing(shot: Shot, left: number, right: number): Drawn[] {
    const { time, walker, familiars, living, tide } = shot
    const near = ({ x }: { x: number }) => x > left - 100 && x < right + 100
    return [
      ...this.things.filter(near).map((thing): Drawn => ({ x: thing.x, y: thing.y, draw: (ctx) => this.drawThing(ctx, thing, time) })),
      ...living.flatMap((life) => life.items(time)).filter(near),
      ...(tide?.items(time) ?? []).filter(near),
      ...familiars.map((one): Drawn => ({ x: one.x, y: one.y, draw: (ctx) => one.draw(ctx, time) })).filter(near),
      ...(near({ x: SHELF_X }) ? [this.findsOn(shot)] : []),
      ...(shot.market ? this.stallItems(time) : []),
      ...this.pegs(shot).filter(near),
      { x: walker.x, y: walker.y, draw: (ctx: Ctx) => this.drawDrifter(ctx, shot, true) },
    ].sort((a, b) => a.y - b.y)
  }

  private drawThing(ctx: Ctx, thing: Thing, time: number) {
    const { sprite, x, y, flip, shade, bend } = thing
    if (shade) drawShadow(ctx, x, y, shade[0], shade[1], css(this.light.ink.one[3]!), this.light.lamps > 0.5 ? 0.4 : 0.3)
    if (bend) return this.stems.draw(ctx, thing, time)
    this.atlas.drawLit(ctx, sprite, x, y, { flip, warmth: warmthAt(SETTING, this.light, x, y - 10) * flicker(time, x) })
  }

  private drawDrifter(ctx: Ctx, { walker, holds, time }: Shot, shadow: boolean) {
    const [x, y] = [Math.round(walker.x), Math.round(walker.y)]
    if (shadow) drawShadow(ctx, x, y + 1, walker.act === 'sit' || walker.act === 'search' ? 17 : 12, 3, css(this.light.ink.one[3]!), this.light.lamps > 0.5 ? 0.46 : 0.34)
    const { frame } = walker
    this.atlas.drawLit(ctx, frame, x, y, { flip: frame.includes('-side-') && walker.side < 0, warmth: warmthAt(SETTING, this.light, x, y - 20) * 1.2 * flicker(time) })
    if (walker.act === 'hold' && holds) this.atlas.draw(ctx, `find-${holds}`, x, y - 71 - Math.round(Math.sin(Math.min(1, walker.age * 3) * 1.57) * 6))
  }

  private findsOn({ finds, time }: Shot): Drawn {
    return { x: SHELF_X, y: SHELF_Y + 0.1, draw: (ctx) => {
      const warmth = warmthAt(SETTING, this.light, SHELF_X, SHELF_Y) * flicker(time)
      this.atlas.marks('shelf', 'slots').forEach(([x, y], i) => finds[i] && this.atlas.drawLit(ctx, `find-${finds[i]}`, SHELF_X + x, SHELF_Y + y, { warmth }))
    } }
  }

  private stallItems(time: number): Drawn[] {
    const { x, y } = STALL
    return [
      { x, y: y - 14, draw: (ctx) => { drawShadow(ctx, x, y, 74, 6, css(this.light.ink.one[3]!), 0.36); this.atlas.draw(ctx, 'stall', x, y - 14) } },
      { x, y: y - 8, draw: (ctx) => this.atlas.draw(ctx, `oddment-${Math.floor(time * 1.2) % 2}`, x + 14, y - 8) },
      { x, y, draw: (ctx) => this.atlas.draw(ctx, 'counter', x, y) },
    ]
  }

  private pegs({ searched }: Shot): Drawn[] {
    return [...searched].flatMap((id) => {
      const spot = SPOTS[id]
      if (!spot) return []
      const [x, y] = [spot.stand[0] + 20, spot.stand[1] - 9]
      return [{ x, y, draw: (ctx: Ctx) => this.atlas.draw(ctx, 'peg', x, y) }]
    })
  }

  private drawLights(ctx: Ctx, { time }: Shot) {
    const { lamps } = this.light
    if (!this.open.includes('jetty')) return
    const [[lx, ly]] = this.atlas.marks('lantern-post', 'lamp') as [readonly [number, number]]
    const [x, y] = [LANTERN.x + lx, LANTERN.y + ly]
    const swing = Math.round(Math.sin(time * 1.1) * 1.4)
    this.atlas.draw(ctx, lamps > 0.3 ? 'lantern-lit' : 'lantern', x + swing, y - 12)
    drawGlow(ctx, x + swing, y, 44, FIRELIGHT, lamps * flicker(time, 4))
  }

  private drawClose(ctx: Ctx, { camera: { left, lens: { width, height } }, time }: Shot) {
    if (width < 420) return
    for (const { sprite, x, drop, corner } of CLOSE) {
      if (corner && !this.open.includes(corner)) continue
      const px = Math.round(width / 2 + (x - left - width / 2) * NEAR)
      if (px < -180 || px > width + 180) continue
      if (sprite === 'near-reeds' || sprite === 'near-leaves') this.atlas.sway(ctx, sprite, px, height + drop, 9, (part) => Math.sin(time * 0.8 + part * 1.6) * (1 - part) * 3)
      else this.atlas.draw(ctx, sprite, px, height + drop)
    }
  }
}

// Whoever stands behind a pool hangs in it by the feet
function upsideDown(ctx: Ctx, feet: number, pool: number, draw: () => void) {
  if (feet > pool + 12 || feet < pool - 44) return
  ctx.save()
  ctx.translate(0, Math.round(feet) * 2)
  ctx.scale(1, -1)
  draw()
  ctx.restore()
}

// Rock overhead makes even noon a little blue
function gloomOf(light: Light): Sheet {
  const { half, top, floor, rim, dark } = CAVE
  const sheet = makeSheet(half * 2, COVE.bottom - top)
  const [r, g, b] = light.ink.one[3]!
  paintPixels(sheet, (x, y) => {
    const [across, up] = [Math.abs(x - half) / half, Math.max(0, floor - top - y) / (floor - top)]
    const inside = Math.min(1, (1 - (across ** 3.2 + up ** 3.2)) / rim)
    if (inside <= 0) return 0
    const step = Math.floor(inside * 5 + bayer(x, y) * 0.9) / 5
    return pack(r, g, b, Math.round(Math.min(1, step) * dark * (1 - light.night * 0.78) * 255))
  })
  return sheet
}

function shaftOf(light: Light): Sheet {
  const { width, height, across, slant } = SHAFT
  const sheet = makeSheet(width, height)
  const [r, g, b] = light.ink.sky.at(-1)!
  // By night the moon comes in
  const power = 0.27 - light.night * 0.12
  paintPixels(sheet, (x, y) => {
    const share = y / height
    const [middle, half] = [width - across / 2 - 8 - slant * share, (across / 2) * (1 + share * 0.34)]
    const edge = Math.min(1, (half - Math.abs(x - middle)) / 14)
    if (edge <= 0) return 0
    // Fades in the air, gathers on the floor
    const strength = edge * Math.min(1, y / 40) * (share > 0.62 ? Math.max(0, 1 - (share - 0.62) * 2.6) : 0.62)
    const step = (Math.floor(strength * 5 + bayer(x, y) * 0.9) / 5) * power
    return pack(r * step, g * step, b * step, step > 0 ? 255 : 0)
  })
  return sheet
}
