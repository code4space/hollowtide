import { hex, type RGB } from '../kit/color.ts'
import { fbm, noise, spot } from '../scenes/kit/chance.ts'
import { bayer, mix, pick, spread } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { CORAL, INK, paint, type Pieces, VELLUM } from './kit.ts'

const TABLE = spread(7, '#1c1018', '#291720', '#372024', '#472b2a', '#593830')
const [PLANK, BOARD] = [32, 192]

// Four planks, each with a butt joint somewhere else
const table = () => paint(BOARD, PLANK * 4, (layer) => layer.fill(0, 0, BOARD - 1, PLANK * 4 - 1, (x, y) => {
  const row = Math.floor(y / PLANK)
  const down = y % PLANK
  const joint = (x + 60 + row * 83) % BOARD
  const grain = noise(joint / 26, down / 1.7 + row * 40, 5, 0) * 0.55 + noise(joint / 7, down * 1.3 + row * 17, 8) * 0.2
  const knot = Math.hypot((joint - 120) / 2.6, down - 9 - row * 4)
  if (down === 0) return TABLE[5]!
  if (down === PLANK - 1) return hex('#120a12')
  if (down === PLANK - 2) return TABLE[1]!
  if (joint === 0) return hex('#120a12')
  if (joint === 1) return TABLE[5]!
  if ((joint === 5 || joint === BOARD - 6) && (down === 7 || down === PLANK - 9)) return hex('#0d080f')
  if (knot < 4.5) return pick(TABLE, knot < 1.6 ? 0.05 : Math.floor(knot) % 2 ? 0.3 : 0.52)
  return pick(TABLE, 0.36 + (grain - 0.4) * 0.72 + (spot(row, 3, 2) - 0.5) * 0.14)
}))

const TILE = 128
const vellumAt = (x: number, y: number): RGB => {
  const cloud = fbm(x / 32, y / 32, 21, TILE / 32)
  const fibre = noise(x / 5, y * 1.1, 4, 0) > 0.93
  return mix(pick(VELLUM.slice(2), 0.62 + (cloud - 0.5) * 0.85 + (bayer(x, y) - 0.5) * 0.05), VELLUM[1]!, fibre && x > 6 && x < TILE - 6 && y > 2 ? 0.35 : 0)
}
const vellum = () => paint(TILE, TILE, (layer) => layer.fill(0, 0, TILE - 1, TILE - 1, vellumAt))

export const SHEET = { corner: 24, period: 32 }
const BIT = 8
const BAR = mix(INK, VELLUM[2]!, 0.28)
// Nine pieces: worn rim, ruled border with a scale, small knots in the corners
const sheet = () => {
  const { corner, period } = SHEET
  const size = corner * 2 + period * 2
  return paint(size, size, (layer) => {
    const last = size - 1
    layer.fill(0, 0, last, last, (x, y) => {
      const [dx, dy] = [Math.min(x, last - x), Math.min(y, last - y)]
      const near = Math.min(dx, dy)
      const along = dx < dy ? y : x
      const inCorner = dx < corner && dy < corner
      const worn = 0.6 + noise(((along - corner + period) % period) / 4, dx < dy ? 1 : 2, x < size / 2 === y < size / 2 ? 9 : 11, period / 4) * 1.7 + (inCorner && dx + dy < 5 ? 3 : 0)
      if (near < worn) return undefined
      if (near < worn + 1) return hex('#7b5836')
      if (near < worn + 2) return VELLUM[0]!
      if (near < 6) return mix(VELLUM[1]!, VELLUM[3]!, (near - 2) / 5)
      if (near === 6 || near === 12) return INK
      if (near > 6 && near < 12) {
        if (inCorner) return near === 9 && dx > 9 && dy > 9 ? VELLUM[4]! : VELLUM[3]!
        const bar = Math.floor((along - corner) / BIT) % 2 === 0
        if (near === 9) return mix(INK, VELLUM[3]!, 0.35)
        return bar === near > 9 ? BAR : VELLUM[5]!
      }
      if (near === 14) return mix(INK, VELLUM[3]!, 0.45)
      return undefined
    })
    for (const [cx, cy] of [[9, 9], [last - 9, 9], [9, last - 9], [last - 9, last - 9]] as const) {
      layer.ellipse(cx, cy, 5.4, 5.4, INK)
      layer.ellipse(cx, cy, 4.4, 4.4, VELLUM[5]!)
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.abs(i) + Math.abs(j) < 4 && (Math.abs(i) < 2 || Math.abs(j) < 1) && Math.abs(i * j) < 2) layer.dot(cx + i, cy + j, i + j < 0 ? CORAL[2]! : CORAL[1]!)
    }
  })
}

// Where the chart was folded, light on one side and dark on the other
const crease = (upright: boolean) => () => {
  const [long, wide] = [128, 7]
  const layer = upright ? new Layer(wide, long) : new Layer(long, wide)
  for (let i = 0; i < long; i++) for (let j = 0; j < wide; j++) {
    const drift = Math.round((noise(i / 32, 3, 40, 4) - 0.5) * 2)
    const at = j - 3 - drift
    if (Math.abs(at) > 2) continue
    const share = [0.16, 0.34, 0.5, 0.34, 0.16][at + 2]! * (noise(i / 6, 5, 41) > 0.28 ? 1 : 0.4)
    const ink = at < 0 ? VELLUM[5]! : at === 0 ? hex('#8a6440') : VELLUM[0]!
    layer.set(upright ? j : i, upright ? i : j, ink, Math.round(share * 255))
  }
  return layer
}

// Tea, coffee, sea: somebody works at this table
const stain = () => paint(58, 54, (layer) => layer.fill(0, 0, 57, 53, (x, y) => {
  const angle = Math.atan2(y - 27, x - 29)
  const reach = Math.hypot(x - 29, (y - 27) * 1.06)
  const thick = 1.1 + noise(angle * 3 + 9, 1, 3) * 2.4
  const gap = noise(angle * 2 + 20, 4, 6)
  if (Math.abs(reach - 23) < thick && gap > 0.26) layer.set(x, y, hex('#9a6b3c'), Math.round((0.24 + gap * 0.22) * 255))
  return undefined
}))

export const PAPER: Pieces = { table, vellum, sheet, 'crease-down': crease(true), 'crease-across': crease(false), stain }
