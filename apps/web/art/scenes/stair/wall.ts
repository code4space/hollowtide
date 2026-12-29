import type { RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { MIDDLE, SHAPES, type Build } from '../../../src/features/gacha/scene/stair/well.ts'
import { fbm, noise, spot } from '../kit/chance.ts'
import { bayer, mix, pick } from '../kit/color.ts'
import { Layer } from '../kit/layer.ts'
import { piece, type Piece } from '../title/sheet.ts'
import { LIP, MOSS, STONE, WATER } from './palette.ts'

const COURSE = 13
const BLOCK = 27
const HIGH = 314
const { PI, sin, cos, hypot, floor, round, abs, exp } = Math

interface Build3 { width: number; niches: readonly number[]; flight: number }
const BUILDS: Record<Build, Build3> = {
  wide: { width: 740, niches: [-318, -236, -154], flight: 92 },
  tall: { width: 300, niches: [-84], flight: 46 },
}
// The dry steps on the right come down to the water
const STEP = { long: 17, high: 9 }

// A round wall, unrolled: along it from the far middle, and up from the water
function unrolled(build: Build) {
  const { rx, ry, near } = SHAPES[build]
  const back = 1 / (1 + near)
  const columns = new Map<number, { along: number; edge: number; scale: number }>()
  for (let turn = -PI * 0.62; turn <= PI * 0.62; turn += 0.0006) {
    const v = -cos(turn)
    const size = 1 / (1 - near * v)
    const x = round(rx * sin(turn) * size)
    if (!columns.has(x) || abs(turn) < abs(columns.get(x)!.along) / rx) columns.set(x, { along: turn * rx, edge: MIDDLE + ry * v * size, scale: size / back })
  }
  const last = Math.max(...columns.keys())
  return {
    at: (x: number, y: number) => {
      const { along, edge, scale } = columns.get(clamp(x, -last, last))!
      return { along, up: (edge - y) / scale }
    },
    seen: (along: number, up: number) => {
      const turn = along / rx
      const v = -cos(turn)
      const size = 1 / (1 - near * v)
      return [rx * sin(turn) * size, MIDDLE + ry * v * size - (up * size) / back] as const
    },
  }
}
type Wall = ReturnType<typeof unrolled>

// The great spiral, along the wall and up
const GREAT = { up: 52, reach: 27, rounds: 3.2, turn: 1.2 }
const onGreat = (t: number) => {
  const angle = GREAT.turn + t * GREAT.rounds * PI * 2
  const r = GREAT.reach * t ** 0.86
  return [cos(angle) * r, GREAT.up + sin(angle) * r] as const
}

// Everything that was once cut into the wall, 0 to 1 deep
function carved(build: Build, layer: Layer, cx: number, cy: number, wall: Wall) {
  const depth = new Float32Array(layer.width * layer.height)
  const cut = (along: number, up: number, deep: number, wide = 1) => {
    const [x, y] = wall.seen(along, up)
    for (let dy = 0; dy < wide; dy++) for (let dx = 0; dx < wide; dx++) {
      const [px, py] = [round(x + cx) + dx, round(y + cy) + dy]
      if (px >= 0 && py >= 0 && px < layer.width && py < layer.height) depth[py * layer.width + px] = Math.max(depth[py * layer.width + px]!, deep)
    }
  }
  const spiral = (along: number, up: number, reach: number, rounds: number, turn: number, deep: number, wide = 1, flat = 1) => {
    for (let t = 0; t < 1; t += 0.0016) {
      const angle = turn + t * rounds * PI * 2
      const r = reach * t ** 0.86
      cut(along + cos(angle) * r, up + sin(angle) * r * flat, deep, wide)
    }
  }
  // A band of running waves, each one a small spiral
  const reach = BUILDS[build].width / 2 + 40
  for (let along = -reach - (reach % 26); along < reach; along += 26) {
    if (abs(along) < 52) continue
    spiral(along, 13, 6.4, 1.6, 0.4, 0.8)
    for (let t = 0; t <= 1; t += 0.02) cut(along + 6 + t * 20, 11.5 + sin(t * PI) * 7.4 * (1 - t * 0.4), 0.8)
  }
  for (const up of [4, 23]) for (let along = -reach; along < reach; along += 0.6) if (abs(along) > 50) cut(along, up, 0.9)
  // The great spiral, and the rings around it
  spiral(0, GREAT.up, GREAT.reach, GREAT.rounds, GREAT.turn, 1, 2)
  for (const r of [32, 35]) for (let a = 0; a < PI * 2; a += 0.012) cut(cos(a) * r, 52 + sin(a) * r, r === 32 ? 0.9 : 0.5)
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; for (let k = 0; k < 4; k++) cut(cos(a) * (38 + k), 52 + sin(a) * (38 + k), 0.7, i % 4 ? 1 : 2) }
  return (x: number, y: number) => depth[y * layer.width + x] ?? 0
}

const NICHE = { half: 25, spring: 62, foot: 30 }
// Inside a blind arch: how far from its edge, below 0 outside
function nicheAt(along: number, up: number, middles: readonly number[]) {
  let best = -99
  for (const middle of middles) {
    const across = abs(along - middle)
    const inside = up > NICHE.spring ? NICHE.half - hypot(across, (up - NICHE.spring) * 0.92) : Math.min(NICHE.half - across, up - NICHE.foot)
    best = Math.max(best, inside)
  }
  return best
}

function drawWall(layer: Layer, build: Build, cx: number, cy: number) {
  const { niches, flight } = BUILDS[build]
  const wall = unrolled(build)
  const cutAt = carved(build, layer, cx, cy, wall)
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (px, py) => {
    const { along, up } = wall.at(px - cx, py - cy)
    if (up < 0) return undefined
    const course = floor(up / COURSE)
    const shifted = along + (course % 2) * (BLOCK / 2) + spot(course, 2, 4) * 9 + 4000
    const block = floor(shifted / BLOCK)
    const [inX, inY] = [shifted - block * BLOCK, up - course * COURSE]
    // Lit from the water, black where the roots are
    const light = 0.52 * exp(-up / 50) + 0.2 * exp(-up / 170)
    const luck = spot(block, course, 7) - 0.5
    const rough = (fbm(px / 7, py / 5, 3) - 0.5) * 0.34
    let tone = 0.1 + light * (0.98 + luck * 0.42 + rough)
    const steps = floor((along - flight) / STEP.long)
    const top = (steps + 1) * STEP.high
    const isFlight = along >= flight && up < top + 1.4
    if (isFlight) return flightInk(px, py, along - flight - steps * STEP.long, top - up, light, along)
    if (inY < 1 || inX < 1) tone -= 0.13 * (0.4 + light)
    else if (inY < 2.2) tone += 0.13 * light
    const niche = nicheAt(along, up, niches)
    if (niche > 0) tone = tone * 0.52 + (up < NICHE.foot + 2.5 ? 0.22 * light : 0) - (niche < 2.4 && up > NICHE.foot + 3 ? 0.05 : 0)
    else if (niche > -4.5) tone += niche > -1.2 ? 0.2 * light + 0.05 : 0.1 * light
    const cut = cutAt(px, py)
    const lower = cutAt(px, Math.min(layer.height - 1, py + 1))
    if (cut) tone -= cut * (0.1 + light * 0.44)
    else if (lower) tone += lower * light * 0.4
    // Water runs down here and there
    const runs = noise(along / 5 + 90, up / 90, 31)
    if (runs > 0.74 && up < 150) tone += 0.09 * light * (bayer(px, py) > 0.5 ? 1 : 0)
    const color = pick(STONE, clamp(tone + (bayer(px, py) - 0.5) * 0.02))
    if (!cut && up < 60 && noise(px / 6, py / 4, 17) > 0.86 - 0.12 * exp(-up / 12)) return mix(color, pick(MOSS, tone * 1.4), 0.5)
    // The line the water has left
    if (up < 1.2) return mix(color, LIP, 0.55)
    if (up < 4) return mix(color, WATER[7]!, 0.5)
    // Cold light climbs it from below
    return up < 90 ? mix(color, WATER[6]!, 0.42 * (1 - up / 90)) : color
  })
}

function flightInk(px: number, py: number, inStep: number, below: number, light: number, along: number): RGB {
  const seam = floor((below - 4) / 12)
  const shift = (along + (seam % 2) * 15 + spot(seam, 1, 9) * 7) % 30
  const wet = mix(STONE[3]!, WATER[6]!, 0.4)
  // Tread, its edge, and the shadow it throws
  if (below < 1.6) return mix(pick(STONE, 0.5 + light * 0.7), LIP, 0.16 + light * 0.4)
  if (below < 3) return mix(pick(STONE, 0.3 + light * 0.6), LIP, 0.06)
  if (below < 5 || (inStep < 1.6 && below < STEP.high + 3)) return pick(STONE, 0.06 + light * 0.3)
  const joint = (below - 4) % 12 < 1 || shift < 1
  const luck = spot(floor((along + (seam % 2) * 15 + spot(seam, 1, 9) * 7) / 30), seam, 12) - 0.5
  const tone = 0.07 + light * (0.82 + luck * 0.4 + (fbm(px / 7, py / 5, 8) - 0.5) * 0.3) - (joint ? 0.1 : 0)
  return mix(pick(STONE, clamp(tone)), wet, 0.26 * light)
}

type Spot = readonly [number, number]
const rounded = ([x, y]: Spot): Spot => [round(x), round(y)]

// Where the scene puts its lamps, and the line that lights up
function marksOf(build: Build) {
  const wall = unrolled(build)
  const { niches, flight } = BUILDS[build]
  const great: Spot[] = []
  for (let t = 0; t <= 1; t += 0.002) {
    const at = rounded(wall.seen(...onGreat(t)))
    const last = great.at(-1)
    if (!last || last[0] !== at[0] || last[1] !== at[1]) great.push(at)
  }
  return {
    great,
    niches: niches.map((along) => rounded(wall.seen(along, NICHE.foot))),
    steps: Array.from({ length: 9 }, (_, i) => rounded(wall.seen(flight + (i + 0.5) * STEP.long, (i + 1) * STEP.high))),
  }
}

// Light that the water throws up, in dots that are added. Three nets, one fades into the next
const SHINES = 3
const NETS: readonly RGB[] = [[4, 20, 30], [8, 34, 46], [16, 56, 66]]
function drawShine(layer: Layer, build: Build, cx: number, cy: number, net: number) {
  const wall = unrolled(build)
  layer.fill(0, cy - 110, layer.width - 1, layer.height - 1, (px, py) => {
    const { along, up } = wall.at(px - cx, py - cy)
    if (up < 1 || up > 96) return undefined
    const bent = along + (noise(along / 14, up / 11, 51 + net) - 0.5) * 22
    const ridge = 1 - abs(noise(bent / 17 + net * 40, up / 8 + net * 9, 61 + net) - 0.5) * 2
    const power = (ridge - 0.86) * 9 * exp(-up / 34) + (bayer(px, py) - 0.5) * 0.25
    return power > 0.28 ? NETS[Math.min(2, floor(power * 2.6))] : undefined
  })
}

const pieceOf = (name: string, build: Build, draw: (layer: Layer, cx: number, cy: number) => void, marks?: ReturnType<typeof marksOf>): Piece => {
  const { width } = BUILDS[build]
  const foot = [width / 2, HIGH] as const
  return piece(`${name}-${build}`, width, HIGH + MIDDLE + 40, foot, (layer) => draw(layer, ...foot), marks)
}
const wallsOf = (build: Build) => pieceOf('wall', build, (layer, cx, cy) => drawWall(layer, build, cx, cy), marksOf(build))
const shinesOf = (build: Build) => Array.from({ length: SHINES }, (_, net) => pieceOf(`shine${net}`, build, (layer, cx, cy) => drawShine(layer, build, cx, cy, net)))
export const WALLS = { wide: wallsOf('wide'), tall: wallsOf('tall') }
export const SHINE = { wide: shinesOf('wide'), tall: shinesOf('tall') }
