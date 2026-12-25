import { hex } from '../../kit/color.ts'
import { foliage } from '../../scenes/glade/foliage.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { dither, mix, pick, spread, type Ramp } from '../../scenes/kit/color.ts'
import { turned } from '../../scenes/kit/landmarks.ts'
import type { Layer, Point } from '../../scenes/kit/layer.ts'
import { glints, haze } from '../../scenes/kit/light.ts'
import { cloud, flagstones, ridge, rock, shadow, streak } from '../../scenes/kit/nature.ts'
import { blades, gather, halo, plane, ray, shine, type Painting } from '../kit.ts'

// The Moon Terraces when the old lamp and the sun meet
const LINE = 128
const SUN: Point = [118, 108]
const SKY = spread(14, '#7a8fcf', '#a9a9d8', '#dcc0d2', '#f9d7b8', '#ffe9b4', '#fff9dc')
const SEA = spread(8, '#5b76b8', '#8f9bcb', '#cbb9cf', '#f6d7b8', '#fff2c4', '#ffffff')
const MARBLE = spread(9, '#5f5a92', '#8079aa', '#a89dbe', '#cdbdc6', '#e8d6c6', '#faecd2', '#fffdf0')
const WALL = spread(8, '#6a5f8e', '#8f7fa0', '#bda5ae', '#e4c9b8', '#f9e6cb', '#fffbec')
const GOLD = spread(6, '#8a4f3a', '#c4803e', '#f0b445', '#ffdc78', '#fff7cf')
const POOL = spread(6, '#7f8fc8', '#a8b8dc', '#d9d6e0', '#fbe8c8', '#fffbe6')
const LEAF = spread(6, '#3f6a6c', '#5f9478', '#96bf82', '#d3e09a', '#f8f6c4')
const SHADE = hex('#5a4f8a')
const GLASS = spread(5, '#5fa9c4', '#a6dfe0', '#e6fbf0', '#ffffff')

function lighthouse(layer: Layer, x: number, base: number, height: number) {
  const w = height * 0.12
  turned(layer, x, base, height * 0.76, { ramp: WALL, half: (v) => w * (1.3 - v * 0.5), mark: (_u, v, tone) => tone - ((v * 9) % 1 < 0.12 ? 0.1 : 0) + (Math.floor(v * 4.5) % 2 ? 0.06 : -0.05) })
  const top = base - height * 0.76
  layer.rect(x - w * 1.25, top - 2, w * 2.5, 3, (px) => pick(GOLD, 0.9 - (px - x) / w * 0.3))
  layer.rect(x - w * 0.7, top - height * 0.15, w * 1.4, height * 0.14, (px) => pick(GLASS, 0.96 - Math.abs(px - x) / w * 0.7))
  for (const u of [-0.7, -0.2, 0.3, 0.68]) layer.rect(x + u * w, top - height * 0.15, 1, height * 0.14, GOLD[1]!)
  layer.ellipse(x, top - height * 0.075, 3, 3, hex('#ffffff'))
  layer.poly([[x - w * 1.05, top - height * 0.15], [x, top - height * 0.25], [x + w * 1.05, top - height * 0.15]], (px) => pick(GOLD, 0.82 - (px - x) / w * 0.35))
  layer.rect(x, top - height * 0.29, 1, height * 0.05, GOLD[4]!)
  for (const v of [0.2, 0.42, 0.62]) layer.rect(x - 1, base - height * v, 3, 5, WALL[0]!)
}

// A shelf of marble with a lip that holds water
function terrace(layer: Layer, left: number, right: number, top: number, drop: number, ramp: Ramp, seed: number) {
  const front = (x: number) => top + 7 + Math.sin(((x - left) / (right - left)) * Math.PI) * 5
  layer.fill(left, top, right, top + drop + 14, (x, y) => {
    const lip = front(x)
    if (y < lip - 1) return y < top + 1 ? undefined : dither(POOL, 0.9 - (y - top) / 14 + (noise(x / 9, y, seed) - 0.5) * 0.4, x, y)
    if (y < lip + 2) return ramp[7]!
    if (y > lip + drop) return undefined
    const fluted = noise(x / 3.4, y / 30, seed) * 0.34
    return pick(ramp, 0.62 + fluted - ((y - lip) / drop) * 0.4 - (x / 320) * 0.18 - (y > lip + drop - 2 ? 0.2 : 0))
  })
}

function column(layer: Layer, x: number, base: number, width: number, height: number) {
  turned(layer, x, base, height, { ramp: MARBLE, half: () => width / 2, mark: (u, v, tone) => tone - (Math.abs(((u + 1) * 3.2) % 1 - 0.5) > 0.34 ? 0.13 : 0) - (v < 0.04 ? 0.2 : 0) })
  for (const [v, w] of [[0, 1.5], [0.97, 1.35], [1.03, 1.6]] as const) layer.rect(x - (width * w) / 2, base - height * v - 4, width * w, 4, (px, py) => pick(MARBLE, 0.95 - (px - x + width) / width * 0.24 - (py > base - height * v - 2 ? 0.2 : 0)))
}

export const painting: Painting = {
  back(layer) {
    layer.fill(0, 0, 319, LINE, (x, y) => dither(SKY, y / 164 + Math.max(0, 1 - Math.hypot(x - SUN[0], y - SUN[1]) / 130) ** 1.7 * 0.62, x, y))
    for (const [x, y, w] of [[210, 26, 150], [70, 46, 110], [250, 60, 90]] as const) streak(layer, x, y, w, spread(3, '#fffdf0', '#ffe9cc', '#f0c8c8'), `m${x}`, 3)
    plane(layer, (far) => cloud(far, 262, 116, 140, 44, spread(5, '#c3a6c8', '#e8c4c4', '#ffe4c4', '#fff8e0'), 'gold'), haze(hex('#ffe6c4'), 0.16))
    plane(layer, (far) => cloud(far, 36, 120, 110, 28, spread(5, '#d3b2c8', '#f2d0c0', '#fff0cc', '#fffcec'), 'gold2'), haze(hex('#ffe6c4'), 0.2))
    layer.ellipse(SUN[0], SUN[1], 15, 15, hex('#fffef4'))
    plane(layer, (far) => ridge(far, [[160, LINE + 1], [196, 120], [230, 112], [262, 116], [324, 124]], LINE + 1, WALL, { seed: 5, grain: 4 }), haze(hex('#e9cbd0'), 0.5))
    layer.fill(0, LINE, 319, 166, (x, y) => {
      const near = (y - LINE) / 36
      const path = Math.max(0, 1 - Math.abs(x - SUN[0]) / (12 + near * 26)) * 0.6
      return dither(SEA, 0.56 - near * 0.4 + path + (noise(x / (9 + near * 28), y / 1.5, 6) - 0.5) * 0.36, x, y)
    })
    glints(layer, LINE + 1, 164, hex('#ffffff'), { seed: 5, share: 0.2, amount: 0.7 })
  },
  mid(layer) {
    plane(layer, (far) => {
      rock(far, [[196, 166], [204, 146], [226, 134], [256, 132], [286, 142], [324, 150], [324, 170]], WALL.slice(0, 7), { seed: 4, grain: 7, cap: 0.2 })
      lighthouse(far, 238, 138, 112)
    }, haze(hex('#ffe9cc'), 0.12))
    terrace(layer, 262, 340, 126, 16, MARBLE, 3)
    terrace(layer, 246, 340, 146, 16, MARBLE, 8)
    terrace(layer, -20, 74, 136, 14, MARBLE, 5)
    terrace(layer, -20, 96, 154, 14, MARBLE, 9)
    foliage(layer, [{ x: 268, y: 146, r: 9, flat: 0.6 }, { x: 12, y: 136, r: 10, flat: 0.6 }, { x: 80, y: 156, r: 7, flat: 0.6 }], LEAF, 'terrace', { sun: [-0.4, -0.7], density: 0.2 })
  },
  ground(layer) {
    const edge = (x: number) => 162 + ((x - 160) / 160) ** 2 * 4
    flagstones(layer, MARBLE.slice(1, 8), { top: 154, horizon: 122, seed: 12, scale: 1.45, bias: 0.5, edge: 0.34, flat: 0.62 }, (x, y) => y >= edge(x))
    layer.each((color, x, y) => {
      if (y - edge(x) < 1.4) return hex('#ffffff')
      if (y - edge(x) < 3) return MARBLE[2]!
      // Polished stone keeps the sky
      const wet = noise(x / 26, y / 6, 14)
      return wet > 0.62 ? mix(color, hex('#ffe9b0'), 0.42) : wet < 0.3 ? mix(color, hex('#a9b4e0'), 0.24) : undefined
    })
    // A brass sun let into the floor
    for (const [rx, ry, tone] of [[64, 15, 0.7], [58, 13.4, 0], [34, 7.8, 0.8], [31, 7, 0]] as const) layer.ellipse(160, 197, rx, ry, (x, y) => {
      if (!tone) return Math.hypot((x - 160) / 34, (y - 197) / 7.8) > 1 ? mix(MARBLE[6]!, hex('#ffe9b0'), 0.4) : pick(MARBLE, 0.74 - (x - 160) / 300)
      return pick(GOLD, tone - (x - 160) / 240)
    })
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2
      layer.line([[160 + Math.cos(angle) * 38, 197 + Math.sin(angle) * 8.8], [160 + Math.cos(angle) * 54, 197 + Math.sin(angle) * 12.4]], GOLD[i % 2 ? 2 : 3]!, i % 2 ? 1 : 2)
    }
    shadow(layer, 168, 200, 38, 6, SHADE, 0.3)
    shine(layer, hex('#fffbe0'), { rx: 88, ry: 20, amount: 0.3, seed: 2 })
    gather(SHADE, { sides: 0.44, foot: 0.34, from: 90 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      column(near, 14, 226, 26, 176)
      column(near, 306, 232, 26, 74)
      rock(near, [[-4, 240], [-4, 222], [30, 218], [48, 228], [58, 240]], WALL.slice(0, 7), { seed: 6, grain: 8 })
    }, (near) => near.rim(hex('#fff2c4'), SHADE, 0.3), gather(hex('#463c78'), { sides: 0.36, foot: 0.5, from: 96 }))
    foliage(layer, [{ x: 306, y: 150, r: 15, flat: 0.62 }, { x: 34, y: 224, r: 14, flat: 0.6 }, { x: 288, y: 234, r: 16, flat: 0.6 }], LEAF, 'near', { sun: [-0.5, -0.7], density: 0.19 })
    blades(layer, 286, 240, { count: 13, tall: 32, wide: 40, ramp: LEAF, seed: 3, lean: -4, thick: 2 })
    for (const [x, y] of [[300, 144], [312, 148], [294, 151], [30, 217], [42, 221], [282, 226], [296, 230], [272, 232]] as const) layer.sprite(['.ww.', 'wwow', '.wW.'], { w: hex('#ffffff'), W: hex('#e9d7e4'), o: GOLD[3]! }, x, y)
  },
  light(layer) {
    halo(layer, SUN[0], SUN[1], 78, hex('#ffcf70'), { power: 0.2 })
    for (const [to, w] of [[70, 9], [190, 14], [300, 10]] as const) ray(layer, [SUN[0], SUN[1]], [to, 236], [2, w * 2], hex('#ffd98a'), { power: 0.12, seed: to })
  },
}
