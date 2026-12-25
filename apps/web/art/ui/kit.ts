import { hex, type RGB } from '../kit/color.ts'
import { Canvas } from '../kit/png.ts'
import { random } from '../scenes/kit/chance.ts'

export type Paint = RGB | readonly [number, number, number, number]
type Side = 'top' | 'left' | 'right' | 'bottom'

export const INK = hex('#17142e')
export const DEEP = hex('#0f0c22')
export const PAPER = ['#8a6a3a', '#b89358', '#cdb584', '#eadcb8', '#f8eed6', '#fffdf5'].map(hex)
export const BRASS = ['#3d2208', '#7d4c10', '#ad701f', '#d8942d', '#f0ae3c', '#ffcf73', '#fff0b8'].map(hex)
export const WOOD = ['#2a1513', '#4a2820', '#613729', '#744533', '#83503a', '#9c6246', '#c08558'].map(hex)
export const NIGHT = ['#0f0c22', '#17142e', '#211d42', '#332d5e', '#4c4483', '#7c71bd'].map(hex)
export const ROPE = ['#4d3018', '#8a6232', '#b88d4e', '#dcb877', '#f4dfab'].map(hex)

export const faded = ([r, g, b]: RGB, share: number): Paint => [r, g, b, Math.round(share * 255)]
export const SHADOW = faded(DEEP, 0.45)

export interface Spot {
  x: number
  y: number
  // Steps inwards from the drawn edge, 0 is the outline
  depth: number
  side: Side
  left: number
  top: number
  right: number
  bottom: number
}

interface Shape {
  width: number
  height: number
  // Size of the cut corners: top left, top right, bottom right, bottom left
  cuts?: readonly [number, number, number, number]
  shadow?: number
  // Steps the outline inwards here
  worn?: (spot: Omit<Spot, 'depth'>) => number
}

export const put = (canvas: Canvas, x: number, y: number, paint: Paint) => canvas.set(x, y, paint, paint[3] ?? 255)

export function frame({ width, height, cuts = [2, 2, 2, 2], shadow = 2, worn }: Shape, paint: (spot: Spot) => Paint | null): Canvas {
  const canvas = new Canvas(width, height)
  const solid = (x: number, y: number) => spotAt(x, y).depth >= 0
  const spotAt = (x: number, y: number): Spot => {
    const [left, top, right, bottom] = [x, y, width - 1 - x, height - shadow - 1 - y]
    const reach: [number, Side][] = [
      [top, 'top'], [left, 'left'], [right, 'right'], [bottom, 'bottom'],
      [left + top - cuts[0], 'top'], [right + top - cuts[1], 'top'], [right + bottom - cuts[2], 'bottom'], [left + bottom - cuts[3], 'bottom'],
    ]
    const [depth, side] = reach.reduce((a, b) => (b[0] < a[0] ? b : a))
    const spot = { x, y, side, left, top, right, bottom }
    return { ...spot, depth: depth - (worn?.(spot) ?? 0) }
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const spot = spotAt(x, y)
    if (spot.depth >= 0) {
      const color = paint(spot)
      if (color) put(canvas, x, y, color)
    } else if (shadow && solid(x, y - shadow)) put(canvas, x, y, SHADOW)
  }
  return canvas
}

// Streaks that wrap around, so the texture repeats
export function streaks(seed: string, width: number, height: number, count: number, tones: readonly number[], [short, long]: readonly [number, number]) {
  const map = new Int8Array(width * height)
  const chance = random(seed)
  for (let i = 0; i < count; i++) {
    const [x, y] = [Math.floor(chance() * width), Math.floor(chance() * height)]
    const tone = tones[Math.floor(chance() * tones.length)]!
    const length = Math.round(short + chance() * (long - short))
    for (let step = 0; step < length; step++) map[y * width + ((x + step) % width)] = tone
  }
  return (x: number, y: number) => map[(((y % height) + height) % height) * width + (((x % width) + width) % width)]!
}

export function sprite(rows: readonly string[], inks: Readonly<Record<string, Paint>>, canvas = new Canvas(Math.max(...rows.map((row) => row.length)), rows.length), left = 0, top = 0) {
  rows.forEach((row, y) => [...row].forEach((letter, x) => {
    const ink = inks[letter]
    if (ink) put(canvas, left + x, top + y, ink)
  }))
  return canvas
}

export function tile(width: number, height: number, paint: (x: number, y: number) => Paint | null) {
  const canvas = new Canvas(width, height)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const color = paint(x, y)
    if (color) put(canvas, x, y, color)
  }
  return canvas
}
