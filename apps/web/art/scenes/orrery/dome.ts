import type { RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { DOME, LEANS, MIDDLE, STANDS } from '../../../src/features/gacha/scene/orrery/space.ts'
import { fbm, noise, spot } from '../kit/chance.ts'
import { bayer, dither, mix, pick } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import { piece } from '../title/sheet.ts'
import { BRASS, INK, MOON, PLASTER, STONE } from './palette.ts'

const { hypot, atan2, asin, floor, abs, max, min, PI, exp, round, cos, sin } = Math
const { inner: RI, outer: RO, drum: H } = DOME
const DEGREE = 180 / PI

// Left and right edge of the crack at each height, a little to the left of the middle
type Gap = readonly [up: number, left: number, right: number]
const CRACK: readonly Gap[] = [
  [12, -26, -20], [20, -36, -8], [34, -52, 4], [48, -62, 22], [66, -84, 34], [86, -92, 40], [104, -84, 56], [122, -92, 52], [140, -108, 46], [156, -120, 52], [172, -130, 64], [186, -140, 80], [204, -160, 112],
]
function crackAt(up: number): Gap | null {
  const next = CRACK.findIndex(([y]) => y > up)
  if (next === 0) return null
  if (next < 0) return CRACK.at(-1)!
  const [[y0, l0, r0], [y1, l1, r1]] = [CRACK[next - 1]!, CRACK[next]!]
  const share = (up - y0) / (y1 - y0)
  return [up, l0 + (l1 - l0) * share, r0 + (r1 - r0) * share]
}

// Windows in the lower wall, in degrees from the back
interface Arch { at: number; half: number; foot: number; top: number }
const ARCHES: readonly Arch[] = [
  { at: -66, half: 8.5, foot: 9, top: 33 }, { at: -43, half: 7, foot: 9, top: 33 }, { at: 30, half: 6.2, foot: 9, top: 33 }, { at: 50, half: 7.4, foot: 9, top: 33 }, { at: 72, half: 9, foot: 0, top: 36 },
]
// How far inside an opening, in dots, below 0 outside. Null far from all of them
function openingAt(azimuth: number, up: number): number | null {
  for (const arch of ARCHES) {
    const across = (abs(azimuth - arch.at) / DEGREE) * RI
    const half = (arch.half / DEGREE) * RI
    if (across > half + 6) continue
    const spring = arch.top - half * 0.8
    const inside = up > spring ? half - hypot(across, (up - spring) * 1.25) : min(half - across, up - arch.foot)
    if (inside > -5) return inside
  }
  return null
}

interface Place { x: number; y: number; z: number; azimuth: number; rise: number; radius: number }
function placeOf(x: number, y: number, z: number): Place {
  const above = max(0, y - H)
  const radius = hypot(x, above, z)
  return { x, y, z, azimuth: atan2(x, -z) * DEGREE, rise: above > 0 ? asin(above / radius) * DEGREE : 0, radius }
}

// Broken along its courses, never in a clean line
const jagged = (y: number, salt: number, size: number) => (spot(floor(y / 7), salt, 3) - 0.5) * size + (spot(floor(y / 3.2), salt, 5) - 0.5) * size * 0.5
function stands({ x, y, z, azimuth }: Place): boolean {
  if (y < 0) return false
  if (z > 5 + (spot(floor(y / 8), x > 0 ? 1 : 2, 9) - 0.6) * 15) return false
  // The left half ends as a tusk
  if (x < 0 && y > 148 + jagged(x * 1.4, 21, 16)) return false
  const crack = crackAt(y)
  if (crack && x > crack[1] + jagged(y, 1, 15) && x < crack[2] + jagged(y, 2, 15)) return false
  return !(y < H && (openingAt(azimuth, y) ?? -1) > 0)
}

// Signs in gold leaf: stars by azimuth and height, and the lines between them
type Star = readonly [azimuth: number, rise: number, size: number]
interface Sign { stars: readonly Star[]; lines: readonly (readonly [number, number])[] }
const SIGNS: readonly Sign[] = [
  // Somebody throws, and something runs
  { stars: [[52, 58, 2], [48, 50, 1], [56, 47, 1], [40, 47, 1], [46, 38, 2], [38, 30, 1], [54, 30, 1], [33, 54, 1]], lines: [[0, 1], [0, 2], [1, 3], [3, 7], [1, 4], [4, 5], [4, 6]] },
  { stars: [[88, 20, 2], [80, 24, 1], [72, 22, 1], [66, 28, 2], [62, 22, 1], [82, 13, 1], [76, 11, 1], [68, 12, 1], [61, 10, 1], [92, 30, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [1, 6], [2, 7], [2, 8], [0, 9]] },
  { stars: [[-72, 34, 2], [-64, 40, 1], [-57, 34, 1], [-61, 25, 2], [-70, 22, 1], [-78, 26, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
  { stars: [[-84, 50, 1], [-76, 56, 2], [-66, 54, 1], [-60, 60, 1]], lines: [[0, 1], [1, 2], [2, 3]] },
]
const LOOSE = Array.from({ length: 90 }, (_, i): Star => [(spot(i, 1, 41) - 0.5) * 196, 5 + spot(i, 2, 41) * 70, spot(i, 3, 41) > 0.86 ? 2 : 1])
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const

function seen(azimuth: number, rise: number) {
  const [a, r] = [azimuth / DEGREE, rise / DEGREE]
  const [x, y, z] = [sin(a) * cos(r) * RI, H + sin(r) * RI, -cos(a) * cos(r) * RI]
  return [x, MIDDLE - y * STANDS + z * LEANS, z] as const
}

// Gold on the plaster, 0 to 1
function gilding(layer: Layer, cx: number, cy: number) {
  const gold = new Float32Array(layer.width * layer.height)
  const lay = (x: number, y: number, power: number) => {
    const [px, py] = [round(x + cx), round(y + cy)]
    if (px >= 0 && py >= 0 && px < layer.width && py < layer.height) gold[py * layer.width + px] = max(gold[py * layer.width + px]!, power)
  }
  const star = ([azimuth, rise, size]: Star, power: number) => {
    const [x, y, z] = seen(azimuth, rise)
    if (z > 0) return
    lay(x, y, power)
    if (size > 1) for (const [far, share] of [[1, 0.86], [2, 0.55], [3, 0.3]] as const) for (const [dx, dy] of AROUND) lay(x + dx * far, y + dy * far, power * share)
  }
  for (const { stars, lines } of SIGNS) {
    for (const [from, to] of lines) for (let t = 0; t <= 1; t += 0.008) {
      const [a, b] = [stars[from]!, stars[to]!]
      const [x, y, z] = seen(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
      if (z < 0) lay(x, y, 0.42)
    }
    for (const each of stars) star(each, 1)
  }
  for (const each of LOOSE) star(each, 0.6)
  return (px: number, py: number) => gold[py * layer.width + px] ?? 0
}

const RIB = 22.5
// The small sun in the middle, and what comes in from the sky
function lightOn({ x, y, z }: Place) {
  const far = hypot(x, y - 84, z)
  return { warm: exp(-(((far - 96) / 52) ** 2)) * 0.5 + 0.16, cool: clamp((y - 30) / 160) * 0.3 + clamp(-x / 170) * 0.12 }
}

function insideInk(place: Place, px: number, py: number, gold: number): RGB {
  const { y, azimuth, rise } = place
  const { warm, cool } = lightOn(place)
  if (y < H) return wallInk(place, px, py, warm, cool)
  const tone = 0.12 + warm * 0.46 + cool * 0.42 + (fbm(azimuth / 9, (rise + H) / 7, 5) - 0.5) * 0.22
  // Two brass bands, one with a scale on it
  if (rise < 5) return bandInk(azimuth, rise / 5, warm, px)
  if (abs(rise - 46) < 1.1) return pick(BRASS, 0.3 + warm * 0.7)
  const rib = (abs(((azimuth + 360) % RIB) - RIB / 2) / DEGREE) * RI * cos(rise / DEGREE)
  if (rib < 2.6 && rise < 80) return pick(BRASS, (rib < 0.9 ? 0.5 : 0.24) + warm * 0.5 + cool * 0.2)
  if (rib < 4) return pick(PLASTER, tone - 0.14)
  if (gold > 0) return mix(pick(PLASTER, tone), BRASS[7]!, gold * (0.55 + warm * 0.6))
  // Where the plaster has come off
  const bare = noise(azimuth / 13, rise / 9, 71)
  if (bare > 0.77) return pick(STONE, 0.1 + tone * 0.62 - ((rise * 2.62) % 6 < 1 ? 0.12 : 0) - ((azimuth * 2.6 + 900 + floor(rise * 0.436) * 7) % 15 < 1 ? 0.12 : 0))
  if (bare > 0.755) return pick(PLASTER, tone + 0.2)
  return dither(PLASTER, tone, px, py, 0.34)
}
function bandInk(azimuth: number, share: number, warm: number, px: number): RGB {
  if (share < 0.16 || share > 0.84) return pick(BRASS, 0.5 + warm * 0.6)
  const at = azimuth + 360
  const isTick = abs((at % 3) - 1.5) < 0.34 || abs((at % 15) - 7.5) < 0.7
  return isTick && share < 0.62 ? pick(BRASS, 0.08) : pick(BRASS, 0.24 + warm * 0.6 + (bayer(px, 1) - 0.5) * 0.08)
}

const [COURSE, BLOCK] = [7, 15]
const CURVES = { from: 12, long: 60, count: 4 }
// Curves that go up and do not come down
function isChalk(along: number, y: number, px: number, py: number) {
  const right = along - CURVES.from
  if (right <= 0 || right >= CURVES.long || y < 6 || y > 38 || noise(px / 3, py / 3, 77) < 0.34) return false
  return Array.from({ length: CURVES.count }, (_, i) => 6 + i * 3 + (right / CURVES.long) ** (0.42 + i * 0.05) * (18 + i * 1.5)).some((high) => abs(y - high) < 0.55)
}
function wallInk({ y, azimuth }: Place, px: number, py: number, warm: number, cool: number): RGB {
  const along = (azimuth / DEGREE) * RI
  const course = floor(y / COURSE)
  const shifted = along + 1000 + (course % 2) * (BLOCK / 2)
  const luck = spot(floor(shifted / BLOCK), course, 7) - 0.5
  const tone = 0.12 + warm * 0.66 + cool * 0.3 + luck * 0.1 + (fbm(px / 6, py / 4, 9) - 0.5) * 0.16 - (y < 4 ? 0.08 : 0)
  // Pale stones around every opening
  const opening = openingAt(azimuth, y)
  if (opening !== null && opening > -4.2) return pick(STONE, tone + (opening > -1.2 ? 0.34 : 0.2) - (floor((along + 1000 + y) / 4) % 3 ? 0 : 0.1))
  if (isChalk(along, y, px, py)) return mix(pick(STONE, tone), STONE[8]!, 0.62)
  return pick(STONE, tone - (y % COURSE < 1 || shifted % BLOCK < 1 ? 0.13 : 0))
}

// The broken edge shows how thick the shell is. Moonlight lies on it
function brokenInk({ x, y, z, radius, azimuth }: Place, px: number, py: number): RGB {
  const layer = (radius - RI) / (RO - RI)
  const luck = spot(floor(y / 6), floor(azimuth / 5), 13)
  if (y > H && layer < 0.2) return pick(BRASS, 0.4 + luck * 0.2)
  const lit = 0.46 + clamp((y - 20) / 170) * 0.22 + luck * 0.2 + (z > -8 ? 0.06 : 0) - (y % 6 < 1 ? 0.2 : 0) - clamp(x / 170) * 0.1
  return mix(pick(STONE, clamp(lit + (bayer(px, py) - 0.5) * 0.05)), MOON, layer > 0.82 ? 0.4 : 0.08)
}

const [REACH, STEP] = [190, 0.8]
// Follows the look into the shell until it meets something
function drawDome(layer: Layer, cx: number, cy: number) {
  const goldAt = gilding(layer, cx, cy)
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (px, py) => {
    const start = (MIDDLE - (py - cy)) / STANDS
    let wasInside = false
    for (let t = -REACH; t < REACH; t += STEP) {
      const place = placeOf(px - cx, start - t * LEANS, -t * STANDS)
      if (place.radius > RI && place.radius < RO && stands(place)) return wasInside ? insideInk(place, px, py, goldAt(px, py)) : brokenInk(place, px, py)
      wasInside = place.radius <= RI
    }
    return undefined
  })
  darkEdge(layer)
}
// Below and on the right, where no light comes
function darkEdge(layer: Layer) {
  const isOpen = (x: number, y: number) => x < layer.width && y < layer.height && !layer.has(x, y)
  const edges: (readonly [number, number])[] = []
  layer.each((_, x, y) => {
    if (isOpen(x, y + 1) || isOpen(x + 1, y)) edges.push([x, y])
    return undefined
  })
  for (const [x, y] of edges) layer.set(x, y, mix(layer.color(x, y), INK, 0.55))
}

const [WIDE, TOP, LOW] = [2 * RO + 8, 200, 80]
export const DOME_PIECE = piece('dome', WIDE, TOP + LOW, [WIDE / 2, TOP], (layer) => drawDome(layer, WIDE / 2, TOP))
