import { hex } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { pick, spread } from '../../scenes/kit/color.ts'
import { gull, perched } from '../../scenes/kit/built.ts'
import { shards } from '../../scenes/kit/landmarks.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { VANE } from '../../scenes/palettes.ts'
import { boulder, campfire, type Draw, REDS, shelf, tent } from './parts.ts'

const { stone, copper, gold, wood, wall, turf, cloth } = VANE
const [WHITE, WING] = [hex('#fffaf4'), hex('#8f97c0')]

const arrow = (layer: Layer, x: number, y: number, half: number, metal = copper) => {
  layer.rect(x - half, y - 1, half * 2, 3, metal[3]!)
  layer.rect(x - half, y - 1, half * 2, 1, metal[5]!)
  layer.poly([[x + half - 2, y - 6], [x + half + 8, y + 0.5], [x + half - 2, y + 7]], (_px, py) => (py < y ? metal[5]! : metal[2]!))
  layer.poly([[x - half - 6, y - 6], [x - half + 4, y], [x - half - 6, y + 7], [x - half - 1, y]], (_px, py) => (py < y ? metal[4]! : metal[1]!))
}
const greatVane = (tall: number, half: number, metal = copper): Draw => (layer, x, base) => {
  boulder(layer, x, base, 22, 9, stone, tall)
  layer.rect(x - 1, base - tall, 3, tall - 5, (px) => pick(wood, px < x ? 0.8 : 0.4))
  layer.line([[x - 8, base - tall * 0.45], [x + 9, base - tall * 0.45]], wood[1]!, 2)
  layer.ellipse(x, base - tall * 0.45, 3, 3, gold[2]!)
  arrow(layer, x - 1, base - tall, half, metal)
  layer.ellipse(x + 0.5, base - tall - 5, 3, 3, gold[3]!)
}
const ledges: Draw = (layer, x, base) => {
  boulder(layer, x - 9, base, 23, 28, stone, 11)
  boulder(layer, x + 10, base, 22, 18, stone, 13)
  for (const [dx, up] of [[-15, 28], [-6, 27], [7, 18], [14, 16]] as const) {
    layer.ellipse(x + dx + 1, base - up, 4.6, 2, wood[2]!)
    perched(layer, x + dx - 2, base - up, WHITE, WING, gold[2])
  }
  gull(layer, x + 5, base - 40, WHITE, WING)
}
const kites: Draw = (layer, x, base) => {
  const inks = [REDS, spread(4, '#2f6a78', '#5fab8c', '#e6f7c4'), spread(4, '#7a4a52', '#eab04f', '#fff6c4'), spread(4, '#5a4a9a', '#a48ce0', '#efe4ff')]
  layer.rect(x - 8, base - 5, 16, 5, wood[2]!)
  layer.rect(x - 8, base - 5, 16, 1, wood[4]!)
  for (const [i, [dx, up]] of ([[-16, 27], [-4, 43], [9, 31], [18, 46]] as const).entries()) {
    layer.line(curve([[x + (i - 1.5) * 3, base - 5], [x + dx * 0.5 + 2, base - up * 0.5], [x + dx, base - up]], 6), wall[1]!)
    const [cx, cy] = [x + dx, base - up - 3]
    layer.poly([[cx, cy - 8], [cx + 6, cy - 1], [cx, cy + 8], [cx - 6, cy - 1]], (px, py) => pick(inks[i]!, (px < cx ? 0.8 : 0.4) - (py > cy ? 0.12 : 0)))
    for (const d of [1, 2]) layer.rect(cx - 1 + (d % 2), cy + 8 + d * 3, 3, 2, inks[(i + 1) % 4]![2]!)
  }
}
const larder: Draw = (layer, x, base) => {
  shelf(layer, x, base, { width: 34, rows: 3, wood, jars: [hex('#6fa8dc'), hex('#9fd0e8'), hex('#5f86c8'), hex('#bfe3ea')] })
  layer.poly([[x - 21, base - 33], [x, base - 43], [x + 21, base - 33]], (px, py) => pick(copper, 0.76 - (px - x) / 70 - (py % 3 === 0 ? 0.18 : 0)))
}
const windbreak: Draw = (layer, x, base) => {
  layer.rect(x - 20, base - 22, 40, 22, (px, py) => pick(stone, 0.6 - (py % 5 === 0 || (px + Math.floor(py / 5) * 5) % 10 === 0 ? 0.2 : 0)))
  layer.rect(x - 21, base - 24, 42, 3, turf[4]!)
  tent(layer, x - 3, base, spread(5, '#a86a86', '#f5bd9c', '#fffbe6'), { width: 26, height: 17 })
  campfire(layer, x + 14, base)
}
const frostShelf: Draw = (layer, x, base) => {
  boulder(layer, x + 2, base, 32, 21, stone, 17)
  const ice = spread(5, '#5b9ad0', '#a9dcf0', '#ffffff')
  for (const [dy, long] of [[-20, 19], [-15, 14], [-10, 20], [-5, 12]] as const) layer.poly([[x + 6, base + dy - 2], [x + 6 - long - 10, base + dy + 1], [x + 6, base + dy + 3]], (_px, py) => pick(ice, py < base + dy + 1 ? 0.9 : 0.35))
  shards(layer, x + 14, base - 14, 14, ice, 'fr', 5)
}
const aurora: Draw = (layer, x, base) => {
  const light = spread(5, '#2f8a7c', '#5fd6a0', '#d8ffc8')
  boulder(layer, x, base, 36, 16, stone, 21)
  for (const [i, dx] of [-14, -7, 0, 7, 14].entries()) for (let up = 0; up < 38; up++) {
    const sway = Math.sin(up / 7 + i) * 3
    for (let w = 0; w < 5 - up / 10; w++) if (up < 24 || (up + w) % 3) layer.dot(x + dx + sway + w, base - 12 - up, pick(light, 0.85 - up / 46 + noise(i, up / 4, 5) * 0.2))
  }
  for (const side of [-6, 5]) layer.sprite(['yyy', '.d.'], { y: hex('#fff6c4'), d: hex('#1d2a52') }, x + side, base - 18)
}
const noDials: Draw = (layer, x, base) => {
  // A deck chair, a blanket and nothing to read
  for (const dx of [-12, 9]) {
    layer.rect(x + dx, base - 34, 3, 34, wood[3]!)
    layer.rect(x + dx, base - 34, 1, 34, wood[5]!)
  }
  layer.rect(x - 9, base - 32, 18, 19, (_px, py) => pick(cloth, (py - base) % 6 < -3 ? 0.35 : 0.85))
  layer.rect(x - 14, base - 14, 28, 5, wood[4]!)
  layer.rect(x - 14, base - 10, 28, 1, wood[1]!)
  for (const dx of [-14, 11]) layer.rect(x + dx, base - 21, 3, 21, wood[2]!)
  layer.poly([[x - 2, base - 17], [x + 13, base - 18], [x + 15, base - 3], [x - 1, base - 5]], (px, py) => pick(copper, (px + py) % 5 < 2 ? 0.55 : 0.85))
}
const letterRoom: Draw = (layer, x, base) => {
  layer.rect(x - 20, base - 34, 40, 31, wood[2]!)
  layer.rect(x - 18, base - 32, 36, 27, wood[4]!)
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const [lx, ly] = [x - 16 + i * 7, base - 30 + row * 8 + Math.round(noise(i, row, 3) * 2)]
    layer.rect(lx, ly, 5, 6, i === 3 && row === 1 ? hex('#a9d3ea') : WHITE)
    layer.rect(lx + 1, ly + 2, 3, 1, WING)
    layer.dot(lx + 2, ly, REDS[2]!)
  }
  for (const side of [-18, 16]) layer.rect(x + side, base - 5, 3, 5, wood[1]!)
  layer.poly([[x + 15, base - 45], [x + 27, base - 41], [x + 15, base - 36]], REDS[2]!)
  layer.rect(x + 14, base - 46, 1, 13, wood[0]!)
}
const loft: Draw = (layer, x, base) => {
  layer.rect(x - 13, base - 33, 26, 33, (px, py) => pick(wall, 0.86 - (px - x + 13) / 40 - (py % 6 === 0 ? 0.12 : 0)))
  layer.poly([[x - 17, base - 32], [x, base - 46], [x + 17, base - 32]], (px, py) => pick(copper, 0.8 - (px - x) / 50 - (py % 3 === 0 ? 0.16 : 0)))
  for (const [dx, up, r] of [[-6, 25, 5], [6, 25, 5], [-6, 13, 5], [6, 13, 5]] as const) {
    layer.ellipse(x + dx, base - up, r, r, gold[1]!)
    layer.ellipse(x + dx, base - up, r - 1.2, r - 1.2, WHITE)
    layer.line([[x + dx, base - up], [x + dx + 2, base - up - 2]], REDS[1]!)
  }
  layer.rect(x - 3, base - 7, 6, 7, wood[0]!)
  arrow(layer, x, base - 48, 5, gold)
}
const ironBird: Draw = (layer, x, base) => {
  const metal = spread(6, '#262a52', '#475084', '#7e8ab8', '#c5cfe4')
  boulder(layer, x, base, 40, 10, stone, 31)
  layer.line([[x - 4, base - 8], [x - 3, base - 20]], metal[1]!, 2)
  layer.line([[x + 5, base - 8], [x + 4, base - 20]], metal[1]!, 2)
  const wing = (side: number): Point[] => [[x + side * 4, base - 30], [x + side * 14, base - 47], [x + side * 25, base - 50], [x + side * 23, base - 40], [x + side * 20, base - 32], [x + side * 14, base - 25], [x + side * 5, base - 20]]
  for (const side of [-1, 1]) {
    layer.poly(wing(side), (px, py) => pick(metal, (side < 0 ? 0.76 : 0.5) - ((Math.abs(px - x) + py) % 5 === 0 ? 0.3 : 0)))
    layer.line([[x + side * 6, base - 30], [x + side * 24, base - 49]], gold[2]!, 2)
  }
  layer.ellipse(x, base - 25, 8, 9, (px, py) => pick(metal, 0.86 - (px - x + 8) / 24 - (py % 4 === 0 ? 0.16 : 0)))
  layer.ellipse(x - 2, base - 38, 5, 5, metal[4]!)
  layer.poly([[x - 6, base - 39], [x - 14, base - 36], [x - 6, base - 35]], gold[3]!)
  layer.rect(x - 4, base - 40, 2, 2, hex('#ff7a4a'))
  for (const dx of [-3, 0, 3]) layer.line([[x + dx, base - 42], [x + dx + 1, base - 48]], gold[2]!, 1)
}
export const VANE_PLACES: Record<string, Draw | string> = {
  quay: 'windsock', lowvane: greatVane(38, 14), gulls: ledges, kites, larder, perch: windbreak, spindle: greatVane(44, 12, spread(6, '#6b4322', '#d79c3d', '#ffedb0')), shelf: frostShelf,
  highvane: greatVane(48, 15, spread(6, '#5a3a4a', '#a5706a', '#e2b7a0')), crown: aurora, eye: noDials, letters: letterRoom, loft, ironbird: ironBird,
}
