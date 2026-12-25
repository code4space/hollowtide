import { hex, type RGB } from '../kit/color.ts'
import { noise } from '../scenes/kit/chance.ts'
import { mix, pick, spread } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { glow } from '../scenes/kit/light.ts'
import { SIDE } from './sky.ts'

const WALLS = spread(5, '#173a55', '#22506b', '#326a80', '#4a8794')
const TILES = spread(5, '#1b2f52', '#27456b', '#3a6283', '#558298')
const PANE = hex('#0d2440')
const AWAKE = hex('#e8d88a')
const HAZE = hex('#1d5f82')

interface Home { x: number; base: number; width: number; wall: number; roof: number; lit?: boolean; far?: boolean; chimney?: boolean }
const HOMES: readonly Home[] = [
  { x: -96, base: 98, width: 34, wall: 14, roof: 16, far: true }, { x: -238, base: 94, width: 30, wall: 12, roof: 14, far: true }, { x: 262, base: 98, width: 30, wall: 12, roof: 15, far: true }, { x: 404, base: 96, width: 36, wall: 14, roof: 16, far: true },
  { x: -52, base: 106, width: 40, wall: 20, roof: 20, chimney: true }, { x: -150, base: 106, width: 46, wall: 22, roof: 24, lit: true, chimney: true }, { x: -206, base: 108, width: 34, wall: 16, roof: 17 },
  { x: 250, base: 108, width: 38, wall: 18, roof: 19 }, { x: 320, base: 108, width: 50, wall: 24, roof: 25, chimney: true }, { x: 384, base: 106, width: 36, wall: 20, roof: 18, lit: true }, { x: 466, base: 104, width: 44, wall: 20, roof: 22, chimney: true },
]

function home(layer: Layer, { x, base, width, wall, roof, lit = false, far = false, chimney = false }: Home) {
  const left = SIDE + x - width / 2
  const eaves = base - wall
  const dim = (color: RGB) => (far ? mix(color, HAZE, 0.62) : color)
  if (chimney) layer.rect(left + width * 0.7, eaves - roof * 0.9, 5, roof * 0.7, (px) => dim(WALLS[px > left + width * 0.7 + 2 ? 1 : 3]!))
  layer.rect(left + 3, eaves, width - 6, wall, (px, y) => dim(pick(WALLS, 0.72 - ((px - left) / width) * 0.4 - (y % 5 === 4 ? 0.14 : 0))))
  layer.fill(left, eaves - roof, left + width, eaves + 1, (px, y) => {
    const v = (y - eaves + roof) / roof
    const half = (width / 2) * v
    const off = px - left - width / 2
    if (Math.abs(off) > half) return undefined
    // Slates have slipped here and there
    if (!far && noise(px / 3, y / 3, 11) > 0.79 && v > 0.3 && v < 0.9) return PANE
    return dim(pick(TILES, 0.74 - (off / width) * 0.5 - (y % 4 === 3 ? 0.2 : (px + Math.floor(y / 4) * 3) % 6 === 0 ? 0.1 : 0)))
  })
  const pane = (at: number) => {
    layer.rect(at, eaves + 5, 7, 8, (px, y) => (px === at + 3 || y === eaves + 9 ? dim(WALLS[0]!) : lit ? AWAKE : dim(PANE)))
    layer.rect(at - 1, eaves + 13, 9, 1, dim(WALLS[3]!))
  }
  if (wall > 13) for (const at of [0.22, 0.6]) pane(Math.round(left + width * at))
}

// The street the sea closed over
export function village(width: number, height: number, water: number) {
  const layer = new Layer(width, height)
  for (const each of HOMES) home(layer, each)
  // Low water light
  layer.each((color, _x, y) => mix(color, hex('#10304e'), Math.max(0, (y - water) / (height - water) - 0.45) * 0.7))
  for (const { x, base, wall, lit } of HOMES) if (lit) glow(layer, SIDE + x, base - wall + 9, 26, hex('#d8c060'), { strength: 0.4 })
  return layer
}
