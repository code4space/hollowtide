import type { RGB } from '../../kit/color.ts'
import { noise, spot } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import type { Mood } from './moods.ts'

export interface Sprite {
  name: string
  width: number
  height: number
  // The point that stands on the ground
  foot: Point
  draw: (layer: Layer, mood: Mood) => void
  // Marks the engine needs, from the foot
  marks?: Record<string, readonly Point[]>
}

export const sprite = (name: string, width: number, height: number, foot: Point, draw: Sprite['draw'], marks?: Sprite['marks']): Sprite => ({ name, width, height, foot, draw, marks })

// Grain that follows the length of a board
export const grain = (ramp: Ramp, tone: number, along: number, across: number, seed: number) => {
  const streak = noise(along / 13, across * 1.3, seed)
  const knot = noise(along / 5, across / 3, seed + 9) > 0.86 ? 0.12 : 0
  return pick(ramp, tone + (streak - 0.5) * 0.26 - knot)
}

interface Box { x: number; y: number; width: number; height: number; depth: number; wood: Ramp; iron: Ramp; seed: number; slats?: number }
// Crate seen a little from above, light from the left
export function box(layer: Layer, { x, y, width, height, depth, wood, iron, seed, slats = 4 }: Box) {
  const top = y - height
  const slant = Math.round(depth * 0.5)
  const board = height / slats
  layer.poly([[x, top], [x + slant, top - depth], [x + width + slant, top - depth], [x + width, top]], (px, py) => {
    const plank = Math.floor((px - x - ((top - py) / depth) * slant) / (width / 4))
    return grain(wood, 0.9 - (spot(plank, 1, seed) - 0.5) * 0.16, py, px, seed + 3)
  })
  layer.poly([[x + width, top], [x + width + slant, top - depth], [x + width + slant, y - depth], [x + width, y]], (px, py) => {
    const row = Math.floor((py - top + (px - x - width) * 2) / board)
    return grain(wood, 0.2 - (spot(row, 2, seed) - 0.5) * 0.1, px, py, seed + 4)
  })
  layer.rect(x, top, width, height, (px, py) => {
    const row = Math.floor((py - top) / board)
    const seam = (py - top) % Math.round(board) === 0
    return grain(wood, 0.6 - (spot(row, 3, seed) - 0.5) * 0.18 - (seam ? 0.34 : 0) - ((py - top) / height) * 0.12, px + row * 31, py, seed)
  })
  // Frame and corner irons
  const rail = Math.max(3, Math.round(height / 9))
  const bar = (px: number, py: number, w: number, h: number) => {
    layer.rect(px, py, w, h, (qx, qy) => grain(wood, 0.74, w > h ? qx : qy, w > h ? qy : qx, seed + 5))
    layer.rect(px, py, w, 1, wood.at(-1)!)
    layer.rect(px, py + h - 1, w, 1, wood[1]!)
  }
  bar(x, top, width, rail)
  bar(x, y - rail, width, rail)
  bar(x, top + rail, rail, height - rail * 2)
  bar(x + width - rail, top + rail, rail, height - rail * 2)
  for (const [px, py] of [[x, top], [x + width - 3, top], [x, y - 3], [x + width - 3, y - 3]] as const) {
    layer.rect(px, py, 3, 3, iron[1]!)
    layer.dot(px + 1, py + 1, iron[4]!)
  }
  layer.rect(x, y - 1, width, 1, wood[0]!)
}

// Round post with a worn head
export function pile(layer: Layer, x: number, top: number, bottom: number, width: number, wood: Ramp, seed: number) {
  layer.rect(x, top, width, bottom - top, (px, py) => {
    const u = (px - x + 0.5) / width
    return grain(wood, 0.92 - u * 0.78 - (py > bottom - 6 ? 0.16 : 0), py, px, seed)
  })
  const cap = Math.max(1, Math.round(width / 5))
  layer.ellipse(x + width / 2 - 0.5, top, width / 2 - 0.2, cap, wood.at(-1)!)
  layer.ellipse(x + width / 2 - 0.5, top, width / 4, cap * 0.4, wood[3]!)
}

export function cord(layer: Layer, points: readonly Point[], ramp: Ramp, width = 2) {
  const path = curve(points, 14)
  layer.line(path, ramp[0]!, width + 1)
  let walked = 0
  path.forEach(([x, y], i) => {
    const [px, py] = path[Math.max(0, i - 1)]!
    walked += Math.hypot(x - px, y - py)
    for (let w = 0; w < width; w++) layer.dot(x - 0.5, y - width / 2 + w, pick(ramp, Math.floor(walked / 1.6 + w) % 3 === 0 ? 0.35 : 0.85 - w * 0.16))
  })
}

export const coil = (layer: Layer, x: number, y: number, radius: number, ramp: Ramp, turns = 3) => {
  for (let i = 0; i < turns; i++) {
    const [cy, r] = [y - i * 3, radius - i * 0.7]
    const steps = Math.ceil(radius * 6)
    for (let a = 0; a < steps; a++) {
      const angle = (a / steps) * Math.PI * 2
      const [px, py] = [x + Math.cos(angle) * r, cy + Math.sin(angle) * r * 0.36]
      const front = Math.sin(angle) > -0.2
      layer.rect(px, py - 1, 2, front ? 3 : 2, (qx, qy) => pick(ramp, (front ? 0.78 : 0.42) - (qy - py + 1) * 0.16 - ((a + i * 3) % 9 < 2 ? 0.26 : 0) - (qx > x ? 0.1 : 0)))
    }
  }
}

export const dirt = (layer: Layer, x: number, y: number, rx: number, ry: number, color: RGB, amount: number) =>
  layer.ellipse(x, y, rx, ry, (px, py) => (layer.has(px, py) && noise(px / 5, py / 3, 77) > 0.42 ? mix(layer.color(px, py), color, amount) : undefined))
