import { hex } from '../../kit/color.ts'
import { foliage } from '../../scenes/glade/foliage.ts'
import { strand } from '../../scenes/glade/strand.ts'
import { noise, random } from '../../scenes/kit/chance.ts'
import { dither, mix, pick, spread } from '../../scenes/kit/color.ts'
import type { Layer, Point } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { fern, ground, rock, shadow, tuft } from '../../scenes/kit/nature.ts'
import { blades, gather, halo, plane, ray, shine, still, type Painting } from '../kit.ts'

// The Drowned Orchard, where the old trees still flower
const LINE = 134
const AIR = spread(11, '#1f6a5a', '#3f9468', '#7dbf74', '#c3dd88', '#f4f2b0', '#fffbd8')
const LEAF = spread(8, '#0c3340', '#134a48', '#1e6550', '#358455', '#5fa85a', '#98cb68', '#d8ec92')
const BARK = spread(9, '#1c1a34', '#2f2742', '#4a3850', '#6d5058', '#946d5f', '#bf9370', '#e6c391', '#fdeabb')
const MOSS = spread(9, '#174a48', '#1f5f4f', '#317a53', '#50985a', '#7bb663', '#aed077', '#deeb9c')
const PETAL = spread(6, '#a83a6c', '#d85f8a', '#f48eab', '#ffbccb', '#ffe2e4', '#fffaf2')
const WATER = spread(6, '#174f55', '#25746a', '#4fa283', '#9ccf98', '#e6f3b8')
const SUN = hex('#fff3b0')
const SHADE = hex('#0a2434')

// Sprays of flowers along the outer twigs, never a round ball
function blossom(layer: Layer, from: Point, to: Point, count: number, seed: string) {
  const next = random(seed)
  for (let i = 0; i < count; i++) {
    const t = next()
    const [x, y] = [from[0] + (to[0] - from[0]) * t + (next() - 0.5) * 22, from[1] + (to[1] - from[1]) * t + (next() - 0.36) * 20]
    const tone = 0.3 + next() * 0.6
    const wide = next() > 0.45
    layer.rect(x, y, wide ? 3 : 2, 2, pick(PETAL, tone))
    layer.rect(x, y - 1, wide ? 2 : 1, 1, pick(PETAL, tone + 0.2))
    if (tone > 0.66) layer.dot(x + 1, y, PETAL[5]!)
    if (next() > 0.8) layer.dot(x + 3, y + 3, pick(PETAL, tone))
  }
}

function flower(layer: Layer, x: number, y: number, r: number, turn: number) {
  for (let i = 0; i < 5; i++) {
    const angle = turn + (i / 5) * Math.PI * 2
    const [px, py] = [x + Math.cos(angle) * r * 0.62, y + Math.sin(angle) * r * 0.5]
    layer.ellipse(px, py, r * 0.52, r * 0.44, (qx, qy) => pick(PETAL, 0.56 - Math.sin(angle) * 0.22 + (Math.hypot(qx - x, qy - y) / r) * 0.26))
  }
  layer.ellipse(x, y, r * 0.24, r * 0.2, hex('#ffd35c'))
  layer.dot(x - 1, y - 1, hex('#fff6c0'))
}

const lily = (layer: Layer, x: number, y: number, r: number) =>
  layer.ellipse(x, y, r, r * 0.36, (px, py) => (px > x && Math.abs(py - y) < (px - x) * 0.24 ? undefined : pick(LEAF, 0.76 - (py - y) * 0.1)))

export const painting: Painting = {
  back(layer) {
    layer.fill(0, 0, 319, 239, (x, y) => dither(AIR, 0.98 - Math.hypot((x - 178) / 210, (y - 74) / 118) + (noise(x / 30, y / 20, 3) - 0.5) * 0.1, x, y))
    // Trunks fading into the light
    for (const [depth, count, seed] of [[0.72, 13, 2], [0.5, 8, 9]] as const) plane(layer, (far) => {
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * (320 / count) + (noise(i, 1, seed) - 0.5) * 20
        const w = (1 - depth) * 9 + noise(i, 2, seed) * 3
        if (Math.abs(x - 178) < 24) continue
        strand(far, { path: [[x, LINE + 6], [x + 3, 90], [x - 4 + noise(i, 3, seed) * 12, 20]], girth: [w * 1.5, w, w * 0.8], seed: i + seed, shade: 0.1 }, BARK.slice(0, 6), MOSS)
      }
      foliage(far, Array.from({ length: 12 }, (_, i) => ({ x: i * 29, y: 12 + noise(i, 5, seed) * 30 + ((i * 29 - 178) / 178) ** 2 * 18, r: 26, flat: 0.7 })), LEAF, `crown${seed}`, { sun: [0.3, 0.7] })
      foliage(far, Array.from({ length: 16 }, (_, i) => ({ x: i * 22, y: LINE + 4 - noise(i, 6, seed) * 10, r: 12, flat: 0.7 })), LEAF, `shrub${seed}`, { sun: [0.2, -0.7] })
    }, haze(hex('#dbeaa2'), (_x, y) => depth - (y / 240) * 0.16))
    layer.fill(0, LINE, 319, 170, (x, y) => {
      const near = (y - LINE) / 34
      const sky = Math.exp(-(((x - 178) / 60) ** 2)) * 0.6
      return dither(WATER, 0.3 + sky - near * 0.24 + (noise(x / (9 + near * 20), y / 1.5, 7) - 0.5) * 0.4, x, y)
    })
  },
  mid(layer) {
    plane(layer, (far) => {
      strand(far, { path: [[268, 156], [262, 118], [274, 84], [256, 50]], girth: [15, 9, 8, 6], seed: 5, moss: 0.6 }, BARK, MOSS)
      strand(far, { path: [[270, 92], [292, 66], [326, 54]], girth: [7, 5, 3], seed: 6 }, BARK, MOSS)
      foliage(far, [{ x: 236, y: 38, r: 26 }, { x: 272, y: 24, r: 34 }, { x: 312, y: 40, r: 30 }], LEAF, 'right', { sun: [-0.6, 0.4] })
      blossom(far, [214, 46], [306, 58], 90, 'rb')
    }, haze(hex('#a8cf8a'), 0.24))
    // The oldest one, leaning over the water
    const at = (x: number, y: number): Point => [x, y]
    for (const [path, girth, seed] of [
      [[at(40, 166), at(16, 172), at(-10, 180)], [9, 6, 3], 14], [[at(66, 166), at(88, 170), at(112, 176)], [9, 6, 2], 15], [[at(54, 168), at(62, 180), at(80, 186)], [8, 5, 2], 16],
      [[at(52, 176), at(48, 134), at(62, 92), at(84, 52), at(118, 28)], [22, 15, 13, 10, 6], 11], [[at(62, 94), at(34, 62), at(0, 46)], [10, 7, 5], 12], [[at(82, 54), at(76, 28), at(60, 0)], [7, 5, 3], 13],
    ] as const) strand(layer, { path, girth, seed, moss: 0.72 }, BARK, MOSS)
    layer.ellipse(50, 128, 4, 7, BARK[0]!)
    layer.ellipse(51, 129, 3, 5, SHADE)
    foliage(layer, [{ x: 8, y: 34, r: 34 }, { x: 52, y: 6, r: 38 }, { x: 94, y: 10, r: 32 }, { x: 126, y: 6, r: 24 }, { x: 142, y: 0, r: 14 }], LEAF.slice(0, 7), 'old', { sun: [0.6, 0.6] })
    blossom(layer, [0, 58], [70, 42], 80, 'ob')
    blossom(layer, [70, 42], [138, 24], 100, 'oc')
    for (const [x, y, r] of [[206, 146, 9], [226, 151, 12], [190, 153, 6], [150, 146, 6]] as const) lily(layer, x, y, r)
    flower(layer, 228, 146, 6, 0.3)
  },
  ground(layer) {
    const bank = (x: number) => 158 + Math.sin(x / 40 + 1) * 3 + (noise(x / 13, 2, 8) - 0.5) * 6 - Math.max(0, 60 - x) / 6
    ground(layer, MOSS, { top: 146, horizon: 118, seed: 41, scale: 1.1, bias: 0.46, edge: 0.4, flat: 0.62 }, (x, y) => y >= bank(x))
    layer.each((color, x, y) => {
      const deep = y - bank(x)
      return deep < 1.4 ? MOSS.at(-1)! : deep < 4 && noise(x / 2, y, 5) > 0.5 ? mix(color, SHADE, 0.3) : undefined
    })
    still(layer, { x: 252, y: 210, rx: 40, ry: 8, seed: 21, water: WATER, rim: MOSS, sheen: hex('#fdffdc') })
    shine(layer, SUN, { rx: 82, ry: 20, amount: 0.56, seed: 6, steps: 4 })
    const next = random('orchard')
    for (let i = 0; i < 90; i++) {
      const [x, y] = [next() * 320, 162 + next() ** 1.2 * 76]
      if (Math.hypot((x - 160) / 52, (y - 196) / 13) < 1 || Math.hypot((x - 252) / 46, (y - 210) / 12) < 1 || y < bank(x) + 3) continue
      if (i % 4) tuft(layer, x, y, 3 + (y - 150) / 13, Math.abs(x - 160) < 84 ? MOSS.slice(3) : MOSS.slice(1, 7), `t${i}`, (next() - 0.5) * 3)
      else flower(layer, x, y, 2 + (y - 150) / 34, next() * 3)
    }
    // Fallen petals
    for (let i = 0; i < 70; i++) {
      const [x, y] = [next() * 320, 162 + next() * 74]
      if (layer.has(Math.round(x), Math.round(y))) layer.rect(x, y, y > 196 ? 2 : 1, 1, PETAL[2 + Math.floor(next() * 3)]!)
    }
    shadow(layer, 162, 199, 34, 6, MOSS[0]!, 0.3)
    gather(SHADE, { sides: 0.52, foot: 0.5, from: 88 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      rock(near, [[-4, 240], [-4, 200], [14, 192], [34, 200], [48, 220], [56, 240]], spread(6, '#26415a', '#3c5f6c', '#638a82', '#9ab89a', '#dbe3b4'), { seed: 6, grain: 7 })
      foliage(near, [{ x: 10, y: 196, r: 13, flat: 0.5 }, { x: 34, y: 206, r: 11, flat: 0.5 }], MOSS.slice(0, 7), 'cap', { sun: [0.3, -0.8] })
      fern(near, 40, 238, 40, LEAF, 'f1')
      fern(near, 12, 206, 30, LEAF.slice(0, 7), 'f2')
      fern(near, 300, 240, 46, LEAF, 'f3')
    }, gather(SHADE, { sides: 0.5, foot: 0.7, from: 92 }))
    blades(layer, 268, 240, { count: 9, tall: 40, wide: 26, ramp: LEAF.slice(0, 6), seed: 8, lean: -6, thick: 2.4 })
    for (const [x, y, r, turn] of [[292, 200, 9, 0.2], [312, 214, 8, 1], [274, 216, 7, 0.7], [54, 212, 7, 0.4], [68, 226, 6, 1.2]] as const) {
      layer.line([[x, y], [x + (x > 160 ? 5 : -5), y + 26]], LEAF[2]!, 2)
      flower(layer, x, y, r, turn)
    }
  },
  light(layer) {
    for (const [x, w, power] of [[150, 9, 0.22], [186, 16, 0.26], [228, 7, 0.18]] as const) ray(layer, [x + 34, -30], [x - 42, 212], [w * 0.7, w * 2], hex('#f6f0a0'), { power, seed: x })
    halo(layer, 178, 78, 60, hex('#fff0a0'), { power: 0.24 })
  },
}
