import { noise, random } from '../kit/chance.ts'
import { mix, pick, spread } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import { ground, pebbles, tuft } from '../kit/nature.ts'
import { piece } from '../title/sheet.ts'
import { CAP, EARTH, GOLD, INK, LIGHT, MOSS, STONE } from './palette.ts'

// The clearing, seen from a little above. The far edge lies on the shore.
const [W, H] = [820, 252]
const [CX, CY] = [410, 100]
const HORIZON = -30

const shore = (x: number) => 7 + (noise(x / 21, 1, 5) - 0.5) * 7 + ((x - CX) / CX) ** 2 * 3
// Light falls here through a gap in the leaves
const lit = (x: number, y: number) => Math.hypot((x - CX) / 168, (y - CY - 12) / 50) + (noise(x / 17, y / 7, 14) - 0.5) * 0.22
// Worn bare by many feet
const trail = (x: number, y: number) => {
  const down = (y - CY + 24) / 160
  if (down < 0) return 0
  const middle = CX + Math.sin(down * 4.6) * (10 + 74 * down)
  return 1 - Math.abs(x - middle) / (25 + down * 40) + (noise(x / 13, y / 5, 23) - 0.5) * 0.9 - down * 0.24
}

const floor = piece('ground', W, H, [CX, CY], (layer) => {
  ground(layer, MOSS.slice(0, 7), { top: 4, horizon: HORIZON, seed: 71, scale: 1.25, bias: 0.36, edge: 0.5, flat: 0.62 }, (x, y) => y >= shore(x))
  layer.each((color, x, y) => {
    const deep = y - shore(x)
    if (deep < 2) return MOSS[6]!
    const path = trail(x, y)
    const soil = path > 0.34 ? mix(color, pick(EARTH, 0.4 + (noise(x / 12, y / 4, 31) - 0.5) * 0.6), 0.72) : path > 0.2 ? mix(color, EARTH[1]!, 0.36) : color
    const spot = lit(x, y)
    const step = spot < 0.42 ? 0.5 : spot < 0.66 ? 0.38 : spot < 0.86 ? 0.24 : spot < 1.04 ? 0.11 : 0
    const shaded = spot > 1.25 ? Math.min(0.42, (spot - 1.25) * 0.34) : 0
    return step ? mix(soil, LIGHT, step) : mix(soil, INK, Math.round(shaded * 12) / 12)
  })
  const open = (x: number, y: number) => y > 14 && Math.abs(x - CX) > 30
  pebbles(layer, 40, 24, [MOSS[0]!, STONE[1]!, STONE[3]!, STONE[5]!], 'glade', open)
  grassAndFlowers(layer)
})

function grassAndFlowers(layer: Layer) {
  const next = random('meadow')
  const spots = Array.from({ length: 170 }, () => [next() * W, 16 + next() ** 1.15 * (H - 18), next()] as const).sort((a, b) => a[1] - b[1])
  spots.forEach(([x, y, luck], i) => {
    if (trail(x, y) > 0.1) return
    const bright = lit(x, y) < 1
    const ramp = bright ? MOSS.slice(3) : MOSS.slice(0, 6)
    if (luck < 0.72) return tuft(layer, x, y, 3 + y / 26, ramp, 'tuft' + i, (luck - 0.4) * 3)
    const petal = luck < 0.86 ? CAP[3]! : luck < 0.95 ? GOLD : spread(2, '#ff9d94', '#ffd3c0')[1]!
    layer.sprite(['.w.', 'wow', '.w.', '.s.'], { w: bright ? petal : mix(petal, MOSS[1]!, 0.45), o: bright ? GOLD : MOSS[4]!, s: ramp[2]! }, Math.round(x), Math.round(y))
  })
}

export const GROUND = [floor]
