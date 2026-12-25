import { hex } from '../../kit/color.ts'
import { boat, post, rope } from '../kit/built.ts'
import { fbm, noise } from '../kit/chance.ts'
import { bayer, dither, mix, pick, spread, tones } from '../kit/color.ts'
import { curve, scene, type Layer, type Point } from '../kit/layer.ts'
import { moonDial, observatory, shards } from '../kit/landmarks.ts'
import { glow, haze, mirror } from '../kit/light.ts'
import { flagstones, lumps, shadow, sky, stars } from '../kit/nature.ts'
import { STILLWATER as P } from '../palettes.ts'

// Shoal shapes held in the glass
const FISH = ['..aaa...a', '.aaaaa.aa', 'aaaaaaaaa', '.aaaaa.aa', '..aaa...a']
const crestAt = (x: number) => 27 + Math.sin(x / 61 + 0.6) * 5 + Math.sin(x / 23) * 2 - Math.exp(-(((x - 240) / 90) ** 2)) * 8

function whale(layer: Layer, x: number, y: number, size: number, ink: ReturnType<typeof hex>) {
  const at = (u: number, v: number): Point => [x + u * size, y + v * size]
  layer.poly(curve([at(-0.5, 0.02), at(-0.4, -0.12), at(-0.1, -0.17), at(0.2, -0.08), at(0.42, -0.03), at(0.5, -0.15), at(0.62, -0.16), at(0.54, 0), at(0.6, 0.1), at(0.46, 0.05), at(0.2, 0.06), at(-0.1, 0.14), at(-0.38, 0.12), at(-0.5, 0.02)], 6), ink)
  layer.poly([at(-0.16, 0.1), at(0, 0.26), at(0.03, 0.09)], ink)
}

// The wall of held water, forty years tall
export function stillwater() {
  const { base, add } = scene(480, 270)
  sky(base, 60, spread(6, '#0c0f30', '#151a47', '#232a63', '#3c3f80'))
  stars(base, 34, 90, tones('#5d62a8', '#aab0e4', '#fff8e2'), 'still')
  const foot = 121
  add((layer) => {
    layer.fill(0, 10, 479, foot, (x, y) => {
      const crest = crestAt(x)
      if (y < crest) return undefined
      const down = (y - crest) / (foot - crest)
      const beam = Math.max(0, noise((x + y * 0.55) / 34, 1, 17) - 0.48) * 1.1 * (1 - down * 0.6)
      const middle = Math.exp(-(((x - 240) / 120) ** 2)) * 0.2
      return dither(P.wall, 0.78 - down * 0.62 + beam + middle * down, x, y)
    })
    // Sheets of the fall, frozen as they ran
    for (let i = 0; i < 46; i++) {
      const x = i * 10.6 + noise(i, 1, 23) * 8
      const [from, to] = [crestAt(x) + 5 + noise(i, 2, 23) * 26, 58 + noise(i, 3, 23) * 56]
      layer.line(curve([[x, from], [x + Math.sin(i) * 3, (from + to) / 2], [x + Math.sin(i * 1.7) * 5, to]], 10), (px, py) => (layer.has(px, py) ? mix(layer.color(px, py), i % 3 ? P.wall[1]! : P.wall.at(-1)!, i % 3 ? 0.17 : 0.28) : undefined), i % 4 === 0 ? 2 : 1)
    }
  })
  // Things the wave caught
  add((layer) => {
    whale(layer, 120, 76, 74, P.wall[1]!)
    boat(layer, { x: 368, y: 78, length: 56, turn: -24, hull: P.wall.slice(1, 5), trim: P.wall[4]!, inside: P.wall[0]!, mast: 44, sail: P.wall.slice(3, 7) })
    for (const [x, y, flip] of [[176, 50, 0], [188, 58, 0], [170, 62, 0], [284, 58, 1], [296, 66, 1], [306, 56, 1], [60, 48, 0], [70, 56, 0], [430, 98, 1], [442, 90, 1]] as const) layer.sprite(FISH.slice(1, 4), { a: P.wall[2]! }, x, y, !!flip)
  }, haze(hex('#24709c'), 0.42))
  add((layer) => {
    const lace = Array.from({ length: 150 }, (_, i) => ({ x: i * 3.3 - 4, y: crestAt(i * 3.3 - 4) + 2 + (noise(i / 3, 1, 31) - 0.5) * 4, r: 1.6 + noise(i / 2.4, 2, 31) * 4 }))
    lumps(layer, lace, P.foam, { seed: 41, grain: 2.6, rough: 0.35 })
  })
  for (let i = 0; i < 70; i++) {
    const x = noise(i, 4, 71) * 560 - 40
    base.ellipse(x, crestAt(x) - 2 - noise(i, 5, 71) ** 2 * 18, i % 5 ? 0.6 : 1.3, i % 5 ? 0.6 : 1.3, P.foam[i % 3 ? 1 : 3]!)
  }

  // Wet terrace mirrors the wall
  mirror(base, foot, 269, { deep: spread(5, '#2c5f92', '#2a4f86', '#2a4279', '#28386c', '#252f60'), seed: 7, amount: 0.38, wobble: 0.6 })
  const paving = scene(480, 270).base
  flagstones(paving, P.flag, { top: foot, horizon: 96, seed: 12, scale: 1.5, bias: 0.52, edge: 0.42, flat: 0.75 })
  const dry = (x: number, y: number) => fbm(((x - 240) * 60) / (y - 96) / 26 + 30, 420 / (y - 96) + 5, 19)
  base.fill(0, foot, 479, 269, (x, y) => {
    const film = dry(x, y) - Math.max(0, 8 - (y - foot)) * 0.05
    return mix(base.color(x, y), paving.color(x, y), film > 0.46 ? 0.88 : film + (bayer(x, y) - 0.5) * 0.04 > 0.41 ? 0.74 : 0.56)
  })
  base.rect(0, foot, 480, 1, P.wall.at(-3)!)

  // The machine that holds it
  shadow(base, 246, 129, 60, 5, P.ink, 0.5)
  add((layer) => {
    for (const [x, h] of [[188, 34], [292, 34]] as const) {
      post(layer, x - 3, 128 - h, 128, P.stone, 7)
      layer.rect(x - 5, 128 - h - 2, 11, 3, P.stone.at(-1)!)
      layer.ellipse(x, 128 - h - 6, 4, 4, P.brass[3]!)
      layer.ellipse(x - 1, 128 - h - 7, 1.6, 1.6, P.brass[5]!)
    }
    layer.poly([[204, 129], [212, 114], [268, 114], [276, 129]], (x, y) => pick(P.stone, 0.78 - (x - 204) / 110 - (y % 5 === 4 ? 0.16 : 0)))
    layer.rect(208, 112, 64, 3, P.stone.at(-1)!)
    for (const side of [-1, 1]) layer.line(curve([[240 + side * 52, 98], [240 + side * 36, 108], [240 + side * 22, 96]], 8), P.brass[2]!, 3)
    moonDial(layer, 240, 82, 29, P.brass, hex('#1d2a66'), hex('#fff2c2'))
    for (const x of [222, 240, 258]) {
      layer.ellipse(x, 121, 3.4, 3.4, P.brass[2]!)
      layer.ellipse(x, 121, 2.2, 2.2, x === 258 ? P.hole : P.gold)
    }
  })
  add((layer) => {
    shadow(base, 408, 131, 50, 4, P.ink, 0.5)
    observatory(layer, 404, 130, 78, P.stone, P.brass, P.gold, P.hole)
    shadow(base, 74, 132, 36, 3.5, P.ink, 0.5)
    boat(layer, { x: 74, y: 132, length: 64, turn: -11, flip: true, hull: P.wood, trim: P.wood[4]!, inside: P.wood[0]!, mast: 46 })
  }, haze(hex('#2f5f96'), 0.14))

  // Near frame: broken ribs, frozen spray, lamp posts
  add((layer) => {
    for (const [x, y, s, way] of [[-6, 262, 118, 1], [22, 268, 92, 1], [486, 262, 124, -1], [456, 270, 90, -1]] as const) {
      const rib = curve([[x, y], [x + way * s * 0.05, y - s * 0.45], [x + way * s * 0.24, y - s * 0.8], [x + way * s * 0.46, y - s * 0.94]], 12)
      layer.line(rib, P.wood[1]!, (t) => s * (0.12 - t * 0.075))
      layer.line(rib.map(([px, py]) => [px - s * 0.022, py - 1] as const), P.wood[3]!, (t) => Math.max(1, s * (0.055 - t * 0.04)))
    }
    shards(layer, 50, 262, 28, P.wall.slice(4), 'f1', 7)
    shards(layer, 428, 264, 30, P.wall.slice(4), 'f2', 7)
    rope(layer, [44, 158], [2, 196], 12, P.wood[4]!)
  }, (layer) => layer.rim(hex('#7fc8d0'), P.ink, 0.2))
  glow(base, 240, 82, 74, P.gold, { strength: 0.34, rings: 6, soft: true })
  glow(base, 240, 138, 92, P.gold, { strength: 0.26, rings: 4, flat: 0.2 })
  for (const x of [386, 404, 422]) glow(base, x, 112, 15, P.gold, { strength: 0.4, rings: 3 })
  return base
}
