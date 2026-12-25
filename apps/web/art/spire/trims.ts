import { hex } from '../kit/color.ts'
import { lantern, perched, rope } from '../scenes/kit/built.ts'
import { bell } from '../scenes/kit/landmarks.ts'
import { mix, pick, tones, type Ramp } from '../scenes/kit/color.ts'
import { curve, Layer } from '../scenes/kit/layer.ts'
import { cloud, leaves } from '../scenes/kit/nature.ts'
import { BRASS, CLOTHS, COLD, INK, IRON, LAMP, LEAF, PAPER, ROPE, WOOD } from './palette.ts'

// Outer wall is the left edge
const [WIDE, TALL] = [32, 38]

const beam = (layer: Layer, y: number, long: number) => {
  layer.rect(0, y, long, 2, (_x, py) => WOOD[py === y ? 5 : 2]!)
  layer.line([[0, y + 8], [7, y + 2]], WOOD[2]!, 1.6)
}

function nest(layer: Layer) {
  beam(layer, 22, 21)
  layer.rect(7, 18, 14, 4, (x, y) => ROPE[(x * 3 + y * 5) % 7 < 3 ? 0 : (x + y) % 2 ? 1 : 2]!)
  layer.rect(9, 17, 3, 2, PAPER[3]!)
  perched(layer, 13, 18, hex('#fffdf2'), hex('#8b9fc0'))
}
function hoist(layer: Layer) {
  beam(layer, 4, 22)
  layer.line([[19, 6], [19, 24]], ROPE[1]!)
  layer.ellipse(19, 7, 2, 2, IRON[3]!)
  layer.line([[16, 27], [19, 23], [22, 27]], IRON[3]!)
  layer.poly([[15, 27], [23, 27], [22, 34], [16, 34]], (x) => pick(WOOD, 0.9 - (x - 15) / 12))
  layer.rect(15, 29, 8, 1, IRON[2]!)
}
function balcony(layer: Layer) {
  layer.poly([[0, 3], [20, 8], [20, 10], [0, 8]], (x) => CLOTHS.red[Math.floor(x / 4) % 2 ? 3 : 4]!)
  for (let x = 0; x < 20; x += 4) layer.rect(x, 8 + Math.floor(x / 9), 4, 2, CLOTHS[x % 8 ? 'red' : 'sand'][3]!)
  layer.rect(0, 28, 23, 2, (_x, y) => WOOD[y === 28 ? 5 : 2]!)
  layer.line([[0, 36], [9, 30]], WOOD[1]!, 1.6)
  for (const x of [6, 14, 22]) layer.rect(x, 20, 1, 8, WOOD[4]!)
  layer.rect(3, 20, 20, 1, WOOD[5]!)
  leaves(layer, [{ x: 6, y: 25, r: 4 }, { x: 14, y: 24, r: 4.4 }, { x: 19, y: 26, r: 3 }], LEAF, 'box', { density: 0.4 })
  for (const [x, y] of [[5, 23], [13, 22], [17, 25], [9, 26]] as const) layer.rect(x, y, 2, 2, CLOTHS.red[4]!)
}
function pennants(layer: Layer) {
  layer.line([[0, 14], [18, 2]], WOOD[4]!, 1.6)
  const cloths: Ramp[] = [CLOTHS.blue, CLOTHS.sand, CLOTHS.red]
  layer.line([[18, 2], [18, 6]], ROPE[1]!)
  layer.fill(6, 6, 18, 30, (x, y) => {
    const v = (y - 6) / 24
    if (x < 6 + v * 5 || (y > 25 && Math.abs(x - 13) < y - 25)) return undefined
    return cloths[Math.floor(v * 3.01) % 3]![Math.sin(x * 0.9 + y * 0.3) > 0.2 ? 3 : 2]!
  })
}
function patch(layer: Layer) {
  for (const [y, long, tone] of [[6, 9, 4], [12, 12, 3], [18, 10, 4], [24, 7, 3]] as const) {
    layer.rect(0, y, long, 5, (_x, py) => WOOD[py === y ? 5 : py === y + 4 ? 1 : tone]!)
    layer.dot(long - 2, y + 2, IRON[4]!)
  }
  layer.line([[4, 3], [6, 32]], WOOD[2]!, 2)
}
function ivy(layer: Layer) {
  for (const [x, long] of [[1, 34], [4, 25], [7, 15], [10, 8]] as const) for (let y = 0; y < long; y++) {
    const px = x + Math.round(Math.sin(y / 3 + x) * 1.2)
    layer.dot(px, y, LEAF[1]!)
    if (y % 3 !== 1) layer.rect(px + (y % 2 ? 0 : 1), y, 2, 2, LEAF[(y * 7 + x) % 5 > 2 ? 3 : 2]!)
    if ((y * 5 + x) % 17 === 0) layer.dot(px + 1, y, CLOTHS.sand[4]!)
  }
}
function weed(layer: Layer) {
  for (const [x, long] of [[0, 34], [2, 30], [5, 20], [8, 11]] as const) layer.line(curve([[x, 0], [x + 2, long * 0.35], [x, long * 0.7], [x + 1, long]], 6), LEAF[x % 4 ? 1 : 2]!, x < 3 ? 2 : 1)
  for (const [x, y] of [[2, 28], [6, 33], [3, 36], [9, 24], [7, 28]] as const) {
    layer.ellipse(x, y, 2, 1.7, PAPER[1]!)
    layer.dot(x, y, INK)
    layer.dot(x - 1, y - 1, PAPER[3]!)
  }
}
function chime(layer: Layer) {
  beam(layer, 5, 16)
  layer.line([[12, 7], [12, 11]], IRON[2]!)
  bell(layer, 12, 12, 13, BRASS)
  rope(layer, [12, 26], [13, 36], 0, ROPE[1]!)
}
function vane(layer: Layer) {
  layer.line([[0, 26], [15, 26], [15, 6]], IRON[2]!, 1.6)
  layer.rect(5, 11, 21, 1, BRASS[3]!)
  layer.poly([[24, 8], [30, 11.5], [24, 15]], BRASS[4]!)
  layer.sprite(['....aa..', '...aaaab', 'a..aaa..', 'aaaaaa..', '.aaaa...', '..aa....'], { a: CLOTHS.green[3]!, b: BRASS[4]! }, 11, 2)
}
// Crow's nest with a spyglass
function lookout(layer: Layer) {
  layer.poly([[1, 18], [23, 18], [20, 29], [4, 29]], (x, y) => pick(WOOD, 0.86 - x / 34 - (y % 4 === 1 ? 0.2 : 0)))
  layer.rect(0, 17, 25, 2, (_x, y) => WOOD[y === 17 ? 5 : 2]!)
  layer.line([[0, 36], [8, 30]], WOOD[1]!, 1.6)
  layer.line([[13, 15], [26, 8]], BRASS[3]!, 2)
  layer.line([[24, 8], [28, 7]], BRASS[5]!, 2)
  layer.rect(5, 6, 1, 11, WOOD[4]!)
  layer.poly([[6, 6], [13, 8], [6, 11]], CLOTHS.blue[3]!)
}

const DRAWINGS: Record<string, (layer: Layer) => void> = { nest, hoist, balcony, pennants, patch, ivy, weed, chime, vane, lookout }
export const TRIMS = Object.keys(DRAWINGS)
export function drawTrim(name: string) {
  const layer = new Layer(WIDE, TALL)
  DRAWINGS[name]!(layer)
  layer.outline(mix(INK, hex('#3a3570'), 0.4))
  return layer
}

// Lit once the floor is won
export function bracket(lit: boolean) {
  const layer = new Layer(22, 24)
  if (lit) for (const [reach, alpha] of [[10.5, 46], [7.5, 70], [5, 90]] as const) for (let y = 0; y < 24; y++) for (let x = 0; x < 22; x++) if (Math.hypot(x - 9, y - 12) <= reach) layer.set(x, y, hex('#ffb254'), alpha)
  layer.line([[0, 6], [9, 6]], IRON[2]!)
  layer.line([[0, 11], [5, 6]], IRON[2]!)
  lantern(layer, 9, 8, { ...(lit ? LAMP : COLD), iron: IRON[1]! })
  return layer
}

// Four wing beats side by side
export function flyer() {
  const beats = [
    ['.b.....b...', '.bb...bb...', '..bb.bb....', '...bbbyo...', '....ww.....'],
    ['...........', 'bb.....bb..', '.bbb.bbb...', '...bbbyo...', '....ww.....'],
    ['...........', '...........', '.bbbbbbb...', 'bb.bbbyobb.', '....ww.....'],
    ['...........', 'bb.....bb..', '.bbb.bbb...', '...bbbyo...', '....ww.....'],
  ]
  const sheet = new Layer(44, 7)
  beats.forEach((rows, i) => sheet.sprite(rows, { b: hex('#fffdf2'), w: hex('#a9c0dc'), y: hex('#3b2f4d'), o: hex('#f2a24a') }, i * 11, 1))
  return sheet
}

export function mist(seed: string, width: number, height: number, ramp: Ramp) {
  const layer = new Layer(width + 8, height + 6)
  cloud(layer, width / 2 + 4, height, width, height, ramp, seed)
  return layer
}
export const HAZE = { day: tones('#c5def0', '#e2eff5', '#f8f8f0', '#fffdf2'), late: tones('#d9a5c0', '#f3bfae', '#fbdcb6', '#fff3d2') }
