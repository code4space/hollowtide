import { hex, type RGB } from '../kit/color.ts'
import { noise, random } from '../scenes/kit/chance.ts'
import { mix, spread } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'

export type Pieces = Record<string, () => Layer>

export const INK = hex('#3a2740')
export const SEPIA = hex('#6d4b45')
export const VELLUM = spread(6, '#cfae72', '#dcc089', '#e6cf9d', '#eedcb1', '#f5e8c6')
export const CORAL = spread(4, '#8f2f33', '#c2473c', '#e2705a', '#f5a988')
export const WASH = spread(5, '#1d3f63', '#2f6a86', '#5b9a9f', '#94c3b4', '#cfe0c2')
export const GOLD = spread(5, '#6b4322', '#a36c2c', '#d79c3d', '#f2c565', '#ffedb0')

export const paint = (width: number, height: number, draw: (layer: Layer) => void) => {
  const layer = new Layer(width, height)
  draw(layer)
  return layer
}

// Lays thin colour over whatever is there, paper shows through
export const veil = (layer: Layer, x: number, y: number, ink: RGB, share: number) => {
  const [px, py] = [Math.round(x), Math.round(y)]
  const below = layer.has(px, py) ? layer.get(px, py)[3] / 255 : 0
  const total = share + below * (1 - share)
  if (total > 0) layer.set(px, py, below ? mix(layer.color(px, py), ink, share / total) : ink, Math.round(total * 255))
}

// A pen line: thin where it starts, pressed in the middle, a little unsure
export function pen(layer: Layer, points: readonly Point[], ink: RGB, { press = 1.6, seed = 1, wobble = 0.5, steps = 8 } = {}) {
  const path = curve(points, steps).map(([x, y], i): Point => [x + (noise(i / 5, 1, seed) - 0.5) * wobble * 2, y + (noise(i / 5, 2, seed) - 0.5) * wobble * 2])
  layer.line(path, ink, (t) => 0.8 + Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.6 * (press - 0.8))
  return path
}

const ROWS: Record<string, readonly string[]> = {
  0: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'], 1: ['.x.', 'xx.', '.x.', '.x.', 'xxx'], 2: ['xxx', '..x', 'xxx', 'x..', 'xxx'], 3: ['xxx', '..x', '.xx', '..x', 'xxx'],
  4: ['x.x', 'x.x', 'xxx', '..x', '..x'], 5: ['xxx', 'x..', 'xxx', '..x', 'xxx'], 6: ['xxx', 'x..', 'xxx', 'x.x', 'xxx'], 7: ['xxx', '..x', '..x', '.x.', '.x.'],
  8: ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'], 9: ['xxx', 'x.x', 'xxx', '..x', 'xxx'],
}

// Depth in fathoms, as small as a chart prints it
export function sounding(layer: Layer, x: number, y: number, depth: number, ink: RGB, share = 0.7) {
  [...`${depth}`].forEach((digit, i) => ROWS[digit]!.forEach((row, dy) => [...row].forEach((mark, dx) => {
    if (mark === 'x') veil(layer, x + i * 4 + dx, y + dy, ink, share)
  })))
}

export const scattered = (seed: string, count: number) => {
  const next = random(seed)
  return Array.from({ length: count }, () => [next(), next(), next()] as const)
}
