import { hex, type RGB } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { pick, type Ramp, spread } from '../../scenes/kit/color.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { rock } from '../../scenes/kit/nature.ts'
import { CORAL, GOLD, VELLUM } from '../kit.ts'

// Draws one landmark, feet at x and base
export type Draw = (layer: Layer, x: number, base: number) => void
const FIRE = spread(4, '#ff7a2c', '#ffc94f', '#fff6cf')
export const COALS = hex('#3a2330')

export function campfire(layer: Layer, x: number, base: number) {
  layer.line([[x - 4, base], [x + 4, base - 2]], COALS, 2)
  layer.line([[x - 4, base - 2], [x + 4, base]], COALS, 2)
  layer.sprite(['...r...', '..rr...', '..ryr..', '.ryyr..', '.rywyr.', '..rwr..'], { r: FIRE[0]!, y: FIRE[2]!, w: FIRE[3]! }, x - 3, base - 8)
}

export function tent(layer: Layer, x: number, base: number, cloth: Ramp, { width = 30, height = 21 } = {}) {
  const half = width / 2
  const ridge: Point = [x + half * 0.34, base - height]
  layer.poly([[x - half * 0.2, base - height + 1], ridge, [x + half, base], [x + half * 0.16, base]], (px, py) => pick(cloth, 0.36 - ((px + py) % 7 < 1 ? 0.16 : 0)))
  layer.poly([[x - half * 0.2, base - height + 1], [x + half * 0.16, base], [x - half, base]], (px) => pick(cloth, 0.86 - ((px + 40) % 8 < 2 ? 0.26 : 0)))
  layer.poly([[x - half * 0.24, base - height * 0.62], [x - half * 0.08, base], [x - half * 0.62, base]], hex('#2a1a30'))
  layer.line([[x - half * 0.2, base - height - 3], [x - half * 0.2, base - height + 2]], cloth[0]!)
}

// Two bags and a pennant: somebody waits here
export function rival(layer: Layer, x: number, base: number, cloth: Ramp, pole: RGB = hex('#5a3d48')) {
  layer.rect(x - 1, base - 36, 2, 36, pole)
  layer.poly([[x + 1, base - 35], [x + 19, base - 30], [x + 1, base - 22]], (px, py) => pick(cloth, 0.85 - (px - x) / 34 - (Math.abs(py - base + 29) < 1.6 ? 0.4 : 0)))
  layer.ellipse(x, base - 37, 1.8, 1.8, GOLD[3]!)
  layer.ellipse(x + 8, base - 5, 6, 5.4, (px) => pick(spread(4, '#6d3b35', '#a5643f', '#d99a62'), 0.9 - (px - x - 2) / 14))
  layer.rect(x + 4, base - 7, 9, 2, hex('#5a3030'))
  layer.ellipse(x - 8, base - 3.4, 4.6, 3.6, (px) => pick(spread(4, '#2c4a6e', '#5b86a8', '#a5cbd0'), 0.9 - (px - x + 12) / 11))
}

export function basin(layer: Layer, x: number, base: number, wide: number, stones: Ramp, water: Ramp) {
  layer.ellipse(x, base - wide * 0.36, wide, wide * 0.44, (px, py) => pick(stones, 0.75 - (px - x) / (wide * 3) - (noise(px / 2.4, py / 2, 7) - 0.5) * 0.5))
  layer.ellipse(x, base - wide * 0.44, wide * 0.72, wide * 0.27, (px, py) => pick(water, 0.4 + (noise(px / 4, py / 1.4, 9) > 0.56 ? 0.45 : 0)))
}

export function boulder(layer: Layer, x: number, base: number, width: number, height: number, stones: Ramp, seed: number) {
  rock(layer, [[x - width / 2, base], [x - width * 0.42, base - height * 0.6], [x - width * 0.12, base - height], [x + width * 0.24, base - height * 0.9], [x + width * 0.46, base - height * 0.4], [x + width / 2, base]], stones, { seed, grain: 5 })
}

export function banner(layer: Layer, x: number, top: number, height: number, cloth: Ramp) {
  layer.fill(x - 3, top, x + 3, top + height, (px, py) => (py > top + height - 3 && Math.abs(px - x) < (py - top - height + 3) ? undefined : pick(cloth, 0.8 - (px - x + 3) * 0.08)))
  layer.sprite(['.g.', 'ggg', '.g.'], { g: GOLD[4]! }, x - 1, top + 3)
}

export function arch(layer: Layer, x: number, base: number, width: number, height: number, stones: Ramp, inside: RGB) {
  const half = width / 2
  const inner = half - 6
  layer.fill(x - half, base - height, x + half, base, (px, py) => {
    const up = base - py
    const dome = Math.hypot(px - x, Math.max(0, up - (height - half)))
    if (dome > half) return undefined
    const hole = Math.hypot(px - x, Math.max(0, up - (height - half)))
    if (hole < inner) return inside
    const course = up > height - half ? Math.floor(Math.atan2(up - height + half, px - x) * 4) : Math.floor(up / 5)
    return pick(stones, 0.8 - ((px - x + half) / width) * 0.4 - (course % 2 ? 0.14 : 0) - (up % 5 === 0 && up < height - half ? 0.24 : 0))
  })
}

export function shelf(layer: Layer, x: number, base: number, { width = 30, rows = 3, wood, jars }: { width?: number; rows?: number; wood: Ramp; jars: readonly RGB[] }) {
  const tall = rows * 10 + 2
  layer.rect(x - width / 2, base - tall, width, tall, wood[0]!)
  for (let row = 0; row < rows; row++) {
    const floor = base - 2 - row * 10
    layer.rect(x - width / 2, floor, width, 2, wood.at(-2)!)
    for (let i = 0; i * 5 < width - 5; i++) if (noise(i, row, 4) > 0.2) {
      const ink = jars[(i + row * 2) % jars.length]!
      const high = 5 + Math.round(noise(i, row, 8) * 2)
      layer.rect(x - width / 2 + 2 + i * 5, floor - high, 4, high, ink)
      layer.rect(x - width / 2 + 2 + i * 5, floor - high, 1, high, VELLUM[5]!)
      layer.rect(x - width / 2 + 3 + i * 5, floor - high - 1, 2, 1, wood.at(-1)!)
    }
  }
  for (const side of [-width / 2 - 1, width / 2 - 1]) layer.rect(x + side, base - tall - 2, 2, tall + 2, wood[3]!)
}

export const strand = (layer: Layer, points: readonly Point[], ink: Ramp, width: number) => {
  const path = curve(points, 8)
  layer.line(path, ink[1]!, width)
  layer.line(path.map(([x, y]): Point => [x - 0.6, y]), ink.at(-1)!, Math.max(1, width - 2))
}
export const REDS = CORAL
