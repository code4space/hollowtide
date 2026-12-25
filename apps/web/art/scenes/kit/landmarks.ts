import type { RGB } from '../../kit/color.ts'
import { clamp, mix as lerp } from '../../kit/math.ts'
import { chimney, lantern, rope, type LampInks } from './built.ts'
import { noise, random } from './chance.ts'
import { mix, pick, type Ramp } from './color.ts'
import { curve, type Layer, type Point } from './layer.ts'
import { leaves, lit, rock, type Ball } from './nature.ts'

interface Turned { half: (v: number) => number; ramp: Ramp; mark?: (u: number, v: number, tone: number) => number; lean?: number }
// Round tower, bell or jar. `half` gives the half width from foot to top.
export function turned(layer: Layer, x: number, base: number, height: number, { half, ramp, mark = (_u, _v, tone) => tone, lean = 0 }: Turned) {
  const widest = Math.max(...Array.from({ length: 24 }, (_, i) => half(i / 23)))
  layer.fill(x - widest - Math.abs(lean), base - height, x + widest + Math.abs(lean), base - 1, (px, py) => {
    const v = (base - py - 0.5) / height
    const w = half(v)
    const u = (px - x - lean * v) / w
    if (Math.abs(u) > 1) return undefined
    return pick(ramp, mark(u, v, lit(clamp(u * 0.92, -0.95, 0.95), -0.12)))
  })
}
const profile = (...stops: readonly (readonly [number, number])[]) => (v: number) => {
  const next = stops.findIndex(([at]) => at >= v)
  if (next <= 0) return stops[next < 0 ? stops.length - 1 : 0]![1]
  const [[a, from], [b, to]] = [stops[next - 1]!, stops[next]!]
  const t = (v - a) / (b - a)
  return lerp(from, to, t * t * (3 - 2 * t))
}
// Courses of stone or brick around a round wall
const courses = (rows: number, columns: number, depth = 0.16) => (u: number, v: number, tone: number) => {
  const row = Math.floor(v * rows)
  const around = (Math.asin(clamp(u, -1, 1)) / Math.PI + 0.5) * columns + (row % 2) * 0.5
  const seam = v * rows - row < 0.24 || around % 1 < 0.14
  return tone - (seam ? depth : 0) + (noise(Math.floor(around) + 9, row, 7) - 0.5) * 0.14
}

export function bell(layer: Layer, x: number, top: number, height: number, bronze: Ramp) {
  layer.ellipse(x, top + height, height * 0.1, height * 0.13, bronze[1]!)
  turned(layer, x, top + height, height, {
    ramp: bronze, half: profile([0, height * 0.56], [0.08, height * 0.53], [0.35, height * 0.36], [0.8, height * 0.28], [1, height * 0.12]),
    mark: (_u, v, tone) => tone - ((v > 0.1 && v < 0.16) || (v > 0.72 && v < 0.77) ? 0.24 : 0) + (v < 0.07 ? 0.12 : 0),
  })
  layer.rect(x - 1, top - 2, 3, 3, bronze[2]!)
}

export interface BellTowerInks { stone: Ramp; roof: Ramp; bronze: Ramp; wood: Ramp; hole: RGB }
export function bellTower(layer: Layer, x: number, base: number, height: number, { stone, roof, bronze, wood, hole }: BellTowerInks) {
  const w = height * 0.15
  const loft = base - height * 0.62
  turned(layer, x, base, height * 0.62, { ramp: stone, half: profile([0, w * 1.4], [0.12, w * 1.12], [1, w * 0.9]), mark: courses(height / 5, 9, 0.12) })
  // Open belfry on four posts
  const high = height * 0.22
  layer.rect(x - w * 0.95, loft - high, w * 1.9, high, hole)
  bell(layer, x, loft - high + 3, high * 0.66, bronze)
  for (const u of [-1, 0.82]) layer.rect(x + u * w, loft - high, Math.max(2, w * 0.22), high, u < 0 ? stone.at(-2)! : stone[1]!)
  layer.rect(x - w * 1.25, loft - 2, w * 2.5, 3, (_x, y) => stone[y === Math.round(loft - 2) ? stone.length - 1 : 2]!)
  layer.rect(x - w * 1.15, loft - high - 2, w * 2.3, 3, wood[2]!)
  const peak = loft - high - height * 0.18
  layer.poly([[x - w * 1.5, loft - high - 1], [x + 1, peak], [x + w * 1.5, loft - high - 1]], (px, py) => pick(roof, 0.8 - ((px - x) / w) * 0.28 - (Math.floor(py - peak) % 3 === 0 ? 0.18 : 0)))
  layer.rect(x, peak - height * 0.06, 1, height * 0.06, wood[0]!)
  layer.rect(x + 1, peak - height * 0.06, Math.max(2, height * 0.05), 2, roof.at(-1)!)
  // Door, slit windows, the rope Isolde pulls
  layer.rect(x - w * 0.45, base - height * 0.13, w * 0.7, height * 0.13, hole)
  layer.ellipse(x - w * 0.12, base - height * 0.13, w * 0.36, w * 0.36, hole)
  for (const v of [0.26, 0.4, 0.53]) layer.rect(x + (v === 0.4 ? w * 0.3 : -w * 0.4), base - height * v, Math.max(1, w * 0.18), Math.max(2, height * 0.045), hole)
  if (height > 60) layer.line(curve([[x + w * 0.2, loft], [x + w * 1.25, loft + 3], [x + w * 1.4, base - height * 0.3], [x + w * 1.7, base - 3]], 8), wood.at(-1)!)
}

export function bottleKiln(layer: Layer, x: number, base: number, height: number, bricks: Ramp, fire: Ramp, iron: RGB) {
  const w = height * 0.34
  turned(layer, x, base, height, {
    ramp: bricks, half: profile([0, w], [0.3, w * 1.04], [0.72, w * 0.42], [0.92, w * 0.34], [0.93, w * 0.42], [1, w * 0.42]), mark: courses(height / 3, 12, 0.13),
  })
  for (const v of [0.16, 0.44]) turned(layer, x, base - height * v, Math.max(1, height * 0.025), { ramp: [iron, mix(iron, bricks.at(-1)!, 0.4)], half: () => w * (v < 0.3 ? 1.06 : 0.86) })
  const [mw, mh] = [w * 0.4, height * 0.2]
  layer.ellipse(x, base - mh * 0.72, mw * 1.25, mh * 0.62, bricks[1]!)
  layer.rect(x - mw * 1.25, base - mh * 0.72, mw * 2.5, mh * 0.72, bricks[1]!)
  layer.fill(x - mw, base - mh * 1.2, x + mw, base - 1, (px, py) => {
    const v = (base - py) / mh
    const arch = v < 0.72 ? Math.abs(px - x) <= mw : ((px - x) / mw) ** 2 + ((v - 0.72) / 0.45) ** 2 <= 1
    return arch ? pick(fire, 1.05 - v * 0.55 - Math.abs(px - x) / mw * 0.3) : undefined
  })
}

interface MillInks { wall: Ramp; cap: Ramp; wood: Ramp; cloth: Ramp; window: RGB }
export function windmill(layer: Layer, x: number, base: number, height: number, { wall, cap, wood, cloth, window }: MillInks, turn = 20) {
  const tall = height * 0.66
  turned(layer, x, base, tall, { ramp: wall, half: profile([0, height * 0.17], [1, height * 0.1]), mark: courses(height / 5, 7, 0.09) })
  layer.rect(x - height * 0.03, base - height * 0.12, height * 0.07, height * 0.12, wood[0]!)
  for (const v of [0.26, 0.45]) layer.rect(x - height * 0.02, base - height * v, Math.max(2, height * 0.04), Math.max(2, height * 0.05), window)
  turned(layer, x, base - tall + 1, height * 0.15, { ramp: cap, half: profile([0, height * 0.125], [0.5, height * 0.1], [1, height * 0.01]) })
  const [hx, hy] = [x - height * 0.03, base - tall - height * 0.03]
  for (let i = 0; i < 4; i++) {
    const angle = ((turn + i * 90) * Math.PI) / 180
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const at = (along: number, side: number): Point => [hx + (cos * along - sin * side) * height, hy + (sin * along + cos * side) * height]
    layer.poly([at(0.09, 0.012), at(0.43, 0.012), at(0.43, 0.105), at(0.09, 0.085)], (px, py) => pick(cloth, 0.8 - (i === 0 || i === 1 ? 0.3 : 0) - ((px + py) % 4 === 0 ? 0.22 : 0)))
    layer.line([at(0, 0), at(0.45, 0)], wood[1]!, height > 60 ? 2 : 1)
  }
  layer.ellipse(hx, hy, Math.max(1, height * 0.028), Math.max(1, height * 0.028), wood.at(-1)!)
}

interface MangroveInks { bark: Ramp; leaf: Ramp; moss?: RGB }
export function mangrove(layer: Layer, x: number, base: number, height: number, { bark, leaf, moss }: MangroveInks, seed: string, { reach = 1, lean = 0, crown = true } = {}) {
  const next = random(seed)
  const thick = height * 0.085
  const knee = base - height * 0.3
  type Girth = (t: number) => number
  const limb = (points: readonly Point[], girth: Girth, tone: number) => {
    const path = curve(points, 10)
    const shifted = (dx: number, dy: number) => path.map(([px, py], i): Point => [px + girth(i / (path.length - 1)) * dx, py + dy])
    layer.line(path, bark[0]!, (t) => girth(t) + 1)
    layer.line(shifted(-0.12, -0.3), pick(bark, tone), (t) => Math.max(1, girth(t) * 0.66))
    layer.line(shifted(-0.28, -0.6), pick(bark, tone + 0.28), (t) => Math.max(0.6, girth(t) * 0.26))
  }
  const taper = (from: number, to: number): Girth => (t) => lerp(from, to, t) * thick
  const top: Point = [x + lean * height, base - height * 0.74]
  limb([[x - thick * 0.4, base + 2], [x + thick * 0.1, knee + height * 0.12], [x, knee - height * 0.04], [x + lean * height * 0.2, base - height * 0.5], top], (t) => thick * (t < 0.5 ? 0.3 + 1.05 * Math.min(1, t / 0.42) ** 1.5 : 1.35 - (t - 0.5) * 1.1), 0.5)
  const roots = [-1, 0.95, -0.62, 0.58, -0.3, 0.26].map((side, i) => side * (0.88 + next() * 0.24) * (i < 4 ? 1 : 0.9))
  for (const side of roots) {
    const foot = x + side * height * 0.34 * reach
    const out = side * height * reach
    limb([[x + side * thick * 0.35, knee - height * (0.06 + 0.08 * next())], [x + out * 0.15, knee - height * 0.01], [x + out * 0.27, base - height * 0.14], [foot, base + Math.abs(side) * 2]], taper(0.62, 0.24), side < 0 ? 0.55 : 0.32)
  }
  const tips = [[-0.36, 0.86], [-0.2, 0.98], [0.06, 1], [0.24, 0.96], [0.38, 0.84]].map(([u, v]) => [top[0] + u! * height * (0.9 + next() * 0.2), base - v! * height * 0.95] as const)
  for (const [tx, ty] of tips) limb([[top[0], top[1] + height * 0.08], [(top[0] + tx) / 2, (top[1] + ty) / 2 + height * 0.03], [tx, ty]], taper(0.6, 0.2), tx < x ? 0.55 : 0.35)
  if (!crown) return tips
  const balls: Ball[] = tips.map(([tx, ty], i) => ({ x: tx, y: ty - height * 0.02, r: height * (0.13 + (i % 2) * 0.035), flat: 0.72 }))
  leaves(layer, balls, leaf, `${seed}leaf`)
  if (moss) for (let i = 0; i < 9; i++) {
    const [mx, my] = [x + (next() - 0.5) * height * 0.95 + lean * height, base - height * (0.76 + next() * 0.06)]
    const drop = height * (0.06 + next() * 0.12)
    for (let d = 0; d < drop; d++) if (d % 5 !== 4) layer.dot(mx + (d % 4 === 3 ? 1 : 0), my + d, moss)
  }
  return tips
}

export function hangLamps(layer: Layer, spots: readonly Point[], drop: number, inks: LampInks) {
  return spots.map(([x, y], i): Point => {
    const long = drop * (0.7 + ((i * 7) % 5) * 0.18)
    layer.line([[x, y], [x, y + long]], inks.iron)
    lantern(layer, x, y + long, inks)
    return [Math.round(x), Math.round(y + long) + 3]
  })
}

export function shards(layer: Layer, x: number, base: number, size: number, glass: Ramp, seed: string, count = 7) {
  const next = random(seed)
  const pieces = Array.from({ length: count }, (_, i) => ({ side: (i / (count - 1)) * 2 - 1, luck: next() })).sort((a, b) => Math.abs(b.side) - Math.abs(a.side))
  for (const { side, luck } of pieces) {
    const tall = size * (1.05 - Math.abs(side) * 0.6) * (0.75 + luck * 0.4)
    const [foot, wide] = [x + side * size * 0.5, size * (0.12 + luck * 0.08)]
    const floor = base + (1 - Math.abs(side)) * size * 0.1
    const tip: Point = [foot + side * size * 0.28, base - tall]
    layer.poly([[foot - wide, floor - 1], [tip[0] - wide * 0.4, tip[1] + tall * 0.16], tip, [foot, floor]], pick(glass, 0.72 + luck * 0.2))
    layer.poly([tip, [tip[0] + wide * 0.6, tip[1] + tall * 0.24], [foot + wide, floor - 1], [foot, floor]], pick(glass, 0.3 + luck * 0.2))
    layer.line([[foot, base - 1], tip], glass.at(-1)!)
  }
}

// Sea stack with turf on top
export function stack(layer: Layer, x: number, top: number, width: number, bottom: number, stone: Ramp, turf: Ramp, seed: number) {
  const w = width / 2
  const wander = (y: number, side: number) => (noise(y / 13, side, seed) - 0.5) * width * 0.24
  const levels = Array.from({ length: 9 }, (_, i) => top + 2 + ((bottom - top) * i) / 8)
  const narrow = (i: number) => 1 - Math.sin((i / 8) * Math.PI) * 0.2
  rock(layer, [...levels.map((y, i): Point => [x - w * narrow(i) + (i ? wander(y, 1) : 0), y]), ...levels.map((y, i): Point => [x + w * narrow(i) + (i ? wander(y, 2) : 0), y]).reverse()], stone, { seed, grain: Math.max(3, width / 9), tall: 2.4, cap: 0.06, crack: 0.04, rough: 0.4 })
  const clumps = Math.max(4, Math.round(width / 5))
  const sod: Ball[] = Array.from({ length: clumps }, (_, i) => ({ x: x - w + (i / (clumps - 1)) * width, y: top + 1 + noise(i, 4, seed) * 2, r: Math.max(2, width * 0.085), flat: 0.62 }))
  leaves(layer, sod, turf, `turf${seed}`, { density: 0.3, big: 1 })
  for (let i = 0; i < width / 4; i++) {
    const hang = noise(i * 1.7, 9, seed) * width * 0.14
    layer.line([[x - w + i * 4, top + 3], [x - w + i * 4, top + 3 + hang]], turf[1]!)
  }
}

export function ropeBridge(layer: Layer, from: Point, to: Point, sag: number, plank: Ramp, line: RGB, rail = 6) {
  const path = rope(layer, from, to, sag, plank[0]!)
  const rails = rope(layer, [from[0], from[1] - rail], [to[0], to[1] - rail], sag * 0.86, line)
  path.forEach(([x, y], i) => {
    if (i % 2 === 0) layer.rect(x, y - 1, 2, 1, plank.at(-1)!)
    if (i % 4 === 0) layer.line([[x, y], [rails[i]![0], rails[i]![1]]], line)
  })
}

export function observatory(layer: Layer, x: number, base: number, size: number, stone: Ramp, brass: Ramp, light: RGB, hole: RGB) {
  const w = size * 0.42
  turned(layer, x, base, size * 0.42, { ramp: stone, half: profile([0, w * 1.1], [0.1, w], [1, w * 0.94]), mark: courses(size / 7, 12, 0.1) })
  for (const u of [-0.58, 0, 0.55]) {
    layer.rect(x + u * w - size * 0.035, base - size * 0.3, size * 0.07, size * 0.17, hole)
    layer.rect(x + u * w - size * 0.02, base - size * 0.28, size * 0.045, size * 0.13, light)
  }
  layer.rect(x - w * 1.06, base - size * 0.45, w * 2.12, size * 0.05, (px) => pick(stone, 0.9 - ((px - x) / w) * 0.3))
  const crown = base - size * 0.44
  layer.fill(x - w, crown - w * 0.95, x + w, crown, (px, py) => {
    const [u, v] = [(px - x) / w, (py - crown) / (w * 0.95)]
    if (u * u + v * v > 1) return undefined
    const rib = Math.abs(((Math.asin(clamp(u / Math.sqrt(1 - v * v + 1e-6), -1, 1)) / Math.PI) * 7 + 50.5) % 1 - 0.5) < 0.09
    return pick(brass, lit(u * 0.92, v * 0.92) - (rib ? 0.2 : 0))
  })
  // Open slit and the long glass
  layer.poly([[x - w * 0.42, crown - w * 0.86], [x - w * 0.12, crown - w * 0.96], [x + w * 0.02, crown - 1], [x - w * 0.36, crown - 1]], hole)
  layer.line([[x - w * 0.12, crown - w * 0.28], [x - w * 0.82, crown - w * 1.18]], brass[1]!, size * 0.1)
  layer.line([[x - w * 0.16, crown - w * 0.33], [x - w * 0.84, crown - w * 1.21]], brass.at(-2)!, size * 0.045)
  layer.line([[x - w * 0.76, crown - w * 1.26], [x - w * 0.94, crown - w * 1.14]], brass.at(-1)!, 2)
}

// The brass machine that counts tides
export function moonDial(layer: Layer, x: number, y: number, radius: number, brass: Ramp, face: RGB, moon: RGB) {
  layer.ellipse(x, y, radius, radius, (px, py) => pick(brass, lit((px - x) / radius * 0.7, (py - y) / radius * 0.7)))
  layer.ellipse(x, y, radius * 0.84, radius * 0.84, brass[0]!)
  layer.ellipse(x, y, radius * 0.8, radius * 0.8, face)
  for (let i = 0; i < 12; i++) {
    const [cos, sin] = [Math.cos((i / 6) * Math.PI), Math.sin((i / 6) * Math.PI)]
    const bead = Math.max(0.6, radius * (i % 3 === 0 ? 0.075 : 0.045))
    layer.ellipse(x + cos * radius * 0.66, y + sin * radius * 0.66, bead, bead, brass.at(i % 3 === 0 ? -1 : -2)!)
    layer.line([[x + cos * radius, y + sin * radius], [x + cos * radius * 1.12, y + sin * radius * 1.12]], brass[2]!, Math.max(1, radius / 9))
  }
  layer.ellipse(x, y, radius * 0.46, radius * 0.46, moon)
  layer.ellipse(x + radius * 0.2, y - radius * 0.1, radius * 0.4, radius * 0.4, face)
}

export function smokestack(layer: Layer, x: number, base: number, width: number, height: number, bricks: Ramp, band: RGB) {
  chimney(layer, x, base, width, height, bricks)
  layer.rect(x, base - height * 0.84, width, Math.max(1, height * 0.05), band)
  layer.rect(x, base - height * 0.74, width, Math.max(1, height * 0.05), band)
}
