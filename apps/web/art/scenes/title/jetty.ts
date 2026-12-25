import { noise, spot } from '../kit/chance.ts'
import { mix, pick, type Ramp } from '../kit/color.ts'
import { Layer } from '../kit/layer.ts'
import type { Hour } from './palette.ts'
import { piece } from './sheet.ts'

const plank = (ramp: Ramp, tone: number, along: number, across: number, seed: number) =>
  pick(ramp, tone + (noise(along / 11, across * 2.3, seed) - 0.5) * 0.24 + (spot(Math.round(across), 3, seed) - 0.5) * 0.12)

export function pile(layer: Layer, x: number, top: number, bottom: number, wide: number, { wood, water }: Hour) {
  layer.rect(x, top, wide, bottom - top, (px, py) => {
    const u = (px - x) / (wide - 1)
    const wet = py > bottom - 14 - noise(px / 2, 3, 5) * 5
    return mix(pick(wood, 0.3 + Math.sin(u * Math.PI) * 0.42 - u * 0.1 + (noise(px / 2, py / 9, 8) - 0.5) * 0.2 - (wet ? 0.24 : 0)), water[7]!, wet ? 0.24 : 0)
  })
  layer.ellipse(x + wide / 2 - 0.5, top, wide / 2, 2, (px, py) => pick(wood, 0.86 - (px - x) * 0.03 - (Math.hypot(px - x - wide / 2, (py - top) * 2) < wide / 4 ? 0.2 : 0)))
}

const [W, H] = [350, 124]
const [FAR, NEAR, FACE] = [34, 66, 80]
// Seen from its side, reaching out from the left edge of the picture
export const jetty = (hour: Hour) => piece('jetty', W, H, [W - 46, 54], (layer) => {
  const { wood, shade, ink } = hour
  const end = (y: number) => W - 30 + ((y - FAR) / (NEAR - FAR)) * 14
  for (const x of [22, 118, 214, 296]) pile(layer, x, FAR - 3, H - 22, 8, hour)
  layer.fill(0, FAR, W - 1, NEAR, (x, y) => {
    if (x > end(y)) return undefined
    // Boards lie across, narrower far away
    const depth = (y - FAR) / (NEAR - FAR)
    const board = (x - depth * 14) / 15
    const seam = board - Math.floor(board) < 0.09
    return plank(wood, seam ? 0.1 : 0.58 + depth * 0.1 + x / 1500 + (spot(Math.floor(board), 1, 4) - 0.5) * 0.22, y * 3, board * 6, 11 + Math.floor(board))
  })
  layer.fill(0, NEAR + 1, W - 1, FACE, (x, y) => {
    if (x > end(NEAR)) return undefined
    const row = y - NEAR
    return plank(wood, row < 3 ? 0.76 : row > 12 ? 0.08 : 0.34, x, row / 4, 23)
  })
  layer.fill(0, FACE + 1, W - 1, FACE + 7, (x, y) => (x < end(NEAR) - 4 ? mix(ink, shade, (y - FACE) / 14) : undefined))
  for (const x of [54, 156, 252, 322]) pile(layer, x, NEAR - 5, H - 1, 11, hour)
  for (const x of [59, 161, 257, 327]) for (const y of [NEAR + 5, NEAR + 10]) layer.dot(x, y, wood.at(-1)!)
})

export const pole = ({ wood, lamp }: Hour) => piece('pole', 30, 96, [6, 92], (layer) => {
  layer.rect(4, 6, 4, 87, (x, y) => pick(wood, 0.72 - (x - 4) * 0.18 + (noise(x, y / 7, 3) - 0.5) * 0.24))
  layer.line([[5, 9], [14, 6], [24, 9]], lamp.iron, 2)
  layer.line([[7, 20], [15, 9]], lamp.iron)
  layer.rect(3, 5, 6, 2, wood.at(-2)!)
}, { hook: [[18, -83]] })
