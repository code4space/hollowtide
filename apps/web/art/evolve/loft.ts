import { hex } from '../kit/color.ts'
import { lantern } from '../scenes/kit/built.ts'
import { noise, random, spot } from '../scenes/kit/chance.ts'
import { mix, pick, spread, tones } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'
import { glow, haze } from '../scenes/kit/light.ts'
import { sky, stars, streak } from '../scenes/kit/nature.ts'
import { box, coil, cord, grain } from '../scenes/home/kit.ts'
import { books } from '../spire/things.ts'
import { CLOTHS, IRON, LAMP } from '../spire/palette.ts'

export const LOFT = { width: 640, height: 128, floor: 98 }
const BOARD = spread(9, '#1d1426', '#33202f', '#4b2e35', '#66403c', '#845645', '#a47153', '#c79468')
const BEAM = spread(7, '#170f20', '#2c1a28', '#47292f', '#6b4138', '#93604a')
const ROPES = spread(5, '#4d3018', '#8a6232', '#b88d4e', '#dcb877', '#f4dfab')
const RIM = spread(6, '#3d2208', '#7d4c10', '#ad701f', '#d8942d', '#ffcf73', '#fff0b8')
const WINDOW = { x: 320, y: 50, r: 47 }

function panels(layer: Layer) {
  const { width, floor } = LOFT
  layer.rect(0, 0, width, floor, (x, y) => {
    const row = Math.floor((y + 3) / 12)
    const shift = Math.floor(spot(row, 3, 8) * 90)
    const board = Math.floor((x + shift) / 96)
    const seam = (y + 3) % 12 === 0
    const butt = (x + shift) % 96 === 0
    return grain(BOARD, 0.44 - (seam ? 0.3 : (y + 3) % 12 === 1 ? -0.12 : 0) - (butt ? 0.22 : 0) + (spot(board, row, 4) - 0.5) * 0.14, x + row * 57, y, 12)
  })
}

// The Held Wave far out, seen through the round window
function view(layer: Layer) {
  const { x: cx, y: cy, r } = WINDOW
  const pane = new Layer(LOFT.width, LOFT.height)
  sky(pane, 74, spread(12, '#2a2a68', '#54408c', '#93569a', '#d9778a', '#f79a7c', '#ffd08c'), { x: cx + 14, width: 34, pull: 0.3 })
  stars(pane, 40, 90, tones('#8f86c8', '#c8bce8', '#fff6e0'), 'loft')
  streak(pane, cx - 22, 45, 52, tones('#a75c93', '#f08a80', '#ffc48c'), 'a', 3)
  streak(pane, cx + 26, 34, 40, tones('#7a4a94', '#c86a92', '#f79a7c'), 'b', 2)
  // One great wave that never falls
  const crest = curve([[cx - 48, 72], [cx - 24, 66], [cx - 4, 52], [cx + 10, 36], [cx + 24, 30], [cx + 35, 35], [cx + 36, 44]], 12)
  const wave = spread(7, '#2c2f6c', '#4a4d94', '#7a76bc', '#b8a4d0', '#f4d0c0')
  pane.poly([...crest, [cx + 28, 42], [cx + 24, 50], [cx + 27, 60], [cx + 44, 74], [cx - 48, 74]], (x, y) => pick(wave, 0.86 - (y - 30) / 58 + (noise((x + y) / 3, (x - y) / 14, 3) - 0.5) * 0.4))
  pane.line(crest, hex('#fff0dc'), 2)
  pane.fill(0, 72, LOFT.width, LOFT.height, (x, y) => pick(spread(6, '#ffb888', '#d07a90', '#7f5598', '#46457f', '#2b2f63'), (y - 72) / 26 + (noise(x / 9, y / 1.6, 7) - 0.5) * 0.5))
  layer.fill(cx - r, cy - r, cx + r, cy + r, (x, y) => (Math.hypot(x - cx, y - cy) <= r - 5 ? pane.color(x, y) : undefined))
}

function porthole(layer: Layer) {
  const { x: cx, y: cy, r } = WINDOW
  view(layer)
  layer.fill(cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 4, (x, y) => {
    const far = Math.hypot(x - cx, y - cy)
    const side = (x - cx + (y - cy)) / (far * 1.42 || 1)
    if (far > r + 2 && Math.hypot(x - cx, y - cy - 2) <= r + 2) return BEAM[0]!
    if (far > r + 2 || far <= r - 5) return undefined
    if (far > r + 1 || far <= r - 4) return BEAM[0]!
    return pick(BEAM.concat(BOARD.slice(-2)), 0.66 - side * 0.3 + (far > r - 1.5 ? 0.12 : -0.08) + (noise(Math.atan2(y - cy, x - cx) * 9, far, 2) - 0.5) * 0.24)
  })
  // Cross bars and bolts
  layer.fill(cx - r + 5, cy - r + 5, cx + r - 5, cy + r - 5, (x, y) => {
    if (Math.hypot(x - cx, y - cy) > r - 4) return undefined
    const [dx, dy] = [Math.abs(x - cx), Math.abs(y - (cy - 6))]
    if (dx > 1 && dy > 1) return undefined
    return dx === 1 && x > cx ? BEAM[1]! : dy === 1 && y > cy - 6 ? BEAM[1]! : BEAM[4]!
  })
  for (let i = 0; i < 8; i++) {
    const turn = ((i + 0.5) / 8) * Math.PI * 2
    const [x, y] = [Math.round(cx + Math.cos(turn) * (r - 1.5)), Math.round(cy + Math.sin(turn) * (r - 1.5))]
    layer.rect(x - 1, y - 1, 3, 3, RIM[1]!)
    layer.rect(x - 1, y - 1, 2, 2, RIM[3]!)
    layer.dot(x - 1, y - 1, RIM[5]!)
  }
}

function floorboards(layer: Layer) {
  const { width, height, floor } = LOFT
  layer.rect(0, floor, width, height - floor, (x, y) => {
    const deep = y - floor
    const slope = (x - width / 2) / (90 + deep * 3.2)
    const board = Math.floor(slope * 6 + 100)
    const seam = Math.abs(slope * 6 + 100 - board) < 0.05
    const near = deep / (height - floor)
    return grain(BOARD, 0.6 + near * 0.14 - (seam ? 0.3 : 0) + (spot(board, 6, 2) - 0.5) * 0.16 - (deep < 2 ? 0.34 : 0), y * 5, board * 13 + x / 9, 21)
  })
  layer.rect(0, floor - 5, width, 5, (x, y) => grain(BEAM, y === floor - 5 ? 0.98 : 0.62 - (y - floor + 5) * 0.09, x, y, 5))
}

function beams(layer: Layer) {
  const { width, floor } = LOFT
  const upright = (x: number, w: number) => {
    layer.rect(x, 0, w, floor, (px, py) => grain(BEAM, 0.86 - ((px - x) / w) * 0.72, py, px, 8 + x))
    layer.rect(x + w, 0, 3, floor, (px, py) => mix(layer.color(px, py), hex('#120a1e'), 0.45))
  }
  for (const x of [64, 200, 430, 566]) upright(x, 9)
  layer.rect(0, 0, width, 9, (x, y) => grain(BEAM, 0.6 - y * 0.03 + (y === 8 ? 0.4 : 0), x, y, 31))
  layer.rect(0, 9, width, 3, (x, y) => mix(layer.color(x, y), hex('#120a1e'), 0.5 - (y - 9) * 0.12))
  for (const [x, w, flip] of [[73, 24, false], [209, 24, false], [430, 24, true], [566, 24, true]] as const) {
    const at = (dx: number) => (flip ? x - dx : x + dx)
    layer.poly([[at(0), 9], [at(w), 9], [at(w - 5), 9], [at(0), 9 + w - 5], [at(0), 9 + w]].map(([px, py]) => [px!, py!] as Point), (px, py) => grain(BEAM, 0.7, px + py, px - py, 6))
    layer.line([[at(w), 10], [at(0), 10 + w]], BEAM[0]!)
  }
}

function shelfBoard(layer: Layer, x: number, y: number, w: number) {
  layer.rect(x, y, w, 4, (px, py) => grain(BOARD, py === y ? 1 : 0.62 - (py - y) * 0.14, px, py, 3))
  layer.rect(x, y + 4, w, 2, (px, py) => mix(layer.color(px, py), hex('#120a1e'), 0.5))
  for (const px of [x + 4, x + w - 7]) layer.poly([[px, y + 4], [px + 3, y + 4], [px + 3, y + 6], [px, y + 11]], RIM[2]!)
}

function clutter(layer: Layer) {
  // Log books and jars
  shelfBoard(layer, 104, 40, 66)
  books(layer, 107, 40, 34, [CLOTHS.red, CLOTHS.blue, CLOTHS.green, CLOTHS.sand], 3)
  for (const [x, ink] of [[146, '#6fc8b0'], [156, '#ffb870']] as const) {
    layer.rect(x, 31, 7, 9, (px, py) => mix(hex(ink), hex('#1f1932'), px === x + 6 ? 0.5 : py > 37 ? 0.1 : 0.32))
    layer.rect(x + 1, 32, 1, 6, hex('#fff6e0'))
    layer.rect(x + 1, 29, 5, 2, RIM[2]!)
  }
  shelfBoard(layer, 480, 34, 70)
  books(layer, 516, 34, 30, [CLOTHS.plum, CLOTHS.sand, CLOTHS.blue], 8)
  // A model boat
  layer.poly([[484, 27], [508, 27], [503, 33], [489, 33]], (_x, py) => pick(CLOTHS.red, 0.8 - (py - 27) / 9))
  layer.rect(495, 13, 1, 14, BEAM[5]!)
  layer.poly([[497, 14], [506, 25], [497, 25]], CLOTHS.sand[3]!)
  layer.poly([[494, 16], [494, 25], [487, 25]], CLOTHS.sand[2]!)
  // A hammock on the right wall
  const net = curve([[442, 40], [470, 66], [510, 74], [548, 64], [566, 40]], 12)
  const cloth = CLOTHS.blue
  net.forEach(([x, y], i) => {
    const share = Math.sin((i / (net.length - 1)) * Math.PI)
    layer.rect(x, y - share * 9, 2, 3 + share * 13, (px, py) => pick(cloth, 0.86 - (py - y + share * 9) / (4 + share * 15) - (Math.floor(px / 5) % 3 === 0 ? 0.22 : 0)))
  })
  cord(layer, [[439, 36], [444, 41], [450, 48]], ROPES, 1)
  cord(layer, [[567, 36], [562, 41], [557, 50]], ROPES, 1)
  // Nets and floats from the beam
  for (const [x, ink] of [[30, CLOTHS.red], [40, CLOTHS.sand], [49, CLOTHS.blue], [596, CLOTHS.red], [606, CLOTHS.green], [615, CLOTHS.sand]] as const) {
    const drop = 26 + spot(x, 1, 3) * 22
    layer.rect(x, 9, 1, drop, ROPES[2]!)
    layer.ellipse(x, 9 + drop + 4, 4, 5, (px, py) => pick(ink, 0.76 - (px - x + py - drop - 13) / 15))
  }
  const next = random('motes')
  for (let i = 0; i < 50; i++) layer.dot(next() * LOFT.width, 14 + next() * 70, hex('#d79a68'))
}

export function loft(): Layer {
  const { width, height, floor } = LOFT
  const layer = new Layer(width, height)
  panels(layer)
  beams(layer)
  clutter(layer)
  porthole(layer)
  floorboards(layer)
  clutterOnFloor(layer)
  // Evening falls across the boards
  layer.fill(0, floor, width, height, (x, y) => {
    const u = (x - WINDOW.x) / (52 + (y - floor) * 1.1)
    if (Math.abs(u) > 1 || Math.abs(u) < 0.03) return undefined
    return mix(layer.color(x, y), hex('#ffb27a'), 0.34 * (1 - Math.abs(u) * 0.4))
  })
  for (const x of [226, 414]) {
    layer.rect(x, 9, 1, 14, ROPES[1]!)
    lantern(layer, x, 23, LAMP)
    glow(layer, x, 27, 46, hex('#ffae5c'), { strength: 0.42, rings: 7 })
    glow(layer, x, floor + 14, 40, hex('#ffae5c'), { strength: 0.2, rings: 5, flat: 0.34 })
  }
  haze(hex('#150f2a'), (x) => Math.max(0, Math.abs(x - width / 2) / (width / 2) - 0.42) * 0.7)(layer)
  return layer
}

function clutterOnFloor(layer: Layer) {
  const { floor } = LOFT
  box(layer, { x: 84, y: floor + 8, width: 34, height: 24, depth: 9, wood: BOARD.slice(1), iron: IRON, seed: 4 })
  box(layer, { x: 124, y: floor + 11, width: 24, height: 17, depth: 7, wood: BOARD.slice(2), iron: IRON, seed: 9, slats: 3 })
  coil(layer, 172, floor + 10, 12, ROPES, 4)
  box(layer, { x: 520, y: floor + 9, width: 30, height: 22, depth: 8, wood: BOARD.slice(1), iron: IRON, seed: 14 })
  coil(layer, 494, floor + 12, 12, ROPES)
}

export const SHELF = { width: 128, height: 92 }
// Repeats behind the tiles: one board under every row
export function shelf(): Layer {
  const { width, height } = SHELF
  const layer = new Layer(width, height)
  layer.rect(0, 0, width, height, (x, y) => {
    const board = Math.floor(x / 16)
    const seam = x % 16 === 0
    return grain(BOARD, 0.3 + (spot(board, 2, 6) - 0.5) * 0.09 - (seam ? 0.2 : x % 16 === 1 ? -0.07 : 0) - Math.max(0, 14 - y) * 0.012, y + board * 40, x, 17)
  })
  // Tiles stand here
  const top = height - 10
  layer.rect(0, top - 4, width, 4, (x, y) => mix(layer.color(x, y), hex('#120a1e'), 0.2 + (y - top + 4) * 0.08))
  layer.rect(0, top, width, 6, (x, y) => grain(BOARD, [0.99, 0.84, 0.7, 0.6, 0.5, 0.2][y - top]!, x, y, 41))
  layer.rect(0, top + 6, width, 4, (x, y) => mix(layer.color(x, y), hex('#120a1e'), 0.62 - (y - top - 6) * 0.13))
  layer.fill(0, 0, width, 4, (x, y) => mix(layer.color(x, y), hex('#120a1e'), 0.24 - y * 0.06))
  return layer
}

export const WALL = 128
// Dark boards behind everything, quiet enough for text plates
export function wall(): Layer {
  const layer = new Layer(WALL, WALL)
  layer.rect(0, 0, WALL, WALL, (x, y) => {
    const board = Math.floor(x / 16)
    const seam = x % 16 === 0
    const turn = (y / WALL) * Math.PI * 2
    const streak = noise(3 + Math.cos(turn) * 1.4, x * 1.3 + Math.sin(turn) * 1.4, 9)
    return pick(BOARD, 0.2 + (spot(board, 4, 6) - 0.5) * 0.07 + (streak - 0.5) * 0.2 - (seam ? 0.16 : x % 16 === 1 ? -0.05 : 0))
  })
  return layer
}
