import type { RGB } from '../../kit/color.ts'
import { clamp, type V3 } from '../../kit/math.ts'
import { facets, noise, random, spot } from './chance.ts'
import { bayer, dither, mix, pick, type Ramp } from './color.ts'
import { curve, Layer, type Point } from './layer.ts'

// Upper left, a little towards the viewer. Screen y points down.
const LIGHT: V3 = [-0.52, -0.68, 0.52]
export const lit = (nx: number, ny: number, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))) =>
  clamp(0.42 + 0.58 * (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]))

export function sky(layer: Layer, bottom: number, ramp: Ramp, glow?: { x: number; width: number; pull: number }) {
  layer.fill(0, 0, layer.width - 1, bottom, (x, y) => {
    const t = y / bottom
    const lift = glow ? glow.pull * Math.exp(-(((x - glow.x) / glow.width) ** 2)) * t : 0
    return dither(ramp, t + lift, x, y)
  })
}

export function stars(layer: Layer, bottom: number, count: number, inks: Ramp, seed: string) {
  const next = random(seed)
  for (let i = 0; i < count; i++) {
    const [x, y] = [Math.floor(next() * layer.width), Math.floor(next() ** 1.5 * bottom)]
    const rank = next()
    layer.dot(x, y, inks[rank > 0.8 ? 2 : rank > 0.45 ? 1 : 0]!)
    if (rank > 0.965) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) layer.dot(x + dx, y + dy, inks[0]!)
  }
}

export interface Ball { x: number; y: number; r: number; flat?: number }

// Round masses sharing one light
export function lumps(layer: Layer, balls: readonly Ball[], ramp: Ramp, { seed = 1, grain = 4, floor = Infinity, lean = 0, rough = 0.12 } = {}) {
  const [left, right] = [Math.min(...balls.map((b) => b.x - b.r)), Math.max(...balls.map((b) => b.x + b.r))]
  const [top, bottom] = [Math.min(...balls.map((b) => b.y - b.r)), Math.max(...balls.map((b) => b.y + b.r))]
  const cells = facets(grain, grain, seed)
  layer.fill(left, top, right, Math.min(bottom, floor), (x, y) => {
    let best: Ball | undefined
    let height = 0
    for (const ball of balls) {
      const inside = 1 - ((x - ball.x) / ball.r) ** 2 - ((y - ball.y) / (ball.r * (ball.flat ?? 1))) ** 2
      if (inside <= 0) continue
      const rise = Math.sqrt(inside) * ball.r + ball.y * 0.35
      if (!best || rise > height) [best, height] = [ball, rise]
    }
    if (!best) return undefined
    const cell = cells(x, y)
    const [nx, ny] = [clamp((cell.x - best.x) / best.r, -0.95, 0.95), clamp((cell.y - best.y) / (best.r * (best.flat ?? 1)), -0.95, 0.95)]
    const drop = lean * ((y - top) / (bottom - top) - 0.4)
    return pick(ramp, lit(nx * 0.8, ny * 0.8) + (cell.luck - 0.5) * rough - drop)
  })
}

// Flat-bottomed fair weather cloud
export function cloud(layer: Layer, x: number, y: number, width: number, height: number, ramp: Ramp, seed: string) {
  const next = random(seed)
  const balls: Ball[] = []
  const count = Math.max(4, Math.round(width / (height * 0.34)))
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count
    const swell = Math.sin(Math.PI * u ** 0.85) ** 0.8 * (0.65 + 0.35 * next())
    const r = Math.max(2, height * (0.2 + 0.26 * swell))
    balls.push({ x: x + width * (u - 0.5), y: y - height * swell * 0.62 + r * 0.3, r })
    if (swell > 0.55) balls.push({ x: x + width * (u - 0.5) + (next() - 0.5) * height * 0.3, y: y - height * swell * 0.25, r: r * 0.95 })
  }
  lumps(layer, balls, ramp, { seed: Math.floor(next() * 1e6), grain: Math.max(2.5, height / 9), floor: y, lean: 0.35 })
  // Thin wisps under the base
  for (let i = 0; i < 3; i++) {
    const w = width * (0.25 + next() * 0.4)
    layer.rect(x + (next() - 0.5) * width * 0.6 - w / 2, y + 1 + i, w, 1, ramp[Math.min(1, ramp.length - 1)]!)
  }
}

// Long thin evening cloud
export function streak(layer: Layer, x: number, y: number, width: number, ramp: Ramp, seed: string, thick = 3) {
  const next = random(seed)
  const phase = next() * 9
  const number = Math.floor(next() * 1e6)
  layer.fill(x - width / 2, y - thick, x + width / 2, y + thick, (px, py) => {
    const u = (px - x) / (width / 2)
    const body = (1 - u * u) * (0.45 + 0.75 * noise(px / 11 + phase, py / 3, number)) * thick
    const v = py - y + Math.sin(u * 3 + phase) * 1.2
    if (v < -body || v > body * 0.45) return undefined
    return pick(ramp, 1 - (v + body) / (body * 1.45 + 0.01))
  })
}

// Low mist in long torn sheets
export function fog(layer: Layer, y: number, thick: number, color: RGB, seed: number, amount = 0.4) {
  layer.fill(0, y - thick, layer.width - 1, y + thick, (px, py) => {
    const body = 1 - Math.abs(py - y) / thick
    const veil = noise(px / 46 + 9, py / 7, seed) * 0.75 + noise(px / 15 + 9, py / 3, seed + 5) * 0.25 + body * 0.62 - 0.7
    if (veil < 0 || !layer.has(px, py)) return undefined
    return mix(layer.color(px, py), color, amount * (veil + (bayer(px, py) - 0.5) * 0.12 > 0.16 ? 1 : 0.55))
  })
}

// Far land: one outline, lit slopes facing left
export function ridge(layer: Layer, outline: readonly Point[], base: number, ramp: Ramp, { seed = 3, grain = 6, tall = 1.6, rough = 0.3 } = {}) {
  const top = curve(outline, 10)
  const cells = facets(grain, grain * tall, seed)
  const heights = new Map<number, number>()
  top.forEach(([ax, ay], i) => {
    const next = top[i + 1]
    if (!next) return
    for (let x = Math.ceil(ax); x <= next[0]; x++) heights.set(x, ay + ((x - ax) / (next[0] - ax || 1)) * (next[1] - ay))
  })
  const at = (x: number) => heights.get(Math.round(x))
  layer.fill(top[0]![0], Math.min(...top.map(([, y]) => y)), top.at(-1)![0], base, (x, y) => {
    const crest = at(x)
    if (crest === undefined || y < crest) return undefined
    const cell = cells(x, y)
    const slope = ((at(cell.x + 5) ?? crest) - (at(cell.x - 5) ?? crest)) / 10
    const deep = (cell.y - crest) / (base - crest + 1)
    return pick(ramp, 0.62 - slope * 0.45 - deep * 0.28 + (cell.luck - 0.5) * rough)
  })
}

// A solid of stone: bright cap, left face, dark right face
export function rock(layer: Layer, outline: readonly Point[], ramp: Ramp, { seed = 5, grain = 6, tall = 1, cap = 0.22, rough = 0.34, crack = 0.05 } = {}) {
  const [xs, ys] = [outline.map(([x]) => x), outline.map(([, y]) => y)]
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const cells = facets(grain, grain * tall, seed)
  const mask = new Layer(layer.width, layer.height)
  mask.poly(outline, [0, 0, 0])
  const crest = new Map<number, number>()
  for (let x = Math.max(0, Math.floor(left)); x <= right; x++) for (let y = Math.max(0, Math.floor(top)); y <= bottom; y++) if (mask.has(x, y)) {
    crest.set(x, y)
    break
  }
  layer.fill(left, top, right, bottom, (x, y) => {
    if (!mask.has(x, y)) return undefined
    const cell = cells(x, y)
    const nx = ((cell.x - left) / (right - left) - 0.5) * 2
    const deep = (cell.y - (crest.get(Math.round(cell.x)) ?? crest.get(x)!)) / (bottom - top + 1)
    const face = deep < cap ? 0.86 - nx * 0.12 : 0.58 - nx * 0.34 - deep * 0.18
    const seam = cell.edge < crack ? 0.16 : 0
    return pick(ramp, face + (cell.luck - 0.5) * rough - seam)
  })
}

const LEAVES = [
  [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 1], [0, 1], [2, 1], [1, 0]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
] as const

// Crown of leaf clusters, dark ones first
export function leaves(layer: Layer, balls: readonly Ball[], ramp: Ramp, seed: string, { density = 0.22, big = 3 } = {}) {
  const next = random(seed)
  const marks = balls.flatMap((ball) => Array.from({ length: Math.ceil(ball.r * ball.r * 3.1 * density) }, () => {
    const [angle, reach] = [next() * Math.PI * 2, Math.sqrt(next()) * 1.04]
    const [nx, ny] = [Math.cos(angle) * reach, Math.sin(angle) * reach]
    const tone = lit(nx * 0.85, ny * 0.85) + (next() - 0.5) * 0.22
    return { x: ball.x + nx * ball.r, y: ball.y + ny * ball.r * (ball.flat ?? 1), tone, shape: LEAVES[Math.floor(next() * (3 + big))]! }
  }))
  for (const ball of balls) layer.ellipse(ball.x, ball.y, ball.r * 0.94, ball.r * 0.94 * (ball.flat ?? 1), ramp[0]!)
  marks.sort((a, b) => a.tone - b.tone)
  for (const { x, y, tone, shape } of marks) {
    const ink = pick(ramp, tone)
    for (const [dx, dy] of shape) layer.dot(Math.round(x) + dx, Math.round(y) + dy, ink)
  }
}

// One feathered leaf. The rib needs dense points.
function frond(layer: Layer, rib: readonly Point[], hang: number, way: number, ramp: Ramp, tone: number, ribTone: number, lift = 0) {
  const tooth = Math.max(2, Math.round(hang * 0.34))
  rib.forEach(([px, py], i) => {
    const t = i / rib.length
    const long = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) * hang
    for (let d = -long * lift; d <= long; d += 0.5) {
      const along = i / 1.6 + Math.abs(d) * 0.3
      if (Math.abs(d) > long * 0.35 && along % tooth < Math.abs(d) / long) continue
      layer.dot(px + way * Math.abs(d) * 0.45, py + d, pick(ramp, tone - way * 0.16 - (d / long) * (d > 0 ? 0.3 : 0.1) + (Math.floor(along / tooth) % 2) * 0.07))
    }
  })
  layer.line(rib, pick(ramp, ribTone - way * 0.1))
}

interface PalmInks { trunk: Ramp; leaf: Ramp }
export function palm(layer: Layer, x: number, y: number, height: number, lean: number, { trunk, leaf }: PalmInks, seed: string) {
  const next = random(seed)
  const spine = curve([[x, y], [x + lean * 0.12, y - height * 0.35], [x + lean * 0.5, y - height * 0.72], [x + lean, y - height]], Math.ceil(height / 2))
  const thick = Math.max(1.8, height / 17)
  const band = Math.max(2, Math.round(thick * 0.6))
  spine.forEach(([px, py], i) => {
    const w = thick * (1.35 - (i / spine.length) * 0.65 + (i < spine.length * 0.06 ? 0.4 : 0))
    const ring = Math.floor(py) % band === 0 ? 0.24 : 0
    for (let dx = Math.round(-w / 2); dx <= Math.round(w / 2); dx++) layer.dot(px + dx, Math.floor(py), pick(trunk, 0.84 - ((dx + w / 2) / (w + 1)) * 0.6 - ring))
  })
  const [cx, cy] = [x + lean, y - height]
  const reach = height * 0.36 + 8
  const fans = [-58, -124, -92, -38, -146, -14, -168, 16, 166].map((angle, i) => ({ angle: angle + (next() - 0.5) * 14, back: i < 4, size: reach * (i === 2 ? 0.7 : 0.86 + next() * 0.28) }))
  for (const { angle, back, size } of fans) {
    const [way, up] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)]
    const steps = Math.ceil(size * 1.6)
    const rib = Array.from({ length: steps + 1 }, (_, i): Point => {
      const t = i / steps
      return [cx + way * size * t, cy + up * size * t + size * 0.62 * t * t]
    })
    frond(layer, rib, size * 0.27, way, leaf, back ? 0.3 : 0.56, back ? 0.5 : 0.94)
  }
  const nut = Math.max(1.2, height / 34)
  for (const [dx, dy] of [[-1, 1.2], [1.1, 1.3], [0, 2]] as const) {
    layer.ellipse(cx + dx * nut, cy + dy * nut, nut, nut, trunk[0]!)
    if (nut > 2) layer.ellipse(cx + dx * nut - 1, cy + dy * nut - 1, nut * 0.4, nut * 0.4, trunk[2]!)
  }
}

// Blades fanning from one root
export function tuft(layer: Layer, x: number, y: number, size: number, ramp: Ramp, seed: string, lean = 0) {
  const next = random(seed)
  const count = Math.max(3, Math.round(size * 0.9))
  for (let i = 0; i < count; i++) {
    const side = (i / (count - 1)) * 2 - 1
    const tall = size * (1 - Math.abs(side) * 0.45) * (0.75 + next() * 0.4)
    const root = x + side * size * 0.28
    layer.line(curve([[root, y], [root + side * size * 0.15 + lean * 0.3, y - tall * 0.6], [root + side * size * 0.5 + lean, y - tall]], 5), pick(ramp, 0.62 - side * 0.3 + (next() - 0.5) * 0.35))
  }
}

// Arched fronds with paired leaflets
export function fern(layer: Layer, x: number, y: number, size: number, ramp: Ramp, seed: string) {
  const next = random(seed)
  const fronds = [0.05, -0.4, 0.44, -0.72, 0.76, -1, 1.04].map((way) => ({ way: way + (next() - 0.5) * 0.2, long: size * (0.82 + next() * 0.3) }))
  for (const [i, { way, long }] of fronds.entries()) {
    const rib = curve([[x, y], [x + way * long * 0.42, y - long * (0.78 - Math.abs(way) * 0.24)], [x + way * long * 0.96, y - long * (0.72 - Math.abs(way) * 0.52)]], Math.ceil(long))
    frond(layer, rib, long * 0.17, Math.sign(way), ramp, 0.36 + (i / fronds.length) * 0.26, 0.9, 0.8)
  }
}

interface GroundLook { top: number; horizon: number; seed: number; scale?: number; stretch?: number; bias?: number; edge?: number; flat?: number }

// Ground plane: quiet patches that grow towards the viewer
export function ground(layer: Layer, ramp: Ramp, { top, horizon, seed, scale = 1, stretch = 1, bias = 0.5, edge = 0.18, flat = 1 }: GroundLook, inside?: (x: number, y: number) => boolean) {
  const middle = layer.width / 2
  layer.fill(0, top, layer.width - 1, layer.height - 1, (x, y) => {
    if (inside && !inside(x, y)) return undefined
    const depth = 90 / (y - horizon)
    const [wx, wz] = [((x - middle) * depth) / (30 * scale * stretch) + 40, (depth * 11) / scale + 40]
    // Far patches thinner than a row fade out
    const clear = clamp((0.42 * scale * (y - horizon)) / (depth * 11))
    const patch = noise(wx, wz, seed) * 0.68 + noise(wx * 2.1, wz * 2.1, seed + 7) * 0.32 - 0.5
    const far = clamp((y - top) / (layer.height - top))
    const side = Math.max(0, Math.abs(x - middle) / middle - 0.45) ** 2
    return pick(ramp, bias + patch * 1.1 * flat * clear + (0.16 - far * 0.2) - side * edge * 3)
  })
}

// Paved floor, tiles shrinking with distance
export function flagstones(layer: Layer, ramp: Ramp, { top, horizon, seed, scale = 1, bias = 0.5, edge = 0.18, flat = 1 }: GroundLook, inside?: (x: number, y: number) => boolean) {
  const middle = layer.width / 2
  layer.fill(0, top, layer.width - 1, layer.height - 1, (x, y) => {
    if (inside && !inside(x, y)) return undefined
    const depth = 90 / (y - horizon)
    const [row, rowPart] = [Math.floor((depth * 5.2) / scale), ((depth * 5.2) / scale) % 1]
    const across = ((x - middle) * depth) / (30 * scale) + 40 + (row % 2) * 0.5 + spot(row, 3, seed) * 0.3
    const [column, part] = [Math.floor(across), across % 1]
    const [thinRow, thinColumn] = [(depth * 5.2) / scale / (y - horizon), depth / (30 * scale)]
    const seam = rowPart < thinRow * 1.05 || part < thinColumn * 1.05
    const lip = !seam && (rowPart > 1 - thinRow * 1.6 || part < thinColumn * 2.1)
    const clear = clamp((y - top) / 24, 0.35)
    const side = Math.max(0, Math.abs(x - middle) / middle - 0.45) ** 2
    const worn = noise(across * 1.7, (depth * 9) / scale, seed + 4) - 0.5
    return pick(ramp, bias + ((spot(column, row, seed) - 0.5) * 0.42 * flat + worn * 0.3 * flat + (seam ? -0.24 : lip ? 0.1 : 0)) * clear + 0.1 - ((y - top) / (layer.height - top)) * 0.14 - side * edge * 3)
  })
}

export function pebbles(layer: Layer, count: number, top: number, ramp: Ramp, seed: string, inside: (x: number, y: number) => boolean, size = 1) {
  const next = random(seed)
  const spots = Array.from({ length: count }, () => [next() * layer.width, top + (layer.height - top) * next() ** 0.8, next()] as const).sort((a, b) => a[1] - b[1])
  for (const [x, y, luck] of spots) {
    if (!inside(x, y)) continue
    const r = (0.8 + ((y - top) / (layer.height - top)) * 3.2) * (0.55 + luck * 0.7) * size
    layer.ellipse(x + r * 0.4, y + r * 0.45, r * 1.15, r * 0.5, ramp[0]!)
    layer.ellipse(x, y, r, r * 0.66, ramp[2] ?? ramp.at(-1)!)
    layer.ellipse(x - r * 0.25, y - r * 0.22, r * 0.55, r * 0.3, ramp.at(-1)!)
  }
}

export const shadow = (layer: Layer, x: number, y: number, rx: number, ry: number, color: RGB, amount = 0.45) =>
  layer.ellipse(x, y, rx, ry, (px, py) => (layer.has(px, py) ? mix(layer.color(px, py), color, amount) : undefined))
