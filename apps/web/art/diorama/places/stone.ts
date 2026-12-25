import { hex } from '../../kit/color.ts'
import { foliage } from '../../scenes/glade/foliage.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { mix, pick, spread, type Ramp } from '../../scenes/kit/color.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { ground, pebbles, rock, shadow, sky, streak, tuft } from '../../scenes/kit/nature.ts'
import { gather, halo, plane, ray, shine, type Painting } from '../kit.ts'

// A cut in the cliffs where the old gateway likes to stand
const CLIFF = spread(9, '#3a2446', '#5f3a52', '#8f5a58', '#bd8260', '#e0ad76', '#f7d7a0', '#fff2cc')
const FLOOR = spread(8, '#4c3350', '#75505a', '#a07664', '#c89c76', '#e7c491', '#fae4b6')
const ROCK = spread(7, '#372a4c', '#54415f', '#7a6271', '#a48c86', '#cfb9a0', '#f3e4c2')
const MOSS = spread(7, '#2c4a48', '#3f6a50', '#64905a', '#97b768', '#cfdc92')
const AIR = hex('#ffd9a8')
const SHADE = hex('#2b1a3e')

// Layers of old sea floor, bent a little, broken into ledges
function strata(layer: Layer, outline: readonly Point[], ramp: Ramp, seed: number, facing: 1 | -1) {
  const edge = curve(outline, 8)
  layer.poly(edge, (x, y) => {
    const bend = y + Math.sin(x / 34 + seed) * 5 + (noise(x / 26, y / 40, seed) - 0.5) * 12
    const bed = Math.floor(bend / 9)
    const inBed = (bend / 9) % 1
    const band = (noise(bed, 1, seed) - 0.5) * 0.3
    const block = (noise(Math.floor(x / (7 + noise(bed, 2, seed) * 12)) + bed * 7, bed, seed + 3) - 0.5) * 0.2
    const lip = inBed < 0.16 ? 0.2 : inBed > 0.84 ? -0.22 : 0
    const crack = noise(x / 2.6, y / 15, seed + 8) > 0.8 ? -0.16 : 0
    const turn = facing > 0 ? x / 320 : 1 - x / 320
    return pick(ramp, 0.3 + turn * 0.62 + band + block + lip + crack)
  })
}

function cairn(layer: Layer, x: number, base: number, size: number, count: number, seed: number) {
  let y = base
  for (let i = 0; i < count; i++) {
    const r = size * (1 - i / (count + 1.4)) * (0.86 + noise(i, 1, seed) * 0.3)
    const high = r * (0.4 + noise(i, 2, seed) * 0.16)
    const cx = x + (noise(i, 3, seed) - 0.5) * size * 0.34
    layer.ellipse(cx, y - high, r, high, (px, py) => pick(ROCK, 0.56 - ((px - cx) / r) * 0.3 - ((py - y + high) / high) * 0.34 + (noise(px / 3, py / 2, seed + i) - 0.5) * 0.16))
    y -= high * 1.86
  }
}

function gateway(layer: Layer, x: number, base: number) {
  rock(layer, [[x - 34, base], [x - 36, base - 52], [x - 30, base - 76], [x - 18, base - 78], [x - 15, base - 40], [x - 13, base]], ROCK, { seed: 3, grain: 7, tall: 1.8, cap: 0.06 })
  rock(layer, [[x + 13, base + 2], [x + 15, base - 44], [x + 17, base - 80], [x + 31, base - 77], [x + 35, base - 46], [x + 33, base + 2]], ROCK, { seed: 5, grain: 7, tall: 1.8, cap: 0.06 })
  rock(layer, [[x - 42, base - 78], [x - 38, base - 95], [x + 2, base - 101], [x + 41, base - 94], [x + 43, base - 80], [x + 4, base - 77]], ROCK, { seed: 9, grain: 8, cap: 0.3 })
  // The spiral every Tidewright cut
  const spiral = curve([[x - 8, base - 86], [x - 2, base - 93], [x + 7, base - 90], [x + 5, base - 83], [x - 2, base - 85], [x + 1, base - 89]], 6)
  layer.line(spiral.map(([px, py]): Point => [px + 1, py + 1]), ROCK[6]!)
  layer.line(spiral, ROCK[0]!)
}

export const painting: Painting = {
  back(layer) {
    sky(layer, 150, spread(12, '#6f7fc0', '#a3a4d2', '#dcc3cf', '#fbdcb4', '#fff0c4'), { x: 160, width: 90, pull: 0.2 })
    for (const [x, y, w] of [[150, 34, 110], [186, 56, 80], [140, 78, 60]] as const) streak(layer, x, y, w, spread(3, '#fff6dc', '#ffe3c0', '#f2c6b4'), `p${x}`, 3)
    plane(layer, (far) => {
      strata(far, [[62, 160], [70, 104], [92, 88], [116, 92], [128, 118], [140, 160]], CLIFF, 4, 1)
      strata(far, [[186, 160], [196, 112], [214, 82], [238, 78], [262, 104], [270, 160]], CLIFF, 9, -1)
    }, haze(AIR, 0.62))
    layer.fill(0, 140, 319, 170, (x, y) => mix(AIR, FLOOR[5]!, (y - 140) / 40 + (noise(x / 9, y / 2, 4) - 0.5) * 0.2))
    plane(layer, (far) => {
      strata(far, [[-6, 170], [-6, -6], [54, -6], [70, 30], [62, 70], [84, 104], [80, 140], [100, 170]], CLIFF, 12, 1)
      strata(far, [[326, 170], [326, -6], [268, -6], [256, 34], [266, 66], [244, 96], [250, 130], [232, 170]], CLIFF, 17, -1)
    }, haze(AIR, 0.26))
  },
  mid(layer) {
    plane(layer, (near) => gateway(near, 230, 160), haze(AIR, 0.1), (near) => near.rim(hex('#fff0c4'), SHADE, 0.4))
    foliage(layer, [{ x: 200, y: 82, r: 8, flat: 0.5 }, { x: 246, y: 62, r: 8, flat: 0.4 }, { x: 198, y: 158, r: 8, flat: 0.5 }, { x: 262, y: 160, r: 9, flat: 0.5 }], MOSS, 'gate', { sun: [-0.5, -0.7], density: 0.2 })
    for (const [x, long] of [[194, 10], [203, 15], [252, 9]] as const) for (let d = 0; d < long; d++) layer.dot(x + (d % 5 === 4 ? 1 : 0), 84 + d, MOSS[2]!)
    cairn(layer, 92, 160, 15, 6, 4)
    cairn(layer, 116, 156, 8, 4, 7)
    cairn(layer, 66, 164, 10, 3, 9)
  },
  ground(layer) {
    const edge = (x: number) => 154 + ((x - 160) / 160) ** 2 * 6 + (noise(x / 15, 3, 6) - 0.5) * 5
    ground(layer, FLOOR, { top: 146, horizon: 116, seed: 18, scale: 1, bias: 0.6, edge: 0.3, flat: 0.66 }, (x, y) => y >= edge(x))
    layer.each((color, x, y) => {
      if (y - edge(x) < 1.2) return FLOOR[7]!
      const row = 90 / (y - 116)
      const seam = noise((x - 160) * row * 0.03 + 40, row * 9, 5)
      return Math.abs(seam - 0.5) < 0.018 ? mix(color, SHADE, 0.36) : undefined
    })
    pebbles(layer, 70, 160, [FLOOR[0]!, ROCK[3]!, ROCK[4]!, ROCK[6]!], 'cut', (x, y) => Math.hypot((x - 160) / 44, (y - 197) / 13) > 1)
    for (const [x, y, s] of [[106, 176, 6], [214, 180, 7], [80, 200, 8], [248, 204, 9], [122, 222, 9]] as const) tuft(layer, x, y, s, MOSS.slice(1), `s${x}`)
    shadow(layer, 236, 164, 42, 5, SHADE, 0.34)
    shadow(layer, 98, 163, 22, 3.6, SHADE, 0.34)
    shine(layer, hex('#fff2c2'), { rx: 84, ry: 19, amount: 0.6, seed: 4 })
    gather(SHADE, { sides: 0.6, foot: 0.5, from: 86 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      rock(near, [[-4, 240], [-4, 150], [16, 142], [30, 158], [40, 190], [58, 214], [66, 240]], CLIFF.slice(0, 7), { seed: 21, grain: 10, tall: 1.4, cap: 0.08 })
      rock(near, [[254, 240], [262, 216], [280, 200], [306, 196], [324, 202], [324, 240]], CLIFF.slice(0, 7), { seed: 24, grain: 9, cap: 0.12 })
      cairn(near, 296, 200, 15, 5, 13)
    }, (near) => near.rim(hex('#ffe2ac'), hex('#1e1230'), 0.42), gather(hex('#24153a'), { sides: 0.5, foot: 0.6, from: 90 }))
    foliage(layer, [{ x: 12, y: 146, r: 10, flat: 0.5 }, { x: 48, y: 214, r: 9, flat: 0.5 }, { x: 272, y: 212, r: 9, flat: 0.5 }], MOSS.slice(0, 6), 'near', { sun: [0.5, -0.7], density: 0.2 })
  },
  light(layer) {
    for (const [x, w] of [[118, 12], [160, 20]] as const) ray(layer, [x + 56, -30], [x - 26, 214], [w * 0.7, w * 1.9], hex('#ffe0a0'), { power: 0.2, seed: x })
    halo(layer, 160, 120, 70, hex('#ffcf90'), { power: 0.16 })
  },
}
