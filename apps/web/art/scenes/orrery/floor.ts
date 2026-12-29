import type { RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { CORE, FLOOR, laidAt, LEANS, MIDDLE } from '../../../src/features/gacha/scene/orrery/space.ts'
import { facets, fbm, noise, spot } from '../kit/chance.ts'
import { bayer, mix, pick } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import { piece } from '../title/sheet.ts'
import { BRASS, INK, PALE, ROCK, SLATE, STONE } from './palette.ts'

const { hypot, floor, abs, sqrt, atan2, PI, exp, sin, max } = Math
const [THICK, DEEP] = [9, 190]

// A piece of the edge has gone down into the clouds, on the left
const BITE = { from: 118, to: 206, deep: 0.17 }
function edgeAt(angle: number) {
  const at = ((angle / PI) * 180 + 360) % 360
  if (at < BITE.from || at > BITE.to) return 1
  return 1 - sin(((at - BITE.from) / (BITE.to - BITE.from)) * PI) * BITE.deep - (spot(floor(at / 5), 3, 7) - 0.4) * 0.07
}

// Cool light from the crack in the middle, warm light from the lamp on the right
function lightAt(x: number, y: number) {
  return { middle: exp(-((x / 92) ** 2 + ((y - MIDDLE) / 34) ** 2)) * 0.34, lamp: exp(-(((x - 104) / 46) ** 2 + ((y - 14) / 18) ** 2)) * 0.36 }
}

function scaleInk(reach: number, angle: number, light: number, glow: number): RGB {
  if (reach > 0.985) return pick(BRASS, 0.36 + glow)
  if (reach < 0.945) return pick(BRASS, 0.3 + glow)
  return ((angle / (PI * 2) + 1) * 120) % 1 < 0.22 ? pick(BRASS, 0.52 + glow) : pick(SLATE, light * 0.9)
}
function stoneInk({ along, across, luck }: { along: number; across: number; luck: number }, reach: number, light: number): RGB {
  if (reach < 0.03) return pick(BRASS, 0.5)
  if (reach < CORE) return pick(PALE, 0.12 + light * 0.7 + (luck - 0.5) * 0.3 - (abs(reach - 0.085) < 0.008 ? 0.4 : 0))
  // Brass along the edge and between the stones
  if (across < 0.2) return pick(BRASS, 0.3 + light * 0.6 + (luck - 0.5) * 0.2)
  if (luck > 0.86) return pick(BRASS, 0.42 + light * 0.5)
  return mix(pick(PALE, clamp(0.08 + light * 0.72 + (luck - 0.5) * 0.34 - along * 0.1)), SLATE[4]!, 0.2 + along * 0.24)
}

function floorInk(px: number, py: number, x: number, y: number): RGB {
  const { stone, reach, angle } = laidAt(x, y)
  const { middle, lamp } = lightAt(x, y)
  const light = 0.2 + middle + lamp * 0.6 + (fbm(px / 11, py / 4, 3) - 0.5) * 0.12
  if (reach > 0.93) return scaleInk(reach, angle, light, middle + lamp)
  if (stone) return stoneInk(stone, reach, light)
  // Slabs in rings around the middle
  const from = reach * 14
  const slab = floor(from)
  const slice = (angle / (PI * 2) + 1) * (8 + slab * 4) + slab * 0.37
  const isJoint = from - slab < 0.07 || slice % 1 < 0.3 / (slab + 3) + 0.012
  const luck = spot(floor(slice), slab, 4) - 0.5
  const crack = noise(px / 7, py / 3, 33) > 0.84 ? 0.1 : 0
  return mix(pick(SLATE, clamp(light + luck * 0.09 - crack - (isJoint ? 0.12 : 0) + (bayer(px, py) - 0.5) * 0.03)), BRASS[4]!, lamp * 0.5)
}

const chisel = facets(22, 30, 5)
// Below the edge: masonry, then the rock it was built on
function sideInk(px: number, py: number, x: number, below: number): RGB {
  const front = clamp(1 - abs(x) / FLOOR)
  if (below < 2) return pick(STONE, 0.42 + front * 0.3)
  if (below < THICK) return pick(STONE, 0.18 + front * 0.2 - ((below - 2) % 4 < 1 ? 0.08 : 0) + (spot(floor((x + floor(below / 4) * 7) / 13), floor(below / 4), 6) - 0.5) * 0.12)
  if (below < THICK + 3) return pick(STONE, 0.04)
  const { luck, x: middle } = chisel(px + noise(px / 9, py / 13, 8) * 12, py)
  return pick(ROCK, clamp(0.12 + front * 0.26 + luck * 0.22 + clamp(0.5 + (middle - px) / 26) * 0.2 - below / 420 + (bayer(px, py) - 0.5) * 0.04))
}
const rockHalf = (below: number) => FLOOR * (0.96 - 0.2 * sqrt(clamp(below / DEEP))) - noise(below / 13, 2, 15) * 26 - max(0, below - 60) * 0.24

const isFloor = (x: number, y: number) => {
  const [u, v] = [x / FLOOR, (y - MIDDLE) / (FLOOR * LEANS)]
  return hypot(u, v) <= edgeAt(atan2(v, u))
}
function drawFloor(layer: Layer, cx: number, cy: number) {
  for (let px = 0; px < layer.width; px++) {
    const x = px - cx
    let lip: number | null = null
    for (let py = 0; py < layer.height; py++) {
      const y = py - cy
      if (isFloor(x, y)) {
        layer.set(px, py, floorInk(px, py, x, y))
        lip = y + 1
      } else if (lip !== null && y >= MIDDLE - 24) {
        const below = y - lip
        if (below < THICK || abs(x) < rockHalf(below)) layer.set(px, py, sideInk(px, py, x, below))
      }
    }
  }
  for (let x = 0; x < layer.width; x++) for (let y = layer.height - 2; y > 0; y--) if (layer.has(x, y) && !layer.has(x, y + 1)) layer.set(x, y, INK)
}

const [WIDE, TOP] = [FLOOR * 2 + 6, 50]
export const FLOOR_PIECE = piece('floor', WIDE, TOP + MIDDLE + 60 + DEEP, [WIDE / 2, TOP], (layer) => drawFloor(layer, WIDE / 2, TOP))
