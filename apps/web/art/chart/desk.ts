import { hex, type RGB } from '../kit/color.ts'
import { noise } from '../scenes/kit/chance.ts'
import { bayer, pick, spread } from '../scenes/kit/color.ts'
import { turned } from '../scenes/kit/landmarks.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'
import { DRYBELL } from '../scenes/palettes.ts'
import { boat } from '../scenes/kit/built.ts'
import { CORAL, GOLD, INK, paint, type Pieces, veil, VELLUM, WASH } from './kit.ts'

const BRASS = spread(7, '#2e1a22', '#6b4030', '#a86c33', '#dba040', '#f7cf72', '#fff3bf')
const FIRE = spread(5, '#d8481f', '#ff8f2e', '#ffd05a', '#fff6cf')
const EDGE = hex('#190d14')

const cast = (layer: Layer, x: number, y: number, rx: number, ry: number, amount = 0.42) => {
  for (let py = Math.floor(y - ry); py <= y + ry; py++) for (let px = Math.floor(x - rx); px <= x + rx; px++) {
    const reach = ((px - x) / rx) ** 2 + ((py - y) / ry) ** 2
    if (reach <= 1 && px >= 0 && py >= 0 && px < layer.width && py < layer.height && !layer.has(px, py)) layer.set(px, py, hex('#0c060c'), Math.round((reach > 0.62 ? amount * 0.5 : amount) * 255))
  }
}
const ribbed = (points: readonly (readonly [number, number])[]) => (v: number) => {
  const next = points.findIndex(([at]) => at >= v)
  if (next <= 0) return points[Math.max(0, next)]![1]
  const [[a, from], [b, to]] = [points[next - 1]!, points[next]!]
  return from + ((to - from) * (v - a)) / (b - a)
}

const LAMP = { width: 48, height: 74, frames: 4 }
const lampFrame = (frame: number) => {
  const layer = new Layer(LAMP.width, LAMP.height)
  const [x, floor] = [22, 66]
  const body = new Layer(LAMP.width, LAMP.height)
  turned(body, x, floor, 7, { ramp: BRASS, half: ribbed([[0, 15], [0.4, 14], [0.6, 9], [1, 7]]) })
  turned(body, x, floor - 6, 15, { ramp: BRASS, half: ribbed([[0, 7], [0.2, 11], [0.6, 12], [0.85, 8], [1, 6]]), mark: (_u, v, tone) => tone - (Math.abs(v - 0.55) < 0.07 ? 0.22 : 0) })
  turned(body, x, floor - 20, 5, { ramp: BRASS, half: () => 9, mark: (u, _v, tone) => tone - (Math.floor((u + 1) * 5) % 2 ? 0.2 : 0) })
  body.line([[x + 11, floor - 13], [x + 16, floor - 14]], BRASS[4]!, 2)
  body.ellipse(x + 18, floor - 14, 2.4, 2.4, BRASS[3]!)
  // Chimney of old glass, brighter where the flame is
  const [low, high] = [floor - 25, floor - 60]
  const glassHalf = (y: number) => ribbed([[0, 6], [0.3, 10], [0.55, 8], [0.8, 4.4], [1, 4]])((low - y) / (low - high))
  for (let y = high; y <= low; y++) {
    const half = glassHalf(y)
    for (let px = Math.ceil(x - half); px <= x + half; px++) {
      const u = (px - x) / half
      const warmth = 1 - Math.hypot((px - x) / 11, (y - (floor - 34)) / 17)
      body.set(px, y, u < -0.62 && u > -0.86 ? hex('#fffbe6') : warmth > 0.45 ? hex('#ffd879') : warmth > 0.1 ? hex('#eaa04c') : hex('#9c6a4a'))
    }
  }
  const sway = [0, 0.8, 0, -0.8][frame]!
  const tall = [14, 16, 13, 15][frame]!
  for (let i = 0; i <= tall; i++) {
    const v = i / tall
    const half = Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.16)) * 3.7
    for (let dx = -Math.round(half); dx <= Math.round(half); dx++) body.dot(x + dx + sway * v * 2, floor - 26 - i, pick(FIRE, 1 - v * 0.62 - Math.abs(dx) / 6))
  }
  body.rect(x - 5, high - 2, 11, 2, BRASS[4]!)
  body.outline(EDGE)
  // Handle
  body.line(curve([[x - 9, floor - 10], [x - 17, floor - 14], [x - 17, floor - 24], [x - 9, floor - 22]], 8), EDGE, 4)
  body.line(curve([[x - 9, floor - 10], [x - 17, floor - 14], [x - 17, floor - 24], [x - 9, floor - 22]], 8), BRASS[4]!, 2)
  layer.stamp(body)
  cast(layer, x + 5, floor + 1, 20, 5)
  return layer
}
const lamp = () => paint(LAMP.width * LAMP.frames, LAMP.height, (layer) => { for (let frame = 0; frame < LAMP.frames; frame++) layer.paste(lampFrame(frame), frame * LAMP.width, 0) })

// Pool of lamplight, laid over table and paper
const glow = () => paint(260, 260, (layer) => {
  for (let y = 0; y < 260; y++) for (let x = 0; x < 260; x++) {
    const reach = 1 - Math.hypot(x - 130, y - 130) / 130
    if (reach <= 0) continue
    const step = Math.floor(reach * 7 + bayer(x, y))
    if (step > 0) layer.set(x, y, hex('#ffc46a'), step * 7)
  }
})

// Two brass legs, steel points, open at the last distance measured
const divider = () => paint(74, 92, (layer) => {
  const piece = new Layer(74, 92)
  const [hx, hy] = [30, 13]
  const leg = (tip: Point, dark: number) => {
    const at = (t: number, off = 0): Point => {
      const [dx, dy] = [tip[0] - hx, tip[1] - hy]
      const size = Math.hypot(dx, dy)
      const bow = Math.sin(t * Math.PI) * 3 * (dark ? 1 : -1)
      return [hx + dx * t - (dy / size) * (off + bow), hy + dy * t + (dx / size) * (off + bow)]
    }
    const path = Array.from({ length: 41 }, (_, i) => i / 40)
    piece.line(path.filter((t) => t < 0.72).map((t) => at(t)), BRASS[2 - dark]!, (t) => 6.4 - t * 2.4)
    piece.line(path.filter((t) => t < 0.72).map((t) => at(t, 1)), BRASS[5 - dark * 2]!, 1.6)
    piece.line(path.filter((t) => t >= 0.7).map((t) => at(t)), hex('#5b6478'), (t) => 3.4 - t * 2.6)
    piece.line(path.filter((t) => t >= 0.7 && t < 0.92).map((t) => at(t, 0.6)), hex('#dfe6e6'), 1)
    for (const t of [0.3, 0.7]) piece.line([at(t, -3), at(t, 3)], BRASS[1]!, 2)
  }
  leg([62, 80], 1)
  leg([10, 86], 0)
  piece.ellipse(hx, hy, 7, 7, (x, y) => pick(BRASS, 0.86 - (x - hx + y - hy) * 0.045))
  piece.ellipse(hx, hy, 3, 3, BRASS[1]!)
  piece.ellipse(hx, hy, 2, 2, BRASS[6]!)
  piece.line([[hx, hy - 8], [hx, hy - 11]], BRASS[3]!, 4)
  piece.outline(EDGE)
  for (let y = 0; y < 90; y++) for (let x = 0; x < 72; x++) if (piece.has(x, y)) layer.set(x + 2, y + 2, hex('#0c060c'), 95)
  layer.stamp(piece)
})

const ink = () => paint(56, 62, (layer) => {
  const [x, floor] = [18, 55]
  const pot = new Layer(56, 62)
  turned(pot, x, floor, 17, { ramp: spread(6, '#0d1a2e', '#1f4a68', '#5fa3ac', '#d6f0dc'), half: ribbed([[0, 12], [0.55, 13], [0.72, 7], [0.8, 6], [0.82, 8], [1, 8]]) })
  pot.ellipse(x, floor - 17, 7, 2.4, hex('#0a1020'))
  // A gull feather, cut for writing
  const rib = curve([[x + 1, floor - 17], [x + 10, floor - 34], [x + 25, floor - 51], [x + 33, floor - 53]], 14)
  rib.forEach(([px, py], i) => {
    const t = i / rib.length
    if (t < 0.34) return
    const wide = Math.sin(((t - 0.34) / 0.66) * Math.PI) ** 0.7 * 7
    for (let d = -wide; d <= wide * 0.7; d += 0.5) if (!((i + Math.abs(d) * 2) % 9 < 1.4 && Math.abs(d) > 2)) pot.dot(px + d * 0.75, py + d * 0.62, d < 0 ? VELLUM[5]! : d > wide * 0.3 ? hex('#b7a9a4') : hex('#ddcfb8'))
  })
  pot.line(rib, hex('#8a6a58'))
  pot.outline(EDGE)
  layer.stamp(pot)
  cast(layer, x + 4, floor, 17, 4)
})

const roll = (layer: Layer, from: Point, to: Point, fat: number, ribbon: RGB) => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const size = Math.hypot(dx, dy)
  const [ux, uy] = [dx / size, dy / size]
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (x, y) => {
    const [along, off] = [(x - from[0]) * ux + (y - from[1]) * uy, -(x - from[0]) * uy + (y - from[1]) * ux]
    if (along < 0 || along > size || Math.abs(off) > fat) return undefined
    if (Math.abs(along - size * 0.55) < 2.6) return off < -fat * 0.2 ? ribbon : CORAL[0]!
    if (along > size - 1.6) return VELLUM[5]!
    return pick(VELLUM, 0.86 - ((off + fat) / (fat * 2)) * 0.9 - (noise(along / 9, off / 2, 5) > 0.7 ? 0.14 : 0))
  })
  layer.ellipse(from[0], from[1], fat * 0.52, fat, VELLUM[1]!)
  layer.ellipse(from[0], from[1], fat * 0.24, fat * 0.5, hex('#5e3d35'))
}
const scrolls = () => paint(104, 58, (layer) => {
  const pile = new Layer(104, 58)
  roll(pile, [12, 20], [92, 9], 7, CORAL[2]!)
  roll(pile, [8, 40], [96, 31], 8, WASH[2]!)
  pile.outline(EDGE)
  for (let y = 0; y < 54; y++) for (let x = 0; x < 101; x++) if (pile.has(x, y)) layer.set(x + 2, y + 3, hex('#0c060c'), 105)
  layer.stamp(pile)
})

// Perrin's ferry seen from the next island
const FERRY = { width: 34, height: 34 }
const ferry = () => paint(FERRY.width, FERRY.height, (layer) => {
  const hull = new Layer(FERRY.width, FERRY.height)
  boat(hull, {
    x: 16, y: 29, length: 27, hull: spread(6, '#6d2436', '#c2473c', '#ee7f5e', '#f9b48c'), trim: VELLUM[5]!, inside: DRYBELL.wood[0]!, stripe: VELLUM[5]!, mast: 26,
    sail: spread(5, '#b98f76', '#f0dcb4', '#fffaf0'), cabin: spread(5, '#17555a', '#2f8f88', '#7cc4ac'), window: GOLD[3]!,
  })
  hull.rect(10, 12, 3, 3, CORAL[2]!)
  hull.rect(17, 2, 5, 2, WASH[1]!)
  hull.outline(INK)
  layer.stamp(hull)
  for (const [from, to, row, share] of [[1, 31, 30, 0.8], [5, 33, 32, 0.45]] as const) for (let x = from; x < to; x++) if ((x * 3 + row) % 11 < 7) veil(layer, x, row, WASH[1]!, share)
})
const wake = () => paint(16, 6, (layer) => {
  for (let x = 0; x < 16; x++) for (const [row, gap, share] of [[1, 5, 0.8], [4, 4, 0.55]] as const) if ((x + row) % gap < gap - 2) veil(layer, x, row, WASH[1]!, share * (1 - x / 20))
})

export const DESK: Pieces = { lamp, glow, divider, ink, scrolls, ferry, wake }
