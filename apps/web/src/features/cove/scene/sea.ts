import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from '../../hub/scene/canvas'
import type { RGB } from '../../hub/scene/data'
import { css, type Light } from '../../hub/scene/light'
import { seeded } from '../../hub/scene/random'
import { COVE, CORNERS, LAND_ENDS, tideAt } from '../land'
import type { Camera } from './camera'

const DEPTH = COVE.bottom - COVE.horizon
// Below this only the jetty has water
const BEACH = 84
const TIDE = Float32Array.from({ length: LAND_ENDS }, (_, x) => tideAt(x))
const [STRETCH, CALM] = [4, 12]
interface Glint { x: number; row: number; wide: number; beat: number; pace: number }
interface Swell { x: number; phase: number; wide: number; pace: number }

// Far water hardly moves when we walk
const drift = (row: number) => Math.min(1, 0.1 + (row / 76) * 0.9)
const lapAt = (time: number, x: number) => 4 + Math.sin(time * 0.75 + x * 0.012) * 3.4 + Math.sin(time * 1.6 + x * 0.043) * 1.4

export class Sea {
  private tint: Sheet = makeSheet(1, 1)
  private foam: readonly string[] = []
  private film = ''
  private spark = '#fff'
  private readonly glints: Glint[]
  private readonly swells: Swell[]

  constructor() {
    const random = seeded(3)
    this.glints = Array.from({ length: 900 }, () => {
      const near = random() ** 1.6
      return { x: random() * 4200 - 560, row: Math.floor(near * DEPTH), wide: 2 + Math.round((2 + near * 12) * random()), beat: random() * 6.3, pace: 0.5 + random() * 1.3 }
    })
    this.swells = Array.from({ length: 130 }, () => ({ x: random() * 4200 - 560, phase: random(), wide: 0.5 + random(), pace: 0.012 + random() * 0.012 }))
  }

  frame(width: number, light: Light) {
    const { sea, foam, one } = light.ink
    this.tint = makeSheet(width, DEPTH)
    paintPixels(this.tint, (x, y) => {
      const near = Math.min(1, y / 150)
      const [r, g, b] = sea[Math.min(sea.length - 1, Math.max(0, Math.floor(near * sea.length + (bayer(x, y) - 0.5) * 0.9)))]!
      return pack(r, g, b, Math.round((0.36 + near * 0.42) * 255))
    })
    this.foam = foam.map((color) => css(color))
    this.film = css(sea[2]!, 0.5)
    this.spark = css(one[0] as RGB)
  }

  // `mirror` holds what stands above the horizon, bottom row last
  draw(ctx: Ctx, mirror: HTMLCanvasElement, { left, top, lens: { width } }: Camera, time: number) {
    const horizon = COVE.horizon - top
    const depth = left + width > LAND_ENDS - 20 ? DEPTH : BEACH
    for (let row = 0; row < depth; row += row < CALM ? 1 : 2) {
      const near = Math.min(1, row / BEACH)
      const bend = Math.round(Math.sin(row * 0.95 - time * 1.5) * (0.4 + near * 2.2) + Math.sin(row * 0.31 + time * 0.7) * near * 1.6)
      const from = Math.max(0, mirror.height - 1 - Math.round(row * 1.5))
      ctx.drawImage(mirror, 0, from, width, 1, bend - STRETCH, horizon + row, width + STRETCH * 2, row < CALM ? 1 : 2)
    }
    ctx.drawImage(this.tint.canvas, 0, 0, width, depth, 0, horizon, width, depth)
    this.drawSwells(ctx, left, width, horizon, depth, time)
    this.drawGlints(ctx, left, width, horizon, depth, time)
  }

  private drawSwells(ctx: Ctx, left: number, width: number, horizon: number, depth: number, time: number) {
    ctx.fillStyle = this.foam[1]!
    for (const { x, phase, wide, pace } of this.swells) {
      const age = (time * pace + phase) % 1
      const row = 8 + age * age * (DEPTH - 8)
      if (row >= depth) continue
      const px = width / 2 + (x - left - width / 2) * drift(row)
      const long = Math.round((8 + row * 0.42) * wide * Math.min(1, age * 5))
      if (px < -long || px > width + long) continue
      ctx.globalAlpha = 0.34 * Math.min(1, age * 4) * Math.min(1, (1 - age) * 5)
      const y = horizon + Math.round(row)
      ctx.fillRect(Math.round(px - long / 2), y, long, 1)
      ctx.fillRect(Math.round(px - long * 0.3), y - 1, Math.round(long * 0.5), 1)
    }
    ctx.globalAlpha = 1
  }

  private drawGlints(ctx: Ctx, left: number, width: number, horizon: number, depth: number, time: number) {
    ctx.fillStyle = this.spark
    for (const { x, row, wide, beat, pace } of this.glints) {
      if (row >= depth) continue
      const px = width / 2 + (x - left - width / 2) * drift(row)
      if (px < -20 || px > width + 20) continue
      const shine = Math.sin(time * pace + beat)
      if (shine < 0.35) continue
      ctx.globalAlpha = shine > 0.8 ? 0.75 : 0.36
      const long = Math.max(1, Math.round(wide * shine))
      ctx.fillRect(Math.round(px - long / 2), horizon + row, long, 1)
    }
    ctx.globalAlpha = 1
  }

  // Little waves run up the sand. In world coordinates.
  drawEdge(ctx: Ctx, { left, lens: { width } }: Camera, time: number, high: number) {
    const [from, to] = [Math.max(CORNERS.shore[0] - 70, left - (left % 2)), Math.min(1664, left + width)]
    for (let x = from; x < to; x += 2) {
      const shore = Math.round(TIDE[x]!)
      const reach = Math.round(lapAt(time, x)) + high
      ctx.fillStyle = this.film
      ctx.fillRect(x, shore - 3, 2, reach + 3)
      const lace = Math.sin(x * 0.21 + time * 0.6) + Math.sin(x * 0.083 - time * 0.3)
      if (lace < -0.9) continue
      ctx.fillStyle = this.foam[lace > 0.7 ? 3 : 2]!
      ctx.fillRect(x, shore + reach, 2, lace > 0.3 ? 2 : 1)
      if (lace > 0.1) {
        ctx.fillStyle = this.foam[1]!
        ctx.fillRect(x, shore + reach - 5 - (x % 6 === 0 ? 1 : 0), 2, 1)
      }
    }
  }

  // Foam where the rock and the posts stand in the sea
  drawRocks(ctx: Ctx, { left, lens: { width } }: Camera, time: number, feet: readonly (readonly [x: number, y: number, wide: number])[]) {
    if (left + width < LAND_ENDS - 10) return
    for (const [x, y, wide] of feet) for (let i = 0; i < 3; i++) {
      const swing = Math.sin(time * 1.1 + x * 0.3 + y * 0.2 + i * 2)
      ctx.globalAlpha = 0.4 + swing * 0.3
      ctx.fillStyle = this.foam[2 + (i % 2)]!
      const long = Math.round(wide * (0.8 + swing * 0.24) - i * 3)
      ctx.fillRect(Math.round(x - long / 2 + swing * 2), y + i * 2, Math.max(2, long), 1)
    }
    ctx.globalAlpha = 1
  }
}
