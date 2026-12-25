import { noise, spot } from '../kit/chance.ts'
import { mix, pick } from '../kit/color.ts'
import { crate } from '../kit/built.ts'
import type { Layer } from '../kit/layer.ts'
import { pile } from './jetty.ts'
import type { Hour } from './palette.ts'
import { piece } from './sheet.ts'

const [W, H] = [760, 170]
const [BACK, FRONT, BEAM] = [10, 82, 98]
const VANISH = -190
const BOARD = 17

// The landing stage seen from the shore, boards run out to sea
export const pier = (hour: Hour) => piece('pier', W, H, [W / 2, 50], (layer: Layer) => {
  const { wood, ink, shade, light } = hour
  for (let x = 34; x < W; x += 98) pile(layer, x, BACK - 8, BACK + 8, 7, hour)
  layer.fill(0, BACK, W - 1, FRONT, (x, y) => {
    const depth = (y - VANISH) / (FRONT - VANISH)
    const across = (x - W / 2) / depth / BOARD
    const board = Math.floor(across)
    const seam = across - board < 0.09
    const nail = (Math.abs(y - BACK - 6) < 1 || Math.abs(y - FRONT + 7) < 1) && Math.abs(across - board - 0.5) < 0.05
    const near = (y - BACK) / (FRONT - BACK)
    const tone = 0.6 + near * 0.06 + (spot(board, 2, 9) - 0.5) * 0.2 + (noise((x - W / 2) / depth / 2.2, y / 12, 11) - 0.5) * 0.15
    if (nail) return wood[2]!
    return mix(pick(wood, seam ? 0.24 : tone), light, near < 0.5 && !seam ? 0.1 : 0)
  })
  layer.fill(0, FRONT + 1, W - 1, BEAM, (x, y) => {
    const row = y - FRONT
    return pick(wood, (row < 3 ? 0.84 : row > 13 ? 0.16 : 0.42) + (noise(x / 13, row / 2, 7) - 0.5) * 0.2 + (x % 121 === 60 ? -0.26 : 0))
  })
  layer.fill(0, BEAM + 1, W - 1, BEAM + 8, (_x, y) => mix(ink, shade, (y - BEAM) / 10))
  for (let x = 22; x < W; x += 102) pile(layer, x, FRONT - 6, H - 1, 13, hour)
})

export const boxes = ({ wood }: Hour) => piece('boxes', 60, 50, [30, 46], (layer) => {
  crate(layer, 2, 46, 26, wood)
  crate(layer, 30, 46, 22, wood)
  crate(layer, 12, 22, 19, wood)
})
