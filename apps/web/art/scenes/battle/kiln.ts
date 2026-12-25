import { hex, type RGB } from '../../kit/color.ts'
import { barrel, crate } from '../kit/built.ts'
import { facets, noise } from '../kit/chance.ts'
import { mix, spread } from '../kit/color.ts'
import { scene, type Layer } from '../kit/layer.ts'
import { bottleKiln, shards, smokestack } from '../kit/landmarks.ts'
import { glints, glow, haze, mirror } from '../kit/light.ts'
import { ground, lumps, pebbles, ridge, rock, shadow, sky, type Ball } from '../kit/nature.ts'
import { KILN as P } from '../palettes.ts'

const HORIZON = 110

// Smoke leans with the wind, lit from the fires below
function plume(layer: Layer, x: number, y: number, size: number, drift: number, seed: number, inks: RGB[]) {
  const balls: Ball[] = Array.from({ length: 17 }, (_, i) => {
    const t = (i / 16) ** 1.3
    return { x: x + drift * t ** 1.4 + (noise(i, 1, seed) - 0.5) * size * 0.7 * t, y: y - size * 2.6 * t ** 0.85, r: size * (0.1 + t * 0.55) * (0.8 + noise(i, 2, seed) * 0.4) }
  })
  lumps(layer, balls, inks, { seed, grain: 3 + size / 10, rough: 0.24, lean: -0.25 })
}

export function kiln() {
  const { base, add } = scene(480, 270)
  const heat = hex('#e8703f')
  sky(base, HORIZON, spread(14, '#2a1336', '#4f1c43', '#8a2b45', '#c84a3d', '#f3823f', '#ffc56a', '#ffe9a6'), { x: 238, width: 150, pull: 0.2 })
  add((layer) => {
    plume(layer, 73, 64, 34, 62, 5, P.smoke.slice(0, 4))
    plume(layer, 387, 60, 38, 70, 9, P.smoke.slice(0, 4))
    plume(layer, 169, 82, 20, 46, 13, P.smoke.slice(1))
    plume(layer, 311, 80, 22, 50, 15, P.smoke.slice(1))
  }, haze(hex('#7a2f4a'), 0.22))

  // Far side of the ring
  add((layer) => {
    ridge(layer, [[-4, 98], [40, 92], [100, 97], [160, 104], [240, 107], [330, 103], [390, 95], [440, 91], [484, 97]], 112, P.rock.slice(1, 5), { grain: 5 })
    for (const [x, h] of [[28, 30], [70, 40], [96, 24], [166, 26], [308, 28], [364, 26], [384, 44], [428, 34], [452, 24]] as const) smokestack(layer, x, x > 120 && x < 340 ? 108 : 104, 5, h, P.brick, P.rock[1]!)
    for (const [x, h] of [[48, 30], [128, 24], [344, 26], [410, 32]] as const) bottleKiln(layer, x, 107, h, P.brick, P.fire, P.iron)
  }, haze(heat, 0.42))

  // The red lagoon
  mirror(base, HORIZON, 136, { deep: spread(4, '#ff9a4a', '#e8523a', '#b72f3c', '#8a2140'), seed: 5, amount: 0.46, wobble: 1.6 })
  glints(base, HORIZON, 136, hex('#ffe9a0'), { seed: 6, share: 0.26, amount: 0.6 })

  const shore = (x: number) => 127 - Math.exp(-(((x - 240) / 96) ** 2)) * 5 + (noise(x / 21, 1, 8) - 0.5) * 5
  add((layer) => ground(layer, P.ash, { top: 118, horizon: 96, seed: 44, scale: 1.2, bias: 0.6, edge: 0.34, flat: 0.8 }, (x, y) => y >= shore(x)))
  const cells = facets(1, 1, 17)
  base.each((color, x, y) => {
    const depth = y - shore(x)
    if (depth < 0) return undefined
    if (depth < 1) return hex('#ffb060')
    if (depth < 3) return mix(color, P.ember, 0.3)
    // Slow embers in the cracks, away from the middle
    const far = 90 / (y - 96)
    const cell = cells(((x - 240) * far) / 26 + 50, far * 7 + 9)
    const side = Math.abs(x - 240) / 240
    if (cell.edge > 0.045 * far || y < 146) return undefined
    return side > 0.6 && y > 170 && noise(x / 30, y / 18, 5) > 0.42 ? mix(color, P.ember, 0.7) : mix(color, P.ash[0]!, 0.3)
  })

  // Mother kiln
  shadow(base, 262, 124, 54, 4, P.ink, 0.5)
  add((layer) => {
    smokestack(layer, 202, 122, 8, 62, P.brick, P.rock[1]!)
    smokestack(layer, 276, 122, 7, 48, P.brick, P.rock[1]!)
    bottleKiln(layer, 240, 124, 102, P.brick, P.fire, P.iron)
    barrel(layer, 283, 125, 8, 10, P.wood, P.rock[4]!)
    crate(layer, 292, 125, 9, P.wood)
  })
  add((layer) => plume(layer, 240, 22, 15, 30, 21, P.smoke.slice(1)))
  shadow(base, 128, 131, 30, 3, P.ink, 0.45)
  shadow(base, 366, 131, 30, 3, P.ink, 0.45)
  add((layer) => {
    bottleKiln(layer, 118, 130, 62, P.brick, P.fire, P.iron)
    bottleKiln(layer, 362, 130, 68, P.brick, P.fire, P.iron)
    shards(layer, 158, 130, 17, P.glass, 'a')
    shards(layer, 320, 129, 14, P.rose, 'b')
  })
  pebbles(base, 60, 138, [P.ash[0]!, P.rock[2]!, P.rock[3]!, P.rock[5]!], 'slag', (x) => Math.abs(x - 240) > 84)

  // Near frame: basalt and waste glass
  add((layer) => {
    rock(layer, [[-6, 262], [-6, 148], [8, 140], [18, 150], [26, 178], [36, 198], [42, 228], [28, 262]], P.rock, { seed: 3, grain: 11, tall: 1.4 })
    rock(layer, [[486, 270], [486, 138], [470, 146], [460, 168], [440, 190], [428, 224], [438, 258]], P.rock, { seed: 4, grain: 11, tall: 1.4 })
    shards(layer, 34, 244, 28, P.glass, 'n1', 8)
    shards(layer, 440, 248, 32, P.glass, 'n2', 8)
    shards(layer, 468, 266, 26, P.rose, 'n3', 7)
    shards(layer, 8, 268, 26, P.rose, 'n4', 7)
  })
  for (const [x, y, r] of [[240, 112, 34], [118, 124, 22], [362, 124, 24]] as const) {
    glow(base, x, y, r, hex('#ff8a35'), { strength: 0.7, rings: 5 })
    glow(base, x, y + 20, r * 1.6, hex('#ff8a35'), { strength: 0.32, rings: 4, flat: 0.34 })
  }
  // Sparks
  for (let i = 0; i < 34; i++) {
    const [x, y] = [noise(i, 1, 30) * 560 - 40, 18 + noise(i, 2, 30) * 100]
    base.dot(x, y, i % 3 ? hex('#ffb04a') : hex('#ffe9a0'))
  }
  return base
}
