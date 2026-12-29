import type { RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { MIDDLE, placeAt, SHAPES, stairAt, STEPS, type Build } from '../../../src/features/gacha/scene/stair/well.ts'
import { fbm, noise, spot } from '../kit/chance.ts'
import { dither, mix } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import { piece, type Piece } from '../title/sheet.ts'
import { LIP, WATER } from './palette.ts'

// The face of a flight towards the shaft
const FACE = 0.2
// Dots of a worn edge, however near it is
const [LIP_WIDE, NOSE_WIDE] = [2.2, 2.4]
const SIZE: Record<Build, { width: number; top: number; low: number }> = { wide: { width: 740, top: 76, low: 156 }, tall: { width: 300, top: 88, low: 190 } }

// Lip and nose count dots from the two edges of a step that catch light
interface Step { rounds: number; across: number; own: number; along: number; lip: number; nose: number }
function stepAt(build: Build, x: number, y: number): Step {
  const { rounds, across } = stairAt(SHAPES[build], x, y)
  const [right, below] = [stairAt(SHAPES[build], x + 1, y), stairAt(SHAPES[build], x, y + 1)]
  const slope = (a: number, b: number, most: number) => Math.max(0.004, Math.min(most, Math.hypot(a, b)))
  const walked = rounds * STEPS
  const along = walked - Math.floor(walked)
  return {
    rounds, across, own: Math.floor(walked), along,
    lip: (across - FACE) / slope(right.across - across, below.across - across, 0.3),
    nose: (1 - along) / slope((right.rounds - rounds) * STEPS, (below.rounds - rounds) * STEPS, 0.6),
  }
}

// Light falls off with every round, the first ones still belong to the surface
const lightAt = (rounds: number) => 0.55 * 0.72 ** rounds

function toneAt({ rounds, across, own, along, nose }: Step, x: number, y: number): number {
  const light = lightAt(rounds)
  if (rounds > 4.9) return clamp(light * 0.3 - (rounds - 4.9) * 0.04)
  // Below every lip it is night
  if (across < FACE) return light * (0.16 + 0.16 * (across / FACE))
  const worn = (fbm(x / 9, y / 4, 11) - 0.5) * 0.26 + (spot(own, 3, 5) - 0.5) * 0.2
  const riser = along < 0.15 ? -0.5 : nose < NOSE_WIDE ? 0.34 : (along - 0.5) * 0.16
  // Dark where the flight above hangs over it
  const under = clamp((across - 0.7) / 0.3) * (rounds >= 1 ? 0.6 : 0.34)
  const crack = noise(x / 5 + own * 7, y / 2.5, 23) > 0.86 && rounds < 2 ? -0.18 : 0
  return light * (0.92 + worn + riser + crack - under)
}

function drawWell(layer: Layer, build: Build, cx: number, cy: number) {
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (px, py) => {
    const [x, y] = [px - cx, py - cy]
    const [u, v] = placeAt(SHAPES[build], x, y)
    const reach = Math.hypot(u, v)
    if (reach > 1 && y < MIDDLE) return undefined
    const step = stepAt(build, x, y)
    const base = dither(WATER, clamp(toneAt(step, x, y)), px, py, 0.3)
    const isLip = step.lip >= 0 && step.lip < LIP_WIDE && step.rounds < 4.4
    const lip = isLip ? mix(base, LIP, 0.62 * 0.7 ** step.rounds) : base
    // The far edge carries the shine of the wall
    const far = clamp((reach - 0.93) / 0.07)
    return far > 0 ? mix(lip, WATER[2]!, far * 0.7) : lip
  })
}

// Only what catches light from below, to be dyed in the scene
function drawLines(layer: Layer, build: Build, cx: number, cy: number) {
  const grey = (tone: number): RGB | undefined => {
    const level = Math.round(clamp(tone) * 6) * 42
    return level > 20 ? [level, level, level] : undefined
  }
  layer.fill(0, 0, layer.width - 1, layer.height - 1, (px, py) => {
    const [x, y] = [px - cx, py - cy]
    const [u, v] = placeAt(SHAPES[build], x, y)
    if (Math.hypot(u, v) > 0.99) return undefined
    const { across, rounds, own, lip, nose } = stepAt(build, x, y)
    if (rounds > 5.6) return undefined
    if (lip >= 0 && lip < LIP_WIDE) return grey(0.95)
    if (lip >= 0 && nose < NOSE_WIDE) return grey(0.62 - across * 0.3)
    if (lip >= 0) return grey(0.2 * (1 - across) + spot(own, 1, 8) * 0.12)
    return grey(0.12 * (across / FACE))
  })
}

export const WELLS = (['wide', 'tall'] as const).flatMap((build): Piece[] => {
  const { width, top, low } = SIZE[build]
  const foot = [width / 2, top] as const
  return [
    piece(`well-${build}`, width, top + low, foot, (layer) => drawWell(layer, build, ...foot)),
    piece(`lines-${build}`, width, top + low, foot, (layer) => drawLines(layer, build, ...foot)),
  ]
})
