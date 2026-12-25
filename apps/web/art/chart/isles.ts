import { hex, type RGB } from '../kit/color.ts'
import { noise } from '../scenes/kit/chance.ts'
import { mix, pick, type Ramp, spread } from '../scenes/kit/color.ts'
import { bellTower, bottleKiln, hangLamps, mangrove, moonDial, observatory, shards, smokestack, stack, windmill, ropeBridge } from '../scenes/kit/landmarks.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { palm, rock, tuft } from '../scenes/kit/nature.ts'
import { boat } from '../scenes/kit/built.ts'
import { DRYBELL, KILN, LANTERNMIRE, STILLWATER, VANE } from '../scenes/palettes.ts'
import { INK, paint, type Pieces, scattered, sounding, veil, VELLUM, WASH } from './kit.ts'

export const ISLE = { width: 112, height: 92, foot: [56, 62] as const }
const { width: W, height: H, foot: [CX, CY] } = ISLE

interface Shore { x: number; y: number; rx: number; ry: number; seed: number; rough?: number }
interface Land { shores: Shore[]; ramp: Ramp; cliff: Ramp; high?: number; speckle?: (layer: Layer) => void }

// Pixels outside a flattened, ragged circle, below 0 is land
const reachOf = ({ x, y, rx, ry, seed, rough = 0.24 }: Shore, px: number, py: number) => {
  const [dx, dy] = [(px - x) / rx, (py - y) / ry]
  const angle = Math.atan2(dy, dx)
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const edge = 1 + (noise(cos * 1.6 + 9, sin * 1.6 + 9, seed) - 0.5) * rough * 2 + (noise(cos * 5 + 20, sin * 5 + 20, seed + 3) - 0.5) * rough * 0.8
  return (Math.hypot(dx, dy) / edge - 1) * Math.hypot(rx * cos * 0.62, ry * sin * 1.25)
}

function land(layer: Layer, { shores, ramp, cliff, high = 3, speckle }: Land) {
  const field = (x: number, y: number) => Math.min(...shores.map((shore) => reachOf(shore, x, y)))
  const rings: [number, number, number][] = [[2.6, 0.62, 0], [5.4, 0.42, 0.34], [9, 0.26, 0.44]]
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const out = field(x, y)
    if (out < 0 || out > 12) continue
    veil(layer, x, y, WASH[out < 4 ? 2 : 3]!, out < 1.6 ? 0.5 : out < 4 ? 0.36 : out < 8 ? 0.2 : 0.1)
    for (const [at, share, gap] of rings) if (Math.abs(out - at) < 0.52 && noise(x / 7, y / 4, 31 + at) > gap) veil(layer, x, y, WASH[1]!, share)
  }
  const ground = new Layer(W, H)
  ground.fill(0, 0, W - 1, H - 1, (x, y) => {
    const out = field(x, y)
    if (out < 0) {
      const slope = field(x - 2, y - 2) - field(x + 2, y + 2)
      const rolling = noise(x / 8, y / 5, 12) - 0.5
      return pick(ramp, 0.58 + slope * 0.05 + rolling * 0.5 + Math.min(0.12, -out * 0.012))
    }
    for (let up = 1; up <= high; up++) if (field(x, y - up) < 0) return pick(cliff, 0.62 - (up / high) * 0.36 - (noise(x / 2.4, 3, 5) - 0.5) * 0.7)
    return undefined
  })
  speckle?.(ground)
  ground.outline(INK)
  layer.stamp(ground)
}

const standing = (layer: Layer, draw: (sketch: Layer) => void) => {
  const sketch = new Layer(W, H)
  draw(sketch)
  sketch.outline(INK)
  layer.stamp(sketch)
}
// Shade on the lee side
const shade = (layer: Layer, x: number, y: number, rx: number, ry: number, ink: RGB, amount = 0.4) =>
  layer.ellipse(x, y, rx, ry, (px, py) => (layer.get(px, py)[3] === 255 ? mix(layer.color(px, py), ink, amount) : undefined))

const depths = (layer: Layer, marks: readonly (readonly [number, number, number])[]) => marks.forEach(([x, y, depth]) => sounding(layer, x, y, depth, WASH[1]!, 0.72))

const DUNE = spread(6, '#c99a66', '#e2bf86', '#efd8a0', '#f8ecc4')
const drybell = () => paint(W, H, (layer) => {
  land(layer, {
    shores: [{ x: CX - 2, y: CY + 2, rx: 36, ry: 14, seed: 4 }, { x: CX + 26, y: CY - 5, rx: 14, ry: 7, seed: 9 }, { x: CX - 44, y: CY + 12, rx: 5, ry: 2.4, seed: 5 }],
    ramp: DUNE, cliff: spread(3, '#8a5a48', '#c08a5e'), high: 2,
    speckle: (ground) => { for (const [a, b, c] of scattered('dune', 26)) ground.dot(CX - 34 + a * 70, CY - 8 + b * 20, (x, y) => (ground.has(x, y) ? DUNE[c > 0.5 ? 1 : 5]! : undefined)) },
  })
  shade(layer, CX + 9, CY + 4, 12, 3, hex('#8a5a5c'))
  standing(layer, (sketch) => bellTower(sketch, CX, CY + 4, 50, DRYBELL.tower))
  standing(layer, (sketch) => palm(sketch, CX - 22, CY + 8, 20, -5, { trunk: DRYBELL.wood, leaf: DRYBELL.bush }, 'c1'))
  standing(layer, (sketch) => palm(sketch, CX + 24, CY + 1, 15, 4, { trunk: DRYBELL.wood, leaf: DRYBELL.bush }, 'c2'))
  tuft(layer, CX + 14, CY + 9, 5, DRYBELL.bush, 'ct', 1)
  standing(layer, (sketch) => void boat(sketch, { x: CX - 36, y: CY + 20, length: 15, turn: 8, hull: DRYBELL.grey, trim: hex('#fdf3dc'), inside: DRYBELL.wood[0]! }))
  depths(layer, [[4, 52, 3], [101, 74, 5]])
})

const MIRE = spread(6, '#22483f', '#346556', '#4d8064', '#7a9d6e', '#a9b77c')
const lanternmire = () => paint(W, H, (layer) => {
  land(layer, {
    shores: [
      { x: CX - 4, y: CY + 3, rx: 27, ry: 11, seed: 14, rough: 0.34 }, { x: CX + 27, y: CY - 3, rx: 13, ry: 6, seed: 19, rough: 0.34 },
      { x: CX - 36, y: CY - 2, rx: 9, ry: 5, seed: 3, rough: 0.3 }, { x: CX + 31, y: CY + 13, rx: 8, ry: 3.4, seed: 8 }, { x: CX - 27, y: CY + 17, rx: 6, ry: 2.6, seed: 6 },
    ],
    ramp: MIRE, cliff: spread(3, '#1b2b38', '#4b6263'), high: 2,
  })
  shade(layer, CX + 4, CY + 5, 17, 4, hex('#12243a'), 0.5)
  standing(layer, (sketch) => {
    const tips = mangrove(sketch, CX - 2, CY + 5, 47, { bark: LANTERNMIRE.bark.slice(1), leaf: LANTERNMIRE.leaf.slice(1) }, 'mapA', { reach: 0.9 })
    hangLamps(sketch, [[tips[0]![0] + 2, CY - 30], [tips[1]![0] + 3, CY - 27], [tips[3]![0], CY - 30], [tips[4]![0] - 1, CY - 28]], 4, LANTERNMIRE.lamp)
  })
  standing(layer, (sketch) => void mangrove(sketch, CX - 36, CY + 1, 19, { bark: LANTERNMIRE.bark.slice(1), leaf: LANTERNMIRE.leaf.slice(1) }, 'cB'))
  standing(layer, (sketch) => void mangrove(sketch, CX + 29, CY, 22, { bark: LANTERNMIRE.bark.slice(1), leaf: LANTERNMIRE.leaf.slice(1) }, 'cC'))
  for (const [x, y] of [[CX - 26, CY + 16], [CX + 32, CY + 12], [CX + 16, CY + 10]] as const) tuft(layer, x, y, 6, LANTERNMIRE.leaf, `m${x}`, 1)
  depths(layer, [[2, 74, 1], [102, 50, 2]])
})

const kiln = () => paint(W, H, (layer) => {
  const [ox, oy, hole] = [CX, CY + 7, { rx: 17, ry: 5 }]
  land(layer, {
    shores: [{ x: ox, y: oy - 2, rx: 41, ry: 15, seed: 24, rough: 0.2 }], ramp: spread(6, '#5f3540', '#8a5550', '#a97764', '#c99a7c'), cliff: spread(3, '#2c1830', '#6b3f49'), high: 3,
  })
  // The red lagoon in the ring
  const lagoon = new Layer(W, H)
  lagoon.ellipse(ox, oy + 1, hole.rx, hole.ry, (x, y) => pick(KILN.fire, 0.2 + (noise(x / 4, y / 1.6, 7) > 0.56 ? 0.36 : 0.1)))
  lagoon.ellipse(ox - 3, oy + 1.5, 8, 1.8, KILN.fire[2]!)
  lagoon.outline(INK)
  layer.stamp(lagoon)
  standing(layer, (sketch) => bottleKiln(sketch, CX - 3, CY + 2, 44, KILN.brick, KILN.fire, KILN.iron))
  standing(layer, (sketch) => bottleKiln(sketch, CX + 25, CY + 5, 24, KILN.brick, KILN.fire, KILN.iron))
  standing(layer, (sketch) => smokestack(sketch, CX - 31, CY + 4, 5, 25, KILN.brick, KILN.rock[1]!))
  standing(layer, (sketch) => shards(sketch, CX - 23, CY + 17, 9, KILN.glass, 'cg', 5))
  standing(layer, (sketch) => shards(sketch, CX + 24, CY + 18, 7, KILN.rose, 'cr', 4))
  depths(layer, [[2, 58, 7], [103, 74, 9]])
})

const vane = () => paint(W, H, (layer) => {
  const feet = [[CX - 33, CY + 13, 8], [CX, CY + 17, 13], [CX + 33, CY + 10, 9], [CX + 19, CY + 19, 4]] as const
  land(layer, { shores: feet.map(([x, y, rx], i) => ({ x, y, rx, ry: 3.6, seed: 30 + i, rough: 0.2 })), ramp: VANE.stone.slice(1, 4), cliff: VANE.stone.slice(0, 3), high: 1 })
  standing(layer, (sketch) => stack(sketch, CX - 33, CY - 16, 15, CY + 13, VANE.stone, VANE.turf, 23))
  standing(layer, (sketch) => stack(sketch, CX + 33, CY - 21, 16, CY + 10, VANE.stone, VANE.turf, 9))
  standing(layer, (sketch) => stack(sketch, CX, CY - 5, 25, CY + 17, VANE.stone, VANE.turf, 7))
  standing(layer, (sketch) => {
    ropeBridge(sketch, [CX - 26, CY - 13], [CX - 12, CY - 4], 3, VANE.wood, VANE.wood[1]!, 4)
    ropeBridge(sketch, [CX + 11, CY - 4], [CX + 26, CY - 18], 4, VANE.wood, VANE.wood[1]!, 4)
  })
  standing(layer, (sketch) => windmill(sketch, CX, CY - 4, 47, { wall: VANE.wall, cap: VANE.copper, wood: VANE.wood, cloth: VANE.cloth, window: VANE.window }, 24))
  depths(layer, [[1, 66, 40], [102, 60, 41]])
})

const stillwater = () => paint(W, H, (layer) => {
  land(layer, {
    shores: [{ x: CX, y: CY + 4, rx: 39, ry: 13, seed: 41, rough: 0.12 }, { x: CX + 40, y: CY + 15, rx: 6, ry: 2.4, seed: 5 }],
    ramp: spread(6, '#4a5684', '#6373a0', '#8493b4', '#aebbcd'), cliff: STILLWATER.stone, high: 4,
    speckle: (ground) => ground.each((color, x, y) => ((y + 2) % 6 === 0 || (x + (Math.floor((y + 2) / 6) % 2) * 6) % 12 === 0 ? mix(color, STILLWATER.stone[1]!, 0.3) : undefined)),
  })
  shade(layer, CX + 8, CY + 6, 22, 4, STILLWATER.ink)
  standing(layer, (sketch) => observatory(sketch, CX - 2, CY + 5, 46, STILLWATER.stone, STILLWATER.brass, STILLWATER.gold, STILLWATER.hole))
  standing(layer, (sketch) => {
    rock(sketch, [[CX + 19, CY + 9], [CX + 21, CY + 2], [CX + 33, CY + 2], [CX + 35, CY + 9]], STILLWATER.stone, { seed: 8, grain: 4 })
    moonDial(sketch, CX + 27, CY - 7, 8, STILLWATER.brass, hex('#1d2a66'), hex('#fff2c2'))
  })
  standing(layer, (sketch) => void boat(sketch, { x: CX - 34, y: CY + 11, length: 16, turn: -4, hull: STILLWATER.wood, trim: STILLWATER.wood[5]!, inside: STILLWATER.wood[0]!, mast: 19 }))
  depths(layer, [[2, 60, 99], [102, 56, 99]])
})

const GRAPHITE = hex('#655a69')
const luma = ([r, g, b]: RGB) => (r * 0.3 + g * 0.59 + b * 0.11) / 255
// The same land before anybody has been there
const pencil = (painted: () => Layer) => () => {
  const from = painted()
  return paint(W, H, (layer) => {
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && from.get(x, y)[3] === 255
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!solid(x, y)) continue
      const here = luma(from.color(x, y))
      const ink = from.color(x, y).every((value, i) => value === INK[i])
      const edge = Math.abs(here - luma(from.color(x + 1, y))) + Math.abs(here - luma(from.color(x, y + 1)))
      layer.set(x, y, VELLUM[4]!, 150)
      const unsure = noise(x / 5, y / 5, 60)
      if (ink) veil(layer, x, y, GRAPHITE, unsure > 0.26 ? 1 : 0.55)
      else if (edge > 0.46) veil(layer, x, y, GRAPHITE, 0.3)
      else if (here < 0.46 && (x + y) % 3 === 0) veil(layer, x, y, GRAPHITE, 0.3)
    }
  })
}

// Juno keeps a thumb on this part of the chart
const thumbed = (layer: Layer) => {
  for (const [cx, cy, share] of [[CX + 14, CY - 2, 0.85], [CX + 38, CY + 18, 0.5]] as const) for (let y = -15; y <= 15; y++) for (let x = -10; x <= 10; x++) {
    const reach = Math.hypot(x / 10, y / 15)
    if (reach > 1) continue
    const whorl = Math.hypot(x * 1.5, (y - 2) * 0.92) + Math.sin(Math.atan2(y, x) * 2 + 1) * 1.2
    if (Math.floor(whorl) % 3 < 2 && noise(cx + x / 3, y / 3, 70) > 0.24) veil(layer, cx + x, cy + y, WASH[0]!, share * (reach > 0.85 ? 0.5 : 1))
  }
  return layer
}

const PAINTED = { drybell, lanternmire, kiln, vane, stillwater }
export const ISLES: Pieces = {
  ...Object.fromEntries(Object.entries(PAINTED).map(([id, draw]) => [`isle-${id}`, draw])),
  ...Object.fromEntries(Object.entries(PAINTED).map(([id, draw]) => [`isle-${id}-pencil`, id === 'stillwater' ? () => thumbed(pencil(draw)()) : pencil(draw)])),
}
