import { hex } from '../kit/color.ts'
import { noise, random, spot } from '../scenes/kit/chance.ts'
import { mix, pick, spread } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { leaves } from '../scenes/kit/nature.ts'
import { BRASS, INK, LEAF } from './palette.ts'

const FACE = spread(7, '#5d5880', '#7f799c', '#a39db6', '#bfb8c8', '#d8d1d6', '#f4ece2')
const [SIZE, RIM] = [72, 12]

// The middle 48 repeats
export function tablet() {
  const layer = new Layer(SIZE, SIZE + 3)
  const chip = (along: number, side: number) => (noise((along % 48) / 3, side, 17) > 0.8 ? 1 : 0)
  const depth = (x: number, y: number) => {
    const [dx, dy] = [Math.min(x, SIZE - 1 - x), Math.min(y, SIZE - 1 - y)]
    if (dx + dy < 3) return -1
    return dx < dy ? dx - chip(y, x < RIM ? 1 : 2) : dy - chip(x, y < RIM ? 3 : 4)
  }
  layer.fill(0, 0, SIZE - 1, SIZE - 1, (x, y) => {
    const deep = depth(x, y)
    if (deep < 0) return undefined
    if (deep === 0) return INK
    const high = Math.min(x, y) < Math.min(SIZE - 1 - x, SIZE - 1 - y)
    if (deep === 1) return FACE[high ? 6 : 1]!
    if (deep === 5) return FACE[high ? 1 : 5]!
    if (deep === 6) return FACE[high ? 2 : 6]!
    const grain = noise(((x - RIM + 48) % 48) / 6, ((y - RIM + 48) % 48) / 4, 5, 8) - 0.5
    return pick(FACE, 0.66 + grain * 0.16 + (spot(x % 48, y % 48, 9) > 0.94 ? -0.14 : 0))
  })
  for (let y = SIZE; y < SIZE + 3; y++) for (let x = 2; x < SIZE - 2; x++) layer.set(x, y, hex('#0b0818'), 120)
  for (const x of [8, SIZE - 9]) for (const y of [8, SIZE - 9]) {
    layer.ellipse(x, y, 2.4, 2.4, INK)
    layer.ellipse(x, y, 1.6, 1.6, (px, py) => BRASS[px + py < x + y ? 5 : 3]!)
  }
  return layer
}

// Grows over the upper edge
export function creeper() {
  const layer = new Layer(58, 24)
  const next = random('creeper')
  const balls = Array.from({ length: 17 }, (_, i) => ({ x: 4 + i * 3.1, y: 5 + next() * 3 + (i < 4 ? i : 0), r: 4.4 - i * 0.14 }))
  leaves(layer, balls, LEAF, 'creeper', { density: 0.4 })
  for (const [x, long] of [[6, 15], [13, 9], [20, 12], [33, 7]] as const) for (let y = 6; y < 6 + long; y += 1) {
    const px = x + Math.round(Math.sin(y / 2.4 + x))
    layer.dot(px, y, LEAF[1]!)
    if (y % 3 === 0) layer.rect(px + (y % 2 ? 1 : -2), y, 2, 2, LEAF[y % 2 ? 4 : 3]!)
  }
  return layer
}

// A groove under a name
export function groove() {
  const layer = new Layer(24, 2)
  layer.rect(0, 0, 24, 1, mix(FACE[1]!, INK, 0.2))
  layer.rect(0, 1, 24, 1, FACE[6]!)
  return layer
}
