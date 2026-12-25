import { Canvas } from '../../kit/png.ts'
import { color, type Hue, type Tone } from './palette.ts'
import type { Shape } from './shapes.ts'

const LIGHT = { x: -0.5, y: -0.66, z: 0.56 }
const STEPS = [0.02, 0.24, 0.46, 0.76, 0.93]

export type Swatch = `${Hue}${0 | 1 | 2 | 3 | 4 | 5}` | `${Hue}-`
interface Cell { hue: Hue; tone: Tone }
export interface Look {
  // Width of the rounded edge
  bevel?: number
  lift?: number | ((x: number, y: number) => number)
  flat?: Tone | ((x: number, y: number) => Tone)
  // Dark line where it overlaps older parts
  seam?: boolean
  // Paint only over existing pixels
  inside?: boolean
  // Paint only within this shape
  clip?: Shape
}

const read = (swatch: Swatch): Cell =>
  swatch.endsWith('-') ? { hue: swatch.slice(0, -1) as Hue, tone: -1 } : { hue: swatch.slice(0, -1) as Hue, tone: Number(swatch.at(-1)) as Tone }

export class Sketch {
  readonly width: number
  readonly height: number
  private cells: (Cell | null)[]
  private outlined = false

  constructor(width: number, height = width) {
    this.width = width
    this.height = height
    this.cells = Array.from({ length: width * height }, () => null)
  }

  private at(x: number, y: number): Cell | null {
    return x < 0 || y < 0 || x >= this.width || y >= this.height ? null : this.cells[y * this.width + x]!
  }

  private each(visit: (x: number, y: number) => void) {
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) visit(x, y)
  }

  private around(x: number, y: number) {
    return [this.at(x, y - 1), this.at(x - 1, y), this.at(x + 1, y), this.at(x, y + 1)]
  }

  dot(x: number, y: number, swatch: Swatch) {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.cells[y * this.width + x] = read(swatch)
    return this
  }

  fill(shape: Shape, hue: Hue, { bevel = 3, lift = 0, flat, seam = true, inside = false, clip }: Look = {}) {
    const next = [...this.cells]
    this.each((x, y) => {
      const [px, py, i] = [x + 0.5, y + 0.5, y * this.width + x]
      if (clip && clip(px, py) >= 0) return
      const depth = shape(px, py)
      const old = this.cells[i]
      if (depth >= 0) {
        if (seam && old && depth < 1 && [[0, -1], [-1, 0], [1, 0], [0, 1]].some(([dx, dy]) => shape(px + dx!, py + dy!) < 0)) next[i] = { hue, tone: -1 }
        return
      }
      if (inside && !old) return
      next[i] = { hue, tone: typeof flat === 'function' ? flat(px, py) : flat ?? this.shade(shape, px, py, 1 + depth / bevel, typeof lift === 'function' ? lift(px, py) : lift) }
    })
    this.cells = next
    return this
  }

  private shade(shape: Shape, x: number, y: number, slope: number, lift: number): Tone {
    const tilt = Math.min(1, Math.max(0, slope))
    const gx = shape(x + 0.5, y) - shape(x - 0.5, y)
    const gy = shape(x, y + 0.5) - shape(x, y - 0.5)
    const length = Math.hypot(gx, gy) || 1
    const light = ((gx * LIGHT.x + gy * LIGHT.y) / length) * tilt + LIGHT.z * Math.sqrt(1 - tilt * tilt) + lift
    return STEPS.filter((step) => light > step).length as Tone
  }

  clear(shape: Shape) {
    this.each((x, y) => { if (shape(x + 0.5, y + 0.5) < 0) this.cells[y * this.width + x] = null })
    return this
  }

  // Space keeps, tilde erases
  stamp(left: number, top: number, rows: readonly string[], key: Readonly<Record<string, Swatch>>) {
    rows.forEach((row, y) => [...row].forEach((mark, x) => {
      if (mark === ' ' || mark === '.') return
      const [px, py] = [left + x, top + y]
      if (mark === '~') { if (px < this.width && py < this.height) this.cells[py * this.width + px] = null; return }
      const swatch = key[mark]
      if (!swatch) throw new Error(`No colour for "${mark}"`)
      this.dot(px, py, swatch)
    }))
    return this
  }

  // Merges lone tone pixels into their neighbours
  tidy() {
    const next = [...this.cells]
    this.each((x, y) => {
      const cell = this.at(x, y)
      if (!cell || cell.tone < 0) return
      const kin = this.around(x, y).filter((other): other is Cell => other?.hue === cell.hue && other.tone >= 0)
      if (kin.length < 2 || kin.some(({ tone }) => tone === cell.tone)) return
      next[y * this.width + x] = kin.sort((a, b) => a.tone - b.tone)[kin.length >> 1]!
    })
    this.cells = next
    return this
  }

  outline(width = 1) {
    if (this.outlined) return this
    this.outlined = true
    for (let step = 0; step < width; step++) {
      const next = [...this.cells]
      this.each((x, y) => {
        if (this.at(x, y)) return
        const near = this.around(x, y).find((cell) => cell)
        if (near) next[y * this.width + x] = { hue: step ? 'night' : near.hue, tone: -1 }
      })
      this.cells = next
    }
    return this
  }

  paste(source: Sketch, left = 0, top = 0) {
    source.each((x, y) => {
      const cell = source.at(x, y)
      const [px, py] = [left + x, top + y]
      if (cell && px >= 0 && py >= 0 && px < this.width && py < this.height) this.cells[py * this.width + px] = cell
    })
    return this
  }

  toCanvas(): Canvas {
    const canvas = new Canvas(this.width, this.height)
    this.each((x, y) => {
      const cell = this.at(x, y)
      if (cell) canvas.set(x, y, color(cell.hue, cell.tone))
    })
    return canvas
  }
}
