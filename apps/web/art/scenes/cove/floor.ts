import type { RGB } from '../../kit/color.ts'
import { CAVE_FLOOR, COVE, grassShare, LAND_ENDS, MUD, onPath, tideAt } from '../../../src/features/cove/land.ts'
import { facets, noise, random, spot } from '../kit/chance.ts'
import { bayer, mix, pick, type Ramp } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import { pebbles, tuft } from '../kit/nature.ts'
import { sprite } from '../home/kit.ts'
import type { Mood } from '../home/moods.ts'

export const FLOOR_TOP = 232
const SIZE = { width: LAND_ENDS + 34, height: COVE.bottom - FLOOR_TOP }

// Patches lie flat, larger towards us
const patch = (x: number, y: number, seed: number) => {
  const away = 60 * Math.log(1 + (y - 226) / 60)
  return noise(x / 52, away / 7, seed) * 0.62 + noise(x / 19, away / 3.2, seed + 5) * 0.38 - 0.5
}
const mudOf = ({ sand, plum }: Mood): Ramp => sand.map((color, i) => mix(color, plum[Math.min(4, i)]!, 0.58))
const slab = facets(58, 15, 61)
const grit = facets(5, 2.4, 62)

function sandAt(mood: Mood, x: number, y: number): RGB {
  const deep = y - tideAt(x)
  const tone = 0.62 + patch(x, y, 21) * 0.62 - Math.max(0, y - 420) / 260
  const ripple = deep > 14 && deep < 70 && Math.sin(y * 0.9 + noise(x / 26, y / 12, 4) * 9) > 0.86 && noise(x / 44, y / 16, 9) > 0.55
  const dry = pick(mood.sand, tone - (ripple ? 0.14 : 0))
  if (x > 1716) return dry
  const wet = 13 + noise(x / 20, 2, 11) * 6
  if (deep < wet) return mix(dry, mood.shade, deep < 4 ? 0.4 : 0.3)
  if (deep < wet + 7) return mix(dry, mood.shade, bayer(x, y) > (deep - wet) / 7 ? 0.24 : 0.1)
  return dry
}

function mudAt(mood: Mood, x: number, y: number): RGB | undefined {
  const reach = Math.hypot((x - MUD.x) / MUD.rx, (y - MUD.y) / MUD.ry) + (noise(x / 22, y / 7, 31) - 0.5) * 0.5
  if (reach > 1.05) return undefined
  const ramp = mudOf(mood)
  const shine = noise(x / 30, y / 2.6, 33) > 0.7 && reach < 0.86
  const tone = 0.44 + patch(x, y, 35) * 0.5 + (reach > 0.96 ? 0.16 : 0)
  return shine ? mix(pick(ramp, tone), mood.sea[1]!, 0.42) : pick(ramp, tone)
}

function grassAt(mood: Mood, x: number, y: number): RGB {
  const blade = grit(x, y)
  const tone = 0.56 + patch(x, y, 41) * 0.7 + (blade.luck > 0.86 ? 0.16 : blade.luck < 0.1 ? -0.16 : 0)
  return pick(mood.hill, tone - Math.max(0, y - 424) / 200)
}

function stoneAt(mood: Mood, x: number, y: number): RGB {
  const cell = slab(x, y)
  const crack = cell.edge < 0.05 && noise(x / 17, y / 6, 57) > 0.4
  const tone = 0.54 + (cell.luck - 0.5) * 0.22 + patch(x, y, 51) * 0.5 - (crack ? 0.2 : 0)
  // Sand wandered in with the tides
  const drift = noise(x / 70, y / 13, 58) * 0.6 + noise(x / 17, y / 5, 59) * 0.4 + Math.max(0, 1 - Math.abs(x - 1770) / 120) * 0.22
  // Daylight ends a few steps in
  const dark = Math.min(1, Math.max(0, (x - 1752) / 130)) * Math.min(1, Math.max(0, (2330 - x) / 90))
  const step = Math.floor(dark * 4 + bayer(x, y) * 0.9) / 4
  const damp = noise(x / 21, y / 4, 53) > 0.72 && dark > 0.6
  const color = mix(drift > 0.66 ? pick(mood.sand, 0.3 + patch(x, y, 21) * 0.5) : pick(mood.stone, tone), mood.ink, 0.42 * step)
  return damp ? mix(color, mood.wave[5]!, 0.2) : color
}

export const cliffFoot = (x: number) => 299 + noise(x / 13, 4, 91) * 5 - Math.max(0, 1684 - x) * 0.9
const underCliff = (x: number, y: number) => (x > 1668 ? Math.max(0, 1 - (y - cliffFoot(x)) / 13) : 0)

function groundAt(mood: Mood, x: number, y: number): RGB | undefined {
  if (x < 1716 && y < tideAt(x)) return undefined
  if (x > LAND_ENDS + 6 + noise(y / 9, 1, 71) * 22) return undefined
  if (x > 1664 && y < cliffFoot(x)) return undefined
  if (x > CAVE_FLOOR - 60 + (noise(3, y / 34, 55) - 0.5) * 90 + noise(x / 9, y / 4, 56) * 16) return stoneAt(mood, x, y)
  const lawn = grassShare(x, y)
  if (lawn > bayer(x, y) * 0.5 + noise(x / 9, y / 4, 43) * 0.5) {
    if (onPath(x, y, 13 + noise(x / 8, y / 3, 44) * 5)) return pick(mood.sand, 0.42 + patch(x, y, 45) * 0.6)
    return grassAt(mood, x, y)
  }
  return mudAt(mood, x, y) ?? sandAt(mood, x, y)
}

// What the last tide left, in a crooked line
function wrack(layer: Layer, mood: Mood) {
  for (let x = 812; x < 1700; x++) {
    const y = tideAt(x) + 21 + noise(x / 31, 5, 13) * 17 + spot(x, 4, 13) * 2
    if (noise(x / 8, 3, 14) * 0.7 + spot(x, 5, 14) * 0.3 < 0.56) continue
    const ink = noise(x / 5, 8, 15) > 0.5 ? mood.weed[1]! : mood.weed[2]!
    layer.dot(x, y - FLOOR_TOP, ink)
    if (spot(x, 1, 16) > 0.6) layer.dot(x, y - FLOOR_TOP - 1, mood.weed[3]!)
    if (spot(x, 2, 16) > 0.96) layer.rect(x, y - FLOOR_TOP - 1, 2, 2, mood.cream[4]!)
  }
}

function growth(layer: Layer, mood: Mood) {
  const next = random('grove floor')
  for (let i = 0; i < 74; i++) {
    const [x, y] = [30 + next() * 740, 286 + next() * 172]
    if (grassShare(x, y) < 0.7 || onPath(x, y, 20)) continue
    tuft(layer, x, y - FLOOR_TOP, 5 + next() * 6, next() > 0.5 ? mood.weed : mood.bush, `tuft${i}`)
    if (next() > 0.55) for (let f = 0; f < 3; f++) layer.rect(x - 5 + next() * 12, y - FLOOR_TOP - 4 - next() * 4, 2, 2, mood[i % 3 ? 'cream' : 'gold'].at(-1)!)
  }
}

const floor = sprite('floor', SIZE.width, SIZE.height, [0, 0], (layer, mood) => {
  layer.fill(0, 0, SIZE.width - 1, SIZE.height - 1, (x, y) => groundAt(mood, x, y + FLOOR_TOP))
  layer.each((color, x, y) => (underCliff(x, y + FLOOR_TOP) > bayer(x, y) ? mix(color, mood.ink, 0.3) : undefined))
  // Broken rim where the rock drops into the sea
  layer.each((color, x, y) => (x > LAND_ENDS - 30 && (!layer.has(x + 1, y) || !layer.has(x + 2, y)) ? mix(color, mood.rim, 0.35) : undefined))
  wrack(layer, mood)
  growth(layer, mood)
  pebbles(layer, 150, 40, mood.pebble, 'cove', (x, y) => x > 830 && x < 1720 && y + FLOOR_TOP > tideAt(x) + 12, 0.62)
})

export const FLOOR = [floor]
