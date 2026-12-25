import { hex } from '../../kit/color.ts'
import { lamp, post, rope } from '../../scenes/kit/built.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, spread, type Ramp } from '../../scenes/kit/color.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { fog, ground, pebbles, rock, shadow, stars, tuft } from '../../scenes/kit/nature.ts'
import { gather, halo, plane, shine, type Painting } from '../kit.ts'

// The Upright Fleet. Forty ships, all standing, nobody aboard
const LINE = 138
const MOON: Point = [196, 74]
const SKY = spread(14, '#060820', '#0d1236', '#1a2354', '#33437c', '#5f76a2', '#a5bcc2')
const SEA = spread(8, '#0a0e2c', '#141d4a', '#26366e', '#4a6494', '#86a5b8', '#dfe9d2')
const HULL = spread(6, '#0b0c26', '#161739', '#252850', '#3b426e', '#5f6b92')
const SAND = spread(8, '#11143a', '#1e2350', '#303a6a', '#495682', '#6c7c9c', '#9fb0ba')
const WOOD = spread(6, '#120f2c', '#241e44', '#3b325a', '#5a5072', '#857d92', '#b9b6b4')
const PALE = hex('#eef2d8')
const NIGHT = hex('#070822')

function ship(layer: Layer, x: number, base: number, size: number, lean: number, ramp: Ramp, seed: number) {
  const at = (u: number, v: number): Point => [x + u * size + (v * lean * size) / 10, base - v * size]
  layer.poly(curve([at(-0.42, 0.02), at(-0.5, 0.2), at(-0.2, 0.13), at(0.24, 0.14), at(0.56, 0.28), at(0.4, 0.02)], 6), (px, py) => pick(ramp, 0.3 + ((py - base) / size) * 0.5 + (Math.round(py) % 3 === 0 ? 0.14 : 0) + (px - x) / size * 0.3))
  const mast = (u: number, tall: number, yards: number) => {
    layer.line([at(u, 0.12), at(u, tall)], ramp[0]!, Math.max(1, size / 30))
    for (let i = 0; i < yards; i++) {
      const v = tall * (0.94 - i * 0.24)
      const w = 0.13 + i * 0.05
      layer.line([at(u - w, v - 0.01), at(u + w, v + 0.01)], ramp[0]!, Math.max(1, size / 44))
      // Rags of old sail
      if (noise(i, u * 9, seed) > 0.4) for (let d = -w; d < w; d += 1 / size) {
        const long = (0.05 + noise(d * 26 + 9, i, seed) * 0.17) * (noise(d * 9 + 4, i + 3, seed) > 0.42 ? 1 : 0.2)
        for (let s = 0; s < long; s += 1 / size) layer.dot(...at(u + d, v - s), ramp[noise(d * 30, s * 20, seed) > 0.6 ? 2 : 1]!)
      }
    }
    for (const side of [-0.36, 0.34]) layer.line([at(u, tall * 0.94), at(u + side, 0.16)], ramp[0]!)
  }
  mast(-0.16, 0.98, 3)
  mast(0.2, 0.82, 2)
  layer.line([at(0.5, 0.24), at(0.78, 0.38)], ramp[0]!, Math.max(1, size / 40))
}

function rib(layer: Layer, x: number, base: number, height: number, bend: number) {
  const path = curve([[x, base], [x - bend * 0.5, base - height * 0.4], [x - bend * 0.2, base - height * 0.8], [x + bend * 0.5, base - height]], 14)
  layer.line(path, WOOD[0]!, (t) => 8 - t * 4)
  layer.line(path.map(([px, py]): Point => [px + 1, py]), WOOD[2]!, (t) => 5 - t * 3)
  layer.line(path.map(([px, py]): Point => [px + 2, py - 0.5]), WOOD[4]!, 1)
}

export const painting: Painting = {
  back(layer) {
    layer.fill(0, 0, 319, LINE, (x, y) => dither(SKY, y / 170 + Math.max(0, 1 - Math.hypot(x - MOON[0], (y - MOON[1]) * 1.1) / 110) ** 1.6 * 0.62, x, y))
    stars(layer, 110, 110, [hex('#33437c'), hex('#7f96b8'), hex('#eef2d8')], 'fleet')
    layer.ellipse(MOON[0], MOON[1], 31, 31, (x, y) => {
      const sea = noise(x / 11, y / 9, 5) * 0.7 + noise(x / 4, y / 4, 8) * 0.3
      return mix(PALE, hex('#a9bcbc'), sea > 0.6 ? 0.6 : sea > 0.5 ? 0.28 : 0)
    })
    for (const [y, color, amount, seed] of [[62, '#7a90b4', 0.5, 4], [92, '#8ea4be', 0.6, 9]] as const) layer.fill(0, y - 5, 319, y + 5, (x, py) => (noise(x / 40, py / 3, seed) - Math.abs(py - y) / 12 > 0.42 ? mix(layer.color(x, py), hex(color), amount) : undefined))
    plane(layer, (far) => {
      for (const [x, size, lean] of [[16, 44, 0.5], [62, 38, -0.6], [112, 34, 0.4], [150, 40, -0.3], [246, 38, 0.6], [292, 46, -0.4]] as const) ship(far, x, LINE + 1, size, lean, HULL.slice(1), x)
    }, haze(hex('#6f86ae'), 0.46))
    plane(layer, (far) => {
      ship(far, 218, LINE + 2, 84, -0.7, HULL, 7)
      ship(far, 86, LINE + 2, 66, 0.8, HULL, 12)
    }, haze(hex('#4a5f92'), 0.26))
    // The sea has not moved for eleven days
    const above = layer.data.slice()
    layer.fill(0, LINE + 1, 319, 178, (x, y) => {
      const deep = (y - LINE) / 40
      const shift = Math.round((noise(x / 12, y / 1.4, 6) - 0.5) * (1 + deep * 5))
      const i = ((LINE * 2 - y) * 320 + Math.min(319, Math.max(0, x + shift))) * 4
      return mix([above[i]!, above[i + 1]!, above[i + 2]!], pick(SEA, 0.4 - deep * 0.34), 0.34 + deep * 0.24)
    })
    layer.fill(150, LINE + 2, 250, 178, (x, y) => {
      const near = (y - LINE) / 40
      const edge = 8 + near * 15
      const inside = 1 - Math.abs(x - MOON[0] + (noise(y / 2, 1, 4) - 0.5) * 8) / edge
      return inside > 0 && noise(x / (5 + near * 8), y * 0.8, 3) + inside * 0.4 > 0.72 ? mix(layer.color(x, y), PALE, bayer(x, y) < inside + 0.3 ? 0.8 : 0.4) : undefined
    })
    fog(layer, LINE + 1, 13, hex('#8aa0bc'), 7, 0.5)
  },
  mid(layer) {
    // A boardwalk with one lamp that somebody still lights
    for (const [x, top, foot] of [[6, 142, 182], [32, 143, 178], [58, 144, 174], [82, 145, 171]] as const) post(layer, x, top, foot, WOOD, 4)
    layer.poly([[-2, 140], [96, 143], [96, 148], [-2, 149]], (x, y) => pick(WOOD, (y > 145 ? 0.2 : 0.66) - (Math.floor(x) % 8 === 0 ? 0.24 : 0) + (noise(x / 3, y, 4) - 0.5) * 0.2))
    lamp(layer, 84, 143, 44, { iron: hex('#0c0b22'), glass: hex('#ffab47'), core: hex('#fff4c2') }, 8)
    rope(layer, [32, 134], [58, 135], 4, WOOD[3]!)
    rope(layer, [6, 133], [32, 134], 4, WOOD[3]!)
    for (const x of [6, 32, 58]) post(layer, x + 1, 131, 142, WOOD, 2)
    plane(layer, (near) => ship(near, 292, 172, 118, 1, HULL, 21), (near) => near.rim(hex('#6f86ae'), NIGHT, 0.3))
    for (let x = 236; x < 320; x++) if (noise(x / 6, 1, 5) > 0.4) layer.rect(x, 171 + Math.round(noise(x / 9, 4, 5) * 2), 2, 1, hex('#6f86ae'))
  },
  ground(layer) {
    const edge = (x: number) => 170 + Math.sin(x / 42 + 2) * 3 + (noise(x / 13, 2, 6) - 0.5) * 5
    ground(layer, SAND, { top: 158, horizon: 128, seed: 44, scale: 1.1, bias: 0.5, edge: 0.3, flat: 0.6 }, (x, y) => y >= edge(x))
    layer.each((color, x, y) => {
      const deep = y - edge(x)
      if (deep < 1.2) return hex('#c4d2cc')
      return deep < 5 ? mix(color, SEA[1]!, 0.5) : undefined
    })
    // Moonlight on wet sand
    shine(layer, hex('#a9c0c8'), { x: 186, y: 186, rx: 66, ry: 16, amount: 0.62, seed: 5, ragged: 0.6 })
    shine(layer, hex('#ffb35c'), { x: 88, y: 188, rx: 46, ry: 12, amount: 0.5, seed: 9 })
    pebbles(layer, 42, 176, [SAND[0]!, SAND[4]!, SAND[6]!, SAND[7]!], 'fleet', (x, y) => Math.hypot((x - 160) / 46, (y - 197) / 13) > 1)
    for (const [x, y, s] of [[112, 184, 7], [216, 190, 8], [74, 212, 10], [236, 218, 10]] as const) tuft(layer, x, y, s, SAND.slice(1), `d${x}`, 2)
    // An anchor nobody came back for
    layer.line([[226, 208], [246, 200]], WOOD[1]!, 3)
    layer.line(curve([[236, 214], [249, 209], [251, 196], [246, 190]], 8), WOOD[1]!, 3)
    layer.line([[226, 207], [246, 199]], WOOD[4]!)
    shadow(layer, 157, 199, 38, 7, NIGHT, 0.42)
    gather(NIGHT, { sides: 0.66, foot: 0.62, from: 80 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      rock(near, [[-4, 240], [-4, 222], [20, 214], [48, 224], [62, 240]], SAND.slice(0, 6), { seed: 8, grain: 8 })
      for (const [x, tall, bend] of [[12, 104, -30], [40, 74, -26], [64, 44, -20]] as const) rib(near, x, 238, tall, bend)
      for (const [x, tall, bend] of [[312, 84, 28], [286, 52, 22]] as const) rib(near, x, 240, tall, bend)
    }, gather(NIGHT, { sides: 0.3, foot: 0.7, from: 100 }))
    layer.line(curve([[24, 146], [34, 176], [48, 176]], 8), WOOD[3]!)
  },
  light(layer) {
    halo(layer, MOON[0], MOON[1], 74, hex('#7f9fd0'), { power: 0.26 })
  },
}
