import type { RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { Canvas } from '../../kit/png.ts'
import { mix } from './color.ts'

export type Point = readonly [number, number]
type Ink = RGB | ((x: number, y: number) => RGB | undefined)

const bounds = (points: readonly Point[]) => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const
}

// Smooth path through every point
export function curve(points: readonly Point[], steps = 8): Point[] {
  const at = (i: number) => points[clamp(i, 0, points.length - 1)]!
  const out: Point[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      out.push([0, 1].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t ** 3)) as [number, number])
    }
  }
  return [...out, at(points.length - 1)]
}

type Place = (x: number, y: number) => Point
export function placed(x: number, y: number, { turn = 0, size = 1, flip = false } = {}): Place {
  const [cos, sin] = [Math.cos((turn * Math.PI) / 180) * size, Math.sin((turn * Math.PI) / 180) * size]
  return (px, py) => {
    const sx = flip ? -px : px
    return [x + sx * cos - py * sin, y + sx * sin + py * cos]
  }
}

export class Layer extends Canvas {
  has(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height && this.data[(y * this.width + x) * 4 + 3]! > 0
  }
  color(x: number, y: number): RGB {
    const [r, g, b] = this.get(clamp(x, 0, this.width - 1), clamp(y, 0, this.height - 1))
    return [r, g, b]
  }
  dot(x: number, y: number, ink: Ink) {
    const [px, py] = [Math.round(x), Math.round(y)]
    const color = typeof ink === 'function' ? ink(px, py) : ink
    if (color) this.set(px, py, color)
  }
  fill(left: number, top: number, right: number, bottom: number, ink: Ink) {
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(this.height - 1, Math.ceil(bottom)); y++)
      for (let x = Math.max(0, Math.floor(left)); x <= Math.min(this.width - 1, Math.ceil(right)); x++) this.dot(x, y, ink)
  }
  rect(x: number, y: number, width: number, height: number, ink: Ink) {
    const [left, top] = [Math.round(x), Math.round(y)]
    this.fill(left, top, left + Math.round(width) - 1, top + Math.round(height) - 1, ink)
  }
  poly(points: readonly Point[], ink: Ink) {
    const [, top, , bottom] = bounds(points)
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(this.height - 1, Math.ceil(bottom)); y++) {
      const hits: number[] = []
      points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length]!
        if (ay <= y !== by <= y) hits.push(ax + ((y - ay) / (by - ay)) * (bx - ax))
      })
      hits.sort((a, b) => a - b)
      for (let i = 0; i + 1 < hits.length; i += 2)
        for (let x = Math.max(0, Math.ceil(hits[i]! - 0.5)); x <= Math.min(this.width - 1, Math.floor(hits[i + 1]! + 0.5 - 1e-6)); x++) this.dot(x, y, ink)
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, ink: Ink) {
    this.fill(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) return undefined
      return typeof ink === 'function' ? ink(x, y) : ink
    })
  }
  line(points: readonly Point[], ink: Ink, width: number | ((t: number) => number) = 1) {
    const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i]![0], y - points[i]![1]))
    const total = lengths.reduce((a, b) => a + b, 0) || 1
    let walked = 0
    lengths.forEach((length, i) => {
      const [[ax, ay], [bx, by]] = [points[i]!, points[i + 1]!]
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))))
      for (let s = 0; s <= steps; s++) {
        const t = s / steps
        const size = typeof width === 'number' ? width : width((walked + length * t) / total)
        const [x, y] = [ax + (bx - ax) * t, ay + (by - ay) * t]
        if (size <= 1.4) this.dot(x, y, ink)
        else if (size < 2.4) this.fill(Math.round(x - 0.5), Math.round(y - 0.5), Math.round(x - 0.5) + 1, Math.round(y - 0.5) + 1, ink)
        else this.ellipse(x, y, size / 2, size / 2, ink)
      }
      walked += length
    })
  }
  // Rows of letters, `inks` names each letter
  sprite(rows: readonly string[], inks: Record<string, RGB>, x: number, y: number, flip = false) {
    rows.forEach((row, dy) => [...row].forEach((letter, dx) => {
      const ink = inks[letter]
      if (ink) this.dot(x + (flip ? row.length - 1 - dx : dx), y + dy, ink)
    }))
  }
  stamp(source: Layer, left = 0, top = 0) {
    this.paste(source, left, top)
  }
  each(change: (color: RGB, x: number, y: number) => RGB | undefined) {
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      if (!this.has(x, y)) continue
      const color = change(this.color(x, y), x, y)
      if (color) this.set(x, y, color)
    }
  }
  // Light catches upper left edges, dusk gathers opposite
  rim(light: RGB, shade: RGB, amount = 0.5) {
    const solid = new Uint8Array(this.width * this.height)
    for (let i = 0; i < solid.length; i++) solid[i] = this.data[i * 4 + 3]! ? 1 : 0
    const open = (x: number, y: number) => x >= 0 && y >= 0 && x < this.width && y < this.height && !solid[y * this.width + x]
    this.each((color, x, y) => {
      if (open(x, y - 1) || open(x - 1, y)) return mix(color, light, amount)
      if (open(x + 1, y) || open(x, y + 1)) return mix(color, shade, amount)
      return undefined
    })
  }
  outline(ink: RGB) {
    const edge: Point[] = []
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++)
      if (!this.has(x, y) && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) edge.push([x, y])
    for (const [x, y] of edge) this.set(x, y, ink)
  }
}

export function scene(width: number, height: number) {
  const base = new Layer(width, height)
  return {
    base,
    // Draws one depth of the scene
    add(draw: (layer: Layer) => void, finish?: (layer: Layer) => void) {
      const layer = new Layer(width, height)
      draw(layer)
      finish?.(layer)
      base.stamp(layer)
    },
  }
}
