import { hex } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { house } from '../../scenes/kit/built.ts'
import { noise, random } from '../../scenes/kit/chance.ts'
import { bayer, mix, pick, spread, type Ramp } from '../../scenes/kit/color.ts'
import type { Layer, Point } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { ground, lumps, ridge, rock, shadow, sky, stars } from '../../scenes/kit/nature.ts'
import { gather, halo, plane, shine, still, type Painting } from '../kit.ts'

// The Frost Shelf at the hour when the green light comes
const SKY = spread(14, '#0a1238', '#122455', '#1d3f78', '#336a9c', '#639fbc', '#a9d2d4')
const SNOW = spread(9, '#3f5f9c', '#5f86ba', '#8db4d6', '#bcdcec', '#e4f4f8', '#ffffff')
const PEAK = spread(7, '#28407c', '#3f629c', '#6a94be', '#a7cbdf', '#e6f5f6')
const ICE = spread(7, '#1f5a94', '#3a8cba', '#6cc0d6', '#a9e6e6', '#e0fbf2', '#ffffff')
const PINE = spread(6, '#10264a', '#183a5c', '#24536a', '#3c7478', '#6fa394')
const WATER = spread(6, '#16407a', '#2a6ea2', '#58abc4', '#a3e0da', '#e6fbec')
const NIGHT = hex('#0e1c4a')
const GREEN = hex('#5ff0b0')

const curtain = (x: number, at: number, seed: number) => at + Math.sin(x / 38 + seed) * 13 + Math.sin(x / 15 + seed * 2) * 4

function aurora(layer: Layer) {
  const veils = [[58, 46, GREEN, 1], [36, 34, hex('#58c8f0'), 4], [70, 34, hex('#b98cf0'), 7]] as const
  for (const [foot, tall, color, seed] of veils) layer.fill(0, 0, 319, 100, (x, y) => {
    const up = (curtain(x, foot, seed) - y) / tall
    if (up < 0 || up > 1) return undefined
    const fold = noise(x / 5, 2, seed) * 0.55 + noise(x / 26, 5, seed) * 0.6
    const power = Math.min(1, up * 5) * (1 - up) ** 1.4 * fold * (color === GREEN ? 1.15 : 0.9)
    const step = Math.floor(power * 6 + (bayer(x, y) - 0.5) * 0.7 + 0.5) / 6
    return step > 0 ? mix(layer.color(x, y), color, Math.min(0.72, step * 0.9)) : undefined
  })
}

function pine(layer: Layer, x: number, base: number, tall: number, seed: number) {
  const next = random(`pine${seed}`)
  layer.rect(x - 1, base - 4, 2, 5, PINE[0]!)
  for (let y = 0; y < tall; y++) {
    const v = y / tall
    const tier = (v * 6) % 1
    const half = (0.6 + v * tall * 0.26) * (0.5 + tier * 0.6)
    for (let dx = -Math.round(half); dx <= Math.round(half); dx++) {
      const u = dx / (half + 0.5)
      const snowy = tier < 0.42 - Math.abs(u) * 0.12 && u < 0.6
      layer.dot(x + dx, base - 3 - tall + y, snowy ? pick(SNOW, 0.72 - u * 0.26 + (next() - 0.5) * 0.12) : pick(PINE, 0.5 - u * 0.36 + (next() - 0.5) * 0.2))
    }
  }
}

// Pillars of ice, clear at the rim and deep inside
function pillar(layer: Layer, x: number, base: number, width: number, height: number, lean: number, seed: number) {
  const at = (u: number, v: number): Point => [x + u * width * 0.5 * (1 - v * 0.56) + lean * v, base - v * height]
  const facet = (a: Point, b: Point, c: Point, d: Point, tone: number) => layer.poly([a, b, c, d], (px, py) => pick(ICE, tone + (noise((px + py) / 5, (px - py) / 16, seed) - 0.5) * 0.24 + ((base - py) / height) * 0.16))
  facet(at(-1, 0), at(-1, 0.8), at(-0.3, 1), at(-0.36, 0), 0.62)
  facet(at(-0.36, 0), at(-0.3, 1), at(0.4, 0.9), at(0.36, 0), 0.34)
  facet(at(0.36, 0), at(0.4, 0.9), at(1, 0.68), at(1, 0), 0.12)
  layer.line([at(-0.36, 0), at(-0.3, 1)], ICE[6]!)
  layer.line([at(-1, 0.8), at(-0.3, 1), at(0.4, 0.9)], ICE[6]!)
}

const drift = (layer: Layer, x: number, y: number, wide: number, high: number, ramp: Ramp, seed: number) =>
  lumps(layer, [{ x, y, r: wide, flat: high / wide }, { x: x - wide * 0.5, y: y + high * 0.2, r: wide * 0.6, flat: high / wide }], ramp, { seed, grain: 6, rough: 0.08 })

export const painting: Painting = {
  back(layer) {
    sky(layer, 146, SKY, { x: 196, width: 90, pull: 0.12 })
    stars(layer, 96, 120, [hex('#3f6fa6'), hex('#8fc4dc'), hex('#ffffff')], 'shelf')
    aurora(layer)
    plane(layer, (far) => ridge(far, [[-4, 150], [20, 112], [44, 88], [62, 104], [84, 96], [112, 124], [140, 112], [164, 130], [190, 122], [214, 96], [240, 74], [262, 98], [284, 88], [324, 120]], 160, PEAK, { seed: 4, grain: 7, rough: 0.34 }), haze(hex('#6fb0c8'), 0.3))
    plane(layer, (far) => ridge(far, [[-4, 140], [30, 128], [70, 138], [120, 146], [180, 144], [230, 134], [280, 126], [324, 136]], 170, SNOW.slice(0, 7), { seed: 9, grain: 6, rough: 0.16 }), haze(hex('#8cc4d6'), 0.2))
    plane(layer, (far) => {
      for (const [x, y, t] of [[132, 146, 17], [142, 147, 22], [152, 147, 15], [176, 147, 19], [186, 147, 13], [118, 146, 13]] as const) pine(far, x, y, t, x)
    }, haze(hex('#6aa6c0'), 0.36))
  },
  mid(layer) {
    // The Windbreak, somebody has the stove on
    house(layer, { x: 66, base: 160, width: 44, height: 20, walls: spread(6, '#33294e', '#54405e', '#7c5f6a', '#aa8676', '#d6b18e'), tiles: SNOW.slice(3), windows: { frame: hex('#2a1f42'), pane: hex('#ffa742'), bright: hex('#ffe9a0') }, seed: 'windbreak', door: hex('#3a2a4c') })
    layer.rect(96, 118, 5, 13, PINE[1]!)
    layer.rect(95, 116, 7, 3, SNOW[8]!)
    for (const [x, y, t] of [[52, 162, 42], [34, 166, 58], [16, 164, 46], [120, 161, 26]] as const) pine(layer, x, y, t, x)
    for (const [x, base, w, h, lean] of [[232, 162, 22, 62, 4], [258, 166, 28, 92, 8], [282, 168, 24, 70, 12], [214, 164, 12, 30, -3], [304, 170, 26, 54, 14]] as const) pillar(layer, x, base, w, h, lean, x)
    drift(layer, 250, 170, 52, 9, SNOW, 3)
    drift(layer, 60, 170, 60, 8, SNOW, 6)
  },
  ground(layer) {
    const edge = (x: number) => 158 + Math.sin(x / 46 + 2) * 3 + (noise(x / 20, 2, 7) - 0.5) * 3
    ground(layer, SNOW.slice(2), { top: 148, horizon: 116, seed: 27, scale: 1.7, stretch: 1.5, bias: 0.62, edge: 0.4, flat: 0.5 }, (x, y) => y >= edge(x))
    still(layer, { x: 214, y: 204, rx: 62, ry: 12, seed: 6, water: WATER, rim: SNOW, sheen: hex('#d6fff0') })
    // Wind has combed the snow
    layer.each((color, x, y) => {
      const row = 90 / (y - 112)
      const comb = noise((x + y * 2) * row * 0.022 + 30, row * 8, 5)
      return comb > 0.74 && y > 166 ? mix(color, SNOW[8]!, 0.5) : undefined
    })
    // Small round tracks lead here from the hut
    for (let i = 0; i < 9; i++) {
      const [x, y] = [94 + i * 6.4 + (i % 2) * 3, 170 + i * 2.6 + (i % 2) * 2]
      layer.ellipse(x, y, 1.6 + i * 0.12, 1, SNOW[2]!)
    }
    shadow(layer, 164, 199, 36, 6, SNOW[0]!, 0.3)
    shine(layer, hex('#eafff4'), { rx: 70, ry: 15, amount: 0.5, seed: 5 })
    shine(layer, hex('#ffcf8a'), { x: 96, y: 168, rx: 34, ry: 9, amount: 0.62, seed: 2 })
    gather(NIGHT, { sides: 0.5, foot: 0.42, from: 86 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      drift(near, 10, 238, 66, 38, SNOW, 11)
      drift(near, 312, 240, 62, 34, SNOW, 14)
      rock(near, [[2, 212], [8, 186], [20, 176], [34, 186], [40, 212]], spread(6, '#1a2a58', '#2c4676', '#4c6c96', '#7f9fba'), { seed: 3, grain: 7 })
      drift(near, 20, 184, 15, 7, SNOW, 2)
      for (const [x, base, w, h, lean] of [[296, 224, 16, 44, 6], [280, 226, 12, 28, -4], [312, 228, 18, 62, 10]] as const) pillar(near, x, base, w, h, lean, x)
      drift(near, 298, 230, 30, 8, SNOW, 4)
    }, gather(NIGHT, { sides: 0.42, foot: 0.62, from: 92 }))
    // Frosted stalks
    for (const [x, high, way] of [[50, 34, 5], [58, 26, 8], [44, 24, -4], [262, 26, -6]] as const) for (let s = 0; s < high; s++) {
      const [px, py] = [x + way * (s / high) ** 2, 226 - s]
      layer.dot(px, py, pick(PINE, 0.5 + clamp(s / high) * 0.4))
      if (s % 6 === 3 && s > 8) layer.rect(px + (s % 12 === 3 ? 1 : -3), py - 1, 3, 1, SNOW[7]!)
    }
  },
  light(layer) {
    halo(layer, 210, 200, 60, hex('#58e0a8'), { power: 0.2, flat: 0.24 })
    halo(layer, 160, 52, 120, hex('#38b088'), { power: 0.16, flat: 0.5 })
  },
}
