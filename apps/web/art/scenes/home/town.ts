import { Layer, type Point } from '../kit/layer.ts'
import { mix, pick } from '../kit/color.ts'
import { noise } from '../kit/chance.ts'
import { leaves, ridge, rock } from '../kit/nature.ts'
import { cottage, stack, type Pane } from './cottage.ts'
import { sprite } from './kit.ts'
import { MOODS, type Mood } from './moods.ts'

const [WIDTH, HEIGHT] = [330, 176]

const HOUSES = [
  // Top of the hill
  { x: 6, base: 66, width: 40, height: 22, wall: 'wallB', tile: 'roofA' }, { x: 60, base: 58, width: 38, height: 20, wall: 'wallA', tile: 'roofB', flip: true }, { x: 112, base: 66, width: 36, height: 20, wall: 'wallC', tile: 'roofB' },
  // Upper street
  { x: 32, base: 98, width: 42, height: 26, wall: 'wallD', tile: 'roofB' }, { x: -14, base: 104, width: 42, height: 30, wall: 'wallC', tile: 'roofA' }, { x: 84, base: 96, width: 42, height: 26, wall: 'wallA', tile: 'roofA', flip: true }, { x: 134, base: 101, width: 40, height: 24, wall: 'wallB', tile: 'roofA' },
  // Middle street
  { x: 176, base: 128, width: 38, height: 22, wall: 'wallD', tile: 'roofA', flip: true }, { x: 8, base: 134, width: 46, height: 30, wall: 'wallA', tile: 'roofB' }, { x: 62, base: 132, width: 44, height: 28, wall: 'wallB', tile: 'roofA', flip: true }, { x: 116, base: 134, width: 46, height: 28, wall: 'wallC', tile: 'roofB' },
  // Along the wall
  { x: 214, base: 160, width: 42, height: 24, wall: 'wallA', tile: 'roofA', door: 'roofB' }, { x: 164, base: 164, width: 46, height: 34, wall: 'wallB', tile: 'roofB', door: 'roofA', storeys: 2, flip: true },
  { x: 108, base: 166, width: 50, height: 34, wall: 'wallD', tile: 'roofA', door: 'roofB', storeys: 2 }, { x: 52, base: 166, width: 50, height: 40, wall: 'wallC', tile: 'roofB', door: 'roofA', storeys: 2, flip: true }, { x: -6, base: 166, width: 50, height: 36, wall: 'wallA', tile: 'roofA', door: 'roofB', storeys: 2 },
] as const
const GREEN = [
  [{ x: 52, y: 62, r: 9 }, { x: 104, y: 60, r: 8 }, { x: 150, y: 74, r: 8 }], [{ x: 28, y: 92, r: 8 }, { x: 80, y: 92, r: 8 }, { x: 178, y: 96, r: 9 }, { x: 130, y: 88, r: 7 }],
  [{ x: 58, y: 126, r: 9 }, { x: 112, y: 124, r: 8 }, { x: 170, y: 122, r: 9 }, { x: 218, y: 126, r: 7 }], [{ x: 158, y: 160, r: 6 }, { x: 212, y: 154, r: 7 }, { x: 258, y: 158, r: 8 }, { x: 268, y: 163, r: 5 }],
]
const BEFORE: Record<number, number> = { 3: 0, 7: 1, 11: 2, 14: 3 }
const CHIMNEYS = HOUSES.map(({ x, base, width, height, ...rest }): Point => [x + Math.round(width * ('flip' in rest ? 0.3 : 0.66)), base - height - 8])

function paint(layer: Layer, mood: Mood): Pane[] {
  ridge(layer, [[0, 40], [40, 36], [90, 38], [140, 52], [186, 84], [226, 112], [262, 136], [296, 158], [326, 170]], 172, mood.hill, { seed: 8, grain: 8, tall: 0.8, rough: 0.22 })
  const panes = HOUSES.flatMap(({ x, base, width, height, wall, tile, ...rest }, i) => {
    const row = BEFORE[i]
    if (row !== undefined) leaves(layer, GREEN[row]!, mood.bush, `green${row}`)
    const [cx, cy] = CHIMNEYS[i]!
    stack(layer, cx, cy + 6, 6, 13, mood.roofA)
    return cottage(layer, {
      x, base, width, height, walls: mood[wall], tiles: mood[tile], windows: mood.dark, trim: mood.cream, seed: `cottage${i}`,
      flip: 'flip' in rest, storeys: 'storeys' in rest ? rest.storeys : 1, shutters: i % 3 ? undefined : mood.teal, ...('door' in rest && { door: mood[rest.door][3]! }),
    })
  })
  leaves(layer, GREEN[3]!, mood.bush, 'last')
  // Old sea wall, weed up to the lost water line
  rock(layer, [[-4, 164], [262, 162], [300, 166], [322, 172], [316, 176], [-4, 176]], mood.stone, { seed: 21, grain: 8, tall: 0.55, cap: 0.3, rough: 0.24, crack: 0.12 })
  layer.fill(0, 168, 320, 175, (x, y) => (layer.has(x, y) && noise(x / 7, 1, 5) * 7 + 167 < y ? mix(layer.color(x, y), mood.weed[1]!, 0.5) : undefined))
  layer.fill(0, 162, 262, 163, (x, y) => (layer.has(x, y) ? pick(mood.stone, 0.95) : undefined))
  return panes
}

const PANES = paint(new Layer(WIDTH, HEIGHT), MOODS.day)
const fromFoot = (x: number, y: number): Point => [x, y - HEIGHT]

export const TOWN = [sprite('town', WIDTH, HEIGHT, [0, HEIGHT], (layer, mood) => { paint(layer, mood) }, {
  // Pairs: corner, then size
  panes: PANES.filter(({ x, y }) => x > 0 && y > 0).flatMap(({ x, y, width, height }): Point[] => [fromFoot(x, y), [width, height]]),
  chimneys: CHIMNEYS.filter((_, i) => [0, 5, 8, 10, 13].includes(i)).map(([x, y]) => fromFoot(x + 3, y - 8)),
})]
