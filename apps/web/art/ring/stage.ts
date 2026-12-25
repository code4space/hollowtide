import { hex } from '../kit/color.ts'
import { noise, spot } from '../scenes/kit/chance.ts'
import { mix, pick, spread, type Ramp } from '../scenes/kit/color.ts'
import { curve, type Layer } from '../scenes/kit/layer.ts'
import { DUSK } from '../scenes/title/palette.ts'
import { piece } from '../scenes/title/sheet.ts'

const { wood, ink, shade, light } = DUSK
const ROPE = ['#5b3c4a', '#9a6b5c', '#d8a77c', '#f6d9a4'].map(hex)
export const CLOTH = {
  red: spread(6, '#3d1230', '#7a2236', '#b63a3c', '#e2664c', '#f7a372'),
  blue: spread(6, '#151d4c', '#243f7e', '#356dac', '#5d9fc9', '#a5d6dc'),
} as const

const [BACK, FEET] = [2, 28]
const VANISH = -150
// Boards, scrubbed pale where people fight
const deck = (name: string, W: number, FRONT: number) => piece(name, W, FRONT + 22, [W / 2, FEET], (layer: Layer) => {
  layer.fill(0, BACK, W - 1, FRONT, (x, y) => {
    const depth = (y - VANISH) / (FRONT - VANISH)
    const across = (x - W / 2) / depth / 15
    const board = Math.floor(across)
    const seam = across - board < 0.09
    const worn = Math.max(0, 1 - Math.hypot((x - W / 2) / (W * 0.34), (y - (FRONT + BACK) / 2) / (FRONT * 0.48))) * 0.18
    const tone = 0.56 + worn + (spot(board, 2, 9) - 0.5) * 0.18 + (noise((x - W / 2) / depth / 2.2, y / 12, 11) - 0.5) * 0.14
    return mix(pick(wood, seam ? 0.22 : tone), light, y < FRONT / 2 && !seam ? 0.1 : 0)
  })
  layer.fill(0, FRONT + 1, W - 1, FRONT + 12, (x, y) => {
    const row = y - FRONT
    return pick(wood, (row < 3 ? 0.86 : row > 10 ? 0.12 : 0.46) + (noise(x / 13, row / 2, 7) - 0.5) * 0.2 + (x % 95 === 40 ? -0.26 : 0))
  })
  layer.fill(0, FRONT + 13, W - 1, FRONT + 20, (_x, y) => mix(ink, shade, (y - FRONT - 12) / 10))
})
// Phones see one corner behind the other
export const decks = [deck('deck', 760, 54), deck('deck-deep', 430, 118)]

const PANEL = 96
// One post and the ropes to the next
export const ropes = piece('ropes', PANEL + 8, 44, [4, 40], (layer: Layer) => {
  for (const [y, sag] of [[13, 5], [25, 6]] as const) {
    const line = curve([[4, y], [4 + PANEL / 2, y + sag], [4 + PANEL, y]], 14)
    layer.line(line, ROPE[1]!, 2)
    layer.line(line, (x) => ROPE[x % 5 < 2 ? 3 : 2]!)
  }
  layer.rect(1, 6, 7, 35, (x, y) => pick(wood, 0.84 - (x - 1) * 0.1 + (noise(x, y / 6, 3) - 0.5) * 0.2))
  for (const y of [12, 24]) layer.rect(0, y, 9, 4, (x, py) => ROPE[(x + py) % 3 ? 2 : 1]!)
  layer.ellipse(4, 6, 4.4, 2.4, wood.at(-1)!)
})

function dais(layer: Layer, wide: number, cloth: Ramp) {
  const [top, floor] = [4, 30]
  layer.fill(4, top, wide - 5, top + 12, (x, y) => {
    const slope = (top + 12 - y) * 0.6
    if (x < 4 + slope || x > wide - 5 - slope) return undefined
    return pick(cloth, 0.68 - Math.abs(x - wide / 2) / wide * 0.3 + (noise(x / 6, y / 3, 5) - 0.5) * 0.12 + (y === top ? 0.2 : 0))
  })
  layer.fill(2, top + 13, wide - 3, floor, (x, y) => {
    const swag = 13 + Math.abs(Math.sin(((x - 2) / (wide - 4)) * Math.PI * Math.round(wide / 24))) * 5
    const row = y - top - 13
    if (row < 2) return hex(row ? '#b77d3a' : '#ffd98a')
    if (row > swag - 1) return pick(wood, 0.2 + (x % 9 === 0 ? -0.12 : 0))
    if (row > swag - 2.4) return hex('#ffcf73')
    return pick(cloth, 0.4 + Math.sin(((x - 2) / (wide - 4)) * Math.PI * Math.round(wide / 24) * 2) * 0.16 - row * 0.012)
  })
}
export const stands = (['red', 'blue'] as const).flatMap((name) => ([['', 212], ['-mid', 168], ['-small', 104]] as const).map(([size, wide]) =>
  piece(`stand-${name}${size}`, wide, 34, [wide / 2, 10], (layer: Layer) => dais(layer, wide, CLOTH[name]))))

// Posts and a roof for the bell
export const gallows = piece('gallows', 78, 110, [39, 104], (layer: Layer) => {
  for (const x of [8, 64]) {
    layer.rect(x, 22, 6, 84, (px, y) => pick(wood, 0.74 - (px - x) * 0.09 + (noise(px / 2, y / 8, 4) - 0.5) * 0.2))
    layer.rect(x - 3, 100, 12, 7, (_px, y) => wood[y === 100 ? 6 : 3]!)
  }
  layer.rect(4, 24, 70, 6, (x, y) => pick(wood, 0.86 - (y - 24) * 0.09 + (noise(x / 9, y, 6) - 0.5) * 0.16))
  for (const [a, b] of [[14, 26], [63, 51]] as const) layer.line([[a, 42], [b, 30]], wood[4]!, 3)
  layer.fill(0, 3, 77, 23, (x, y) => {
    const reach = 13 + (y - 3) * 1.3
    if (Math.abs(x - 38.5) > reach) return undefined
    const row = Math.floor((y - 3) / 4)
    const seam = (y - 3) % 4 === 3 || (x + row * 4) % 8 === 0
    return pick(CLOTH.blue, 0.5 - (x - 38.5) / 180 - (seam ? 0.2 : 0) + (y < 5 ? 0.3 : 0))
  })
  layer.rect(34, 28, 9, 5, hex('#b77d3a'))
}, { hook: [[0, -73]] })
