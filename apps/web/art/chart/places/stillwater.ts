import { hex } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { pick, spread } from '../../scenes/kit/color.ts'
import { boat, lamp } from '../../scenes/kit/built.ts'
import { bell, moonDial } from '../../scenes/kit/landmarks.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { STILLWATER } from '../../scenes/palettes.ts'
import { arch, type Draw } from './parts.ts'

const { stone, brass, wood } = STILLWATER
const WATER = spread(5, '#16306a', '#2f86a8', '#9fe8d8')
const FACE = hex('#1d2a66')
const MOON = hex('#fff2c2')

const plinth = (layer: Layer, x: number, base: number, wide: number, tall: number) => {
  layer.rect(x - wide / 2, base - tall, wide, tall, (px, py) => pick(stone, 0.66 - ((px - x + wide / 2) / wide) * 0.4 - (py === base - tall ? -0.3 : 0)))
  layer.rect(x - wide / 2 - 2, base - 3, wide + 4, 3, stone[3]!)
}
// A ring of tide glass on a plinth, with its sign inside
const seal = (sign: (layer: Layer, x: number, y: number) => void): Draw => (layer, x, base) => {
  plinth(layer, x, base, 24, 9)
  layer.ellipse(x, base - 27, 18, 18, (px, py) => pick(brass, 0.86 - (px - x + py - base + 27) / 52))
  layer.ellipse(x, base - 27, 14.4, 14.4, brass[1]!)
  layer.ellipse(x, base - 27, 13.4, 13.4, (px, py) => pick(WATER, 0.16 + (noise(px / 5, py / 2, 8) > 0.6 ? 0.18 : 0)))
  for (let i = 0; i < 12; i++) layer.dot(x + Math.cos((i / 6) * Math.PI) * 16.2, base - 27 + Math.sin((i / 6) * Math.PI) * 16.2, brass[1]!)
  sign(layer, x, base - 27)
}
const bellSign = (layer: Layer, x: number, y: number) => bell(layer, x, y - 9, 18, brass)
const glassSign = (layer: Layer, x: number, y: number) => {
  layer.poly([[x, y - 11], [x + 8, y - 2], [x, y + 11], [x - 8, y - 2]], (px, py) => pick(spread(5, '#1f7a80', '#82d9b4', '#fbfff0'), px < x ? (py < y ? 1 : 0.6) : py < y ? 0.66 : 0.16))
}
const moonSign = (layer: Layer, x: number, y: number) => layer.ellipse(x, y, 9.4, 9.4, (px, py) => (Math.hypot(px - x - 5, py - y + 2) < 8 ? undefined : pick(spread(4, '#d79c3d', '#ffe38f', '#fffbe6'), 0.95 - (px - x + 9) / 18)))
const lampSign = (layer: Layer, x: number, y: number) => {
  layer.ellipse(x, y + 2, 7, 7, hex('#ff9d3c'))
  layer.ellipse(x, y + 3, 4.4, 4.6, hex('#ffe38f'))
  layer.poly([[x - 5, y], [x, y - 11], [x + 5, y]], hex('#ff9d3c'))
  layer.poly([[x - 2, y + 2], [x, y - 5], [x + 2, y + 2]], hex('#fffbe6'))
}
const strandLine: Draw = (layer, x, base) => {
  boat(layer, { x: x - 1, y: base, length: 38, turn: -7, hull: spread(6, '#6d2436', '#c2473c', '#ee7f5e', '#f9b48c'), trim: MOON, inside: wood[0]!, stripe: MOON, mast: 36, cabin: spread(5, '#17555a', '#2f8f88', '#7cc4ac'), window: brass[4]! })
}
const fleet: Draw = (layer, x, base) => {
  const sail = spread(5, '#7f8fb8', '#c9d3e4', '#fbfdf4')
  boat(layer, { x: x - 11, y: base - 7, length: 25, hull: wood, trim: wood[5]!, inside: wood[0]!, mast: 34, sail })
  boat(layer, { x: x + 13, y: base - 6, length: 25, flip: true, hull: wood, trim: wood[5]!, inside: wood[0]!, mast: 38, sail })
  boat(layer, { x: x + 1, y: base, length: 28, hull: wood, trim: wood[5]!, inside: wood[0]!, mast: 33, sail })
}
const models: Draw = (layer, x, base) => {
  layer.rect(x - 20, base - 15, 40, 4, wood[4]!)
  for (const dx of [-18, 14]) layer.rect(x + dx, base - 11, 4, 11, wood[2]!)
  layer.ellipse(x - 9, base - 17, 7, 2.6, hex('#efd8a0'))
  layer.rect(x - 11, base - 26, 4, 9, MOON)
  layer.ellipse(x + 9, base - 17, 7, 2.6, hex('#5c8c61'))
  layer.ellipse(x + 9, base - 22, 4.4, 4, hex('#3f7259'))
  for (const side of [-9, 9]) {
    for (let a = 0; a <= 20; a++) layer.dot(x + side + Math.cos((a / 20) * Math.PI) * 9.4, base - 16 - Math.sin((a / 20) * Math.PI) * 16, hex('#d9f4f6'))
    layer.line([[x + side - 6, base - 25], [x + side - 4, base - 28]], hex('#ffffff'))
    layer.rect(x + side - 1, base - 34, 2, 2, brass[4]!)
  }
}
const tally: Draw = (layer, x, base) => {
  layer.rect(x - 19, base - 33, 38, 33, (px, py) => pick(stone, 0.7 - (px - x + 19) / 110 - (py === base - 33 ? -0.2 : 0)))
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
    const [tx, ty] = [x - 16 + i * 9, base - 29 + row * 8]
    if (row === 2 && (i === 1 || i === 2)) continue
    for (let n = 0; n < 4; n++) layer.rect(tx + n * 2 - 1 + 1, ty, 1, 5, FACE)
    layer.line([[tx - 1, ty + 4], [tx + 7, ty + 1]], FACE)
  }
  arch(layer, x, base, 16, 15, stone, hex('#ffcf7a'))
  layer.rect(x - 22, base - 36, 44, 4, stone[6]!)
}
const terraces: Draw = (layer, x, base) => {
  for (let i = 0; i < 5; i++) {
    const wide = 44 - i * 7
    layer.rect(x - wide / 2, base - 6 - i * 6, wide, 6, (px, py) => pick(stone, py === base - 6 - i * 6 ? 1 : 0.55 - ((px - x + wide / 2) / wide) * 0.3 - (px % 7 === 0 ? 0.12 : 0)))
  }
  moonDial(layer, x, base - 40, 8, brass, FACE, MOON)
}
const crestWalk: Draw = (layer, x, base) => {
  const back = curve([[x - 22, base], [x - 14, base - 22], [x + 2, base - 38], [x + 16, base - 35], [x + 18, base - 25]], 8)
  layer.poly([...back, [x + 10, base - 27], [x + 4, base - 16], [x + 14, base]] as Point[], (px, py) => pick(WATER, 0.24 + ((base - py) / 40) * 0.5 + Math.sin((px + py * 0.6) / 2.4) * 0.16))
  back.forEach(([px, py], i) => { if (i > 7) layer.ellipse(px, py, 2 + (i % 3) * 0.7, 2.4, hex('#fbfdf4')) })
  layer.line([[x - 20, base - 9], [x + 21, base - 14]], brass[1]!, 2)
  for (let i = 0; i < 6; i++) layer.line([[x - 19 + i * 8, base - 9 - i], [x - 19 + i * 8, base - 16 - i]], brass[2]!)
  layer.line([[x - 20, base - 16], [x + 21, base - 21]], brass[4]!)
}
const wheel = (layer: Layer, x: number, y: number, r: number, turn: number) => {
  for (let i = 0; i < r * 1.6; i++) {
    const a = (i / Math.round(r * 0.8)) * Math.PI + turn
    if (i < Math.round(r * 1.6)) layer.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.9, 1.9, brass[2]!)
  }
  layer.ellipse(x, y, r, r, (px, py) => {
    const reach = Math.hypot(px - x, py - y) / r
    const a = Math.atan2(py - y, px - x) + turn
    if (reach > 0.72 || reach < 0.3) return pick(brass, 0.84 - (px - x + py - y) / (r * 3.4))
    return Math.abs(Math.sin(a * 2.5)) < 0.3 ? brass[3]! : hex('#182048')
  })
}
const engine: Draw = (layer, x, base) => {
  plinth(layer, x, base, 40, 5)
  wheel(layer, x - 8, base - 21, 14, 0.2)
  wheel(layer, x + 13, base - 13, 8, 0.7)
  wheel(layer, x + 12, base - 31, 6, 0.4)
}
const kettle: Draw = (layer, x, base) => {
  const red = spread(5, '#6d2436', '#c2473c', '#f9b48c')
  layer.rect(x - 16, base - 13, 32, 13, (px) => pick(stone, 0.42 - ((px - x) % 6 === 0 ? 0.2 : 0)))
  layer.ellipse(x - 1, base - 5, 6, 4, hex('#ff9d3c'))
  layer.ellipse(x - 1, base - 4, 3, 3, hex('#fff2c2'))
  layer.rect(x - 18, base - 15, 36, 3, stone[5]!)
  layer.ellipse(x - 2, base - 23, 11, 8.4, (px, py) => pick(red, 0.88 - (px - x + py - base + 34) / 38))
  layer.poly([[x + 6, base - 24], [x + 17, base - 31], [x + 18, base - 28], [x + 8, base - 19]], red[1]!)
  layer.line(curve([[x - 10, base - 29], [x - 2, base - 39], [x + 6, base - 29]], 8), hex('#2a1a30'), 2)
  layer.rect(x - 5, base - 33, 6, 2, red[3]!)
  for (const [dx, up, r] of [[20, 34, 2.6], [17, 40, 3.4], [22, 46, 2.6]] as const) layer.ellipse(x + dx, base - up, r, r, hex('#eef4f6'))
}
const heldTide: Draw = (layer, x, base) => {
  const back = curve([[x - 25, base], [x - 19, base - 27], [x - 2, base - 50], [x + 17, base - 50], [x + 24, base - 38], [x + 19, base - 30]], 10)
  const inner = curve([[x + 19, base - 30], [x + 13, base - 38], [x + 3, base - 32], [x + 1, base - 16], [x + 12, base]], 8)
  layer.poly([...back, ...inner], (px, py) => pick(WATER, 0.14 + ((base - py) / 52) * 0.6 + Math.sin((px * 0.7 + py) / 2.6) * 0.14))
  for (const [i, up] of [11, 18, 25].entries()) layer.line(curve([[x - 18 + i * 2, base - up], [x - 9, base - up - 5], [x + 1, base - up + 1]], 6), wood[4]!, 2)
  moonDial(layer, x - 8, base - 26, 6, brass, FACE, MOON)
  back.forEach(([px, py], i) => { if (i > 13) layer.ellipse(px, py, 2.4 + (i % 4) * 0.7, 2.8, hex('#fbfdf4')) })
  layer.sprite(['mm.', '.mm'], { m: MOON }, x + 9, base - 44)
}
const lowTide: Draw = (layer, x, base) => {
  layer.ellipse(x, base - 8, 23, 8, (px, py) => pick(spread(4, '#d9ae78', '#efd29e', '#fae8c2'), 0.7 + (noise(px / 4, py / 2, 5) - 0.5) * 0.6))
  layer.rect(x - 9, base - 21, 16, 12, wood[1]!)
  layer.rect(x - 7, base - 19, 12, 10, hex('#101a48'))
  layer.poly([[x - 9, base - 21], [x + 7, base - 21], [x + 11, base - 33], [x - 5, base - 33]], (px) => pick(wood, 0.66 - (px % 4 === 0 ? 0.26 : 0)))
  for (const [dx, up] of [[-17, 6], [10, 4]] as const) layer.sprite(['c...c', '.ccc.', 'cCCCc'], { c: hex('#e2705a'), C: hex('#c2473c') }, x + dx, base - up)
  lamp(layer, x + 17, base - 9, 14, { iron: hex('#191a30'), glass: hex('#ffb24f'), core: hex('#fff6c9') })
}
export const STILLWATER_PLACES: Record<string, Draw | string> = {
  strand: strandLine, fleet, gallery: models, tally, terrace: terraces, bell: seal(bellSign), lamp: seal(lampSign), glass: seal(glassSign), moon: seal(moonSign), crest: crestWalk, engine, kettle, wave: heldTide, lowtide: lowTide,
}
