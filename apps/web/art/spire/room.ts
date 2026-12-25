import type { RGB } from '../kit/color.ts'
import { noise, spot } from '../scenes/kit/chance.ts'
import { mix, pick } from '../scenes/kit/color.ts'
import { Layer, type Point } from '../scenes/kit/layer.ts'
import { glow } from '../scenes/kit/light.ts'
import { AMBER, BOARDS, INK, IRON, MOONLIGHT, NIGHT, PLASTER, STONE } from './palette.ts'

export const WIDE = 132
// Low rooms show only the bottom 36 rows
export const TALL = 60
export const HALL = 78
const FLOOR = 5

interface Light { x: number; y: number; radius: number; color: RGB; strength: number }
interface Pane { cx: number; sill: number; half: number }

// Stairs up right, stairs down left
export class Room extends Layer {
  readonly lit: boolean
  readonly ground: number
  private readonly lights: Light[] = []
  private readonly panes: Pane[] = []
  private readonly sparks: (() => void)[] = []

  constructor(height: number, lit: boolean, seed: number) {
    super(WIDE, height)
    this.lit = lit
    this.ground = height - 2
    const base = height - FLOOR
    this.fill(0, 0, WIDE - 1, base - 1, (x, y) => {
      const up = base - 1 - y
      const row = Math.floor(up / 6)
      const along = x + (row % 2) * 8 + Math.floor(spot(row, 2, seed) * 5)
      const seam = up % 6 === 5 || along % 16 === 0
      const worn = spot(Math.floor(along / 16), row, seed) - 0.5
      const corner = Math.max(0, 9 - Math.min(x, WIDE - 1 - x)) / 9
      const damp = up < 3 ? 0.12 : 0
      if (noise(x / 17, y / 10, seed + 4) * 0.8 + noise(x / 5, y / 4, seed + 9) * 0.2 > 0.6) return pick(PLASTER, 0.52 + worn * 0.08 - corner * 0.5 - damp)
      return pick(STONE, 0.5 + worn * 0.2 - (seam ? 0.17 : up % 6 === 4 ? -0.07 : 0) - corner * 0.34 - damp)
    })
    this.fill(0, base, WIDE - 1, height - 1, (x, y) => {
      const near = y - base
      const seam = Math.floor((x - WIDE / 2) / (1 + near * 0.06) + 200) % 15 === 0
      return pick(BOARDS, (near === 0 ? 0.12 : 0.42 + near * 0.09) - (seam ? 0.24 : 0) + (spot(Math.floor((x + 200) / 15), 1, seed) - 0.5) * 0.14)
    })
  }

  light(x: number, y: number, { radius = 34, color = AMBER, strength = 0.5 } = {}) {
    this.lights.push({ x, y, radius, color, strength })
  }

  // Drawn once the room has gone dark
  after(draw: () => void) {
    this.sparks.push(draw)
  }

  // Arched opening, the painted sky shows through
  window(cx: number, sill: number, half: number, tall: number) {
    const top = sill - tall
    const arch = (x: number, y: number, r: number) => Math.abs(x - cx) <= r && y <= sill && (y >= top + half || Math.hypot(x - cx, y - top - half) <= r + 0.4)
    this.fill(cx - half - 3, top - 4, cx + half + 3, sill, (x, y) => (arch(x, y, half + 2) ? pick(STONE, x < cx - half || y < top + 2 ? 0.95 : 0.62) : undefined))
    for (let y = top - 1; y <= sill; y++) for (let x = cx - half; x <= cx + half; x++) if (arch(x, y, half)) this.set(x, y, [0, 0, 0], 0)
    this.line([[cx, top], [cx, sill]], IRON[1]!)
    this.line([[cx - half, top + half + 3], [cx + half, top + half + 3]], IRON[1]!)
    this.rect(cx - half - 3, sill, half * 2 + 7, 2, STONE.at(-1)!)
    this.rect(cx - half - 3, sill + 2, half * 2 + 7, 1, STONE[1]!)
    this.panes.push({ cx, sill, half })
  }

  // Dark foot under standing things
  shade(x: number, width: number, y = this.ground) {
    this.fill(x, y - 1, x + width, y, (px, py) => (this.has(px, py) ? mix(this.color(px, py), INK, 0.45) : undefined))
  }

  finish() {
    // Day falls in, one slanted patch per window
    for (const { cx, sill, half } of this.panes) {
      const spill: Point[] = [[cx - half, sill + 4], [cx + half, sill + 4], [cx + half + 12, this.height], [cx - half + 8, this.height]]
      this.poly(spill, (x, y) => (this.has(x, y) ? mix(this.color(x, y), MOONLIGHT, this.lit ? 0.1 : 0.22) : undefined))
    }
    if (this.lit) {
      this.each((color, x, y) => {
        const near = Math.min(1, ...this.lights.map((light) => Math.hypot(x - light.x, (y - light.y) * 1.15) / (light.radius * 1.9)))
        return mix(color, INK, near * near * 0.42)
      })
    } else {
      this.each((color, x, y) => {
        const window = Math.max(0, ...this.panes.map(({ cx, sill }) => 1 - Math.hypot(x - cx, y - sill + 8) / 34))
        const fire = Math.max(0, ...this.lights.map((light) => 1 - Math.hypot(x - light.x, y - light.y) / (light.radius * 1.3)))
        return mix(color, NIGHT, 0.64 - Math.round(window * 4) * 0.05 - Math.round(fire * 5) * 0.07)
      })
    }
    for (const { x, y, radius, color, strength } of this.lights) glow(this, x, y, radius, color, { strength, rings: 5 })
    this.sparks.forEach((draw) => draw())
    return this
  }
}
