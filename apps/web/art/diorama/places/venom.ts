import { hex, type RGB } from '../../kit/color.ts'
import { strand } from '../../scenes/glade/strand.ts'
import { foliage } from '../../scenes/glade/foliage.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { dither, mix, pick, spread, type Ramp } from '../../scenes/kit/color.ts'
import { curve, type Layer } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { fog, ground, lit, rock, shadow, tuft } from '../../scenes/kit/nature.ts'
import { blades, gather, halo, plane, shine, still, type Painting } from '../kit.ts'

// The Croaking Shallows. Do not drink here. Do not lean on anything either.
const AIR = spread(12, '#1e1140', '#3b1d63', '#6a2f86', '#a4509c', '#dc83a4', '#ffc7a8')
const CAP = spread(8, '#3c1450', '#6e2274', '#a93c92', '#df66a4', '#ff9db4', '#ffd6cf')
const TEAL = spread(8, '#123552', '#1c5c6c', '#2f8f82', '#66c48e', '#b4ea9c', '#f0ffc8')
const STEM = spread(6, '#5b4474', '#8f709a', '#c4a3b6', '#ecd3cc', '#fff4e2')
const SLIME = spread(6, '#1a4a4a', '#2c8658', '#6ccb52', '#b8f05a', '#f2ffa8')
const MUD = spread(8, '#1c1236', '#30204e', '#4a3264', '#694a76', '#8d6a86', '#b99396')
const BARK = spread(9, '#160d2c', '#291a42', '#412c57', '#5f456c', '#866583', '#b48d98', '#e0bfae')
const REED = spread(6, '#1a1840', '#2c3560', '#3f6272', '#6a9a7c', '#b4d48a')
const NIGHT = hex('#120a2c')

function toadstool(layer: Layer, x: number, base: number, size: number, cap: Ramp, lean = 0, seed = 1) {
  const [w, h] = [size * 0.62, size * 0.36]
  const top = base - size
  const stem = curve([[x, base], [x + lean * 0.3, base - size * 0.4], [x + lean, top + h]], 10)
  layer.line(stem, STEM[0]!, (t) => size * (0.21 - t * 0.07) + 1)
  layer.line(stem, (px) => pick(STEM, 0.78 - (px - x - lean * 0.4) / size * 1.8), (t) => size * (0.21 - t * 0.07))
  const cx = x + lean
  // Gills below, dome above
  layer.ellipse(cx, top + h, w, h * 0.34, (px, py) => mix(cap[1]!, STEM[2]!, Math.round(((px - cx) / w) * 9 * (1 - (py - top - h) / h)) % 2 === 0 ? 0.42 : 0.2))
  layer.fill(cx - w, top - h * 0.3, cx + w, top + h, (px, py) => {
    const [u, v] = [(px - cx) / w, (py - top - h) / (h * 1.24)]
    if (u * u + v * v > 1 || v > -0.06 + (1 - u * u) * 0.12) return undefined
    const spot = Math.max(0, 1 - Math.hypot(((u + 5) * 2.6 + seed * 0.37) % 1 - 0.5, ((v + 5) * 2.9 + seed * 0.61) % 1 - 0.5) / 0.26)
    const tone = lit(u * 0.8, v * 0.9)
    return spot > 0.2 ? pick(STEM, 0.45 + tone * 0.55) : pick(cap, tone * 0.98 + (noise(px / 4, py / 3, seed) - 0.5) * 0.12)
  })
}

function bottle(layer: Layer, x: number, y: number, drop: number, glass: RGB, core: RGB) {
  layer.line([[x, y], [x, y + drop]], BARK[1]!)
  const top = Math.round(y + drop)
  layer.sprite(['.k.', '.g.', 'ggg', 'gcg', 'gcg', 'ggg'], { k: BARK[5]!, g: glass, c: core }, Math.round(x) - 1, top)
}

export const painting: Painting = {
  back(layer) {
    layer.fill(0, 0, 319, 172, (x, y) => dither(AIR, y / 158 + Math.exp(-Math.hypot((x - 146) / 90, (y - 112) / 44)) * 0.34 - 0.06, x, y))
    plane(layer, (far) => {
      for (const [x, base, size, lean] of [[44, 142, 92, 6], [118, 142, 58, -4], [186, 140, 74, 5], [262, 142, 108, -8], [306, 142, 66, 4]] as const) toadstool(far, x, base, size, CAP, lean, x)
    }, haze(hex('#c26a9e'), (_x, y) => 0.72 + y / 900))
    fog(layer, 132, 22, hex('#f0a8b4'), 4, 0.5)
    plane(layer, (far) => foliage(far, Array.from({ length: 17 }, (_, i) => ({ x: i * 20, y: 146 - noise(i, 2, 3) * 7, r: 10, flat: 0.6 })), BARK.slice(1, 6), 'hedge', { sun: [0, -0.8] }), haze(hex('#a4508c'), 0.36))
    layer.fill(0, 146, 319, 180, (x, y) => {
      const near = (y - 146) / 30
      const glow = Math.exp(-(((x - 146) / 60) ** 2)) * 0.4
      return dither(spread(7, '#24123f', '#48205f', '#85387e', '#d2708e', '#ffc09c'), 0.34 + glow - near * 0.3 + (noise(x / (8 + near * 22), y / 1.5, 9) - 0.5) * 0.4, x, y)
    })
  },
  mid(layer) {
    toadstool(layer, 262, 166, 104, CAP, -10, 3)
    toadstool(layer, 222, 164, 46, TEAL, -5, 7)
    toadstool(layer, 296, 170, 58, TEAL, 6, 11)
    // The bottle tree
    for (const [path, girth, seed] of [
      [[[60, 172], [54, 140], [66, 108], [62, 78], [78, 52]], [12, 7, 6, 5, 2], 3], [[[64, 106], [88, 88], [112, 84], [128, 70]], [5, 4, 3, 1.4], 4],
      [[[62, 84], [40, 62], [18, 58], [2, 44]], [5, 4, 3, 1.4], 5], [[[58, 166], [38, 172], [22, 180]], [6, 4, 2], 6], [[[62, 166], [80, 172], [96, 180]], [6, 4, 2], 7], [[[96, 86], [106, 72], [104, 58]], [3, 2, 1], 8],
    ] as const) strand(layer, { path, girth, seed, moss: 0.4, shade: 0.06 }, BARK, SLIME.slice(0, 4))
    for (const [x, y, drop, kind] of [[92, 89, 9, 0], [106, 87, 17, 1], [121, 78, 10, 2], [36, 64, 13, 1], [20, 61, 8, 0], [49, 72, 20, 2]] as const) bottle(layer, x, y, drop, [SLIME[3]!, TEAL[4]!, CAP[5]!][kind]!, hex('#fffbd0'))
    plane(layer, (near) => foliage(near, [{ x: 236, y: 168, r: 12, flat: 0.5 }, { x: 282, y: 170, r: 15, flat: 0.5 }, { x: 76, y: 174, r: 13, flat: 0.45 }], REED, 'feet', { sun: [-0.4, -0.7], density: 0.2 }))
  },
  ground(layer) {
    const edge = (x: number) => 164 + Math.sin(x / 33) * 3 + (noise(x / 14, 2, 5) - 0.5) * 6
    ground(layer, MUD, { top: 150, horizon: 120, seed: 36, scale: 1.1, bias: 0.54, edge: 0.3, flat: 0.66 }, (x, y) => y >= edge(x))
    layer.each((_, x, y) => (y - edge(x) < 1.3 ? hex('#e79ab0') : undefined))
    const pools = [{ x: 84, y: 206, rx: 44, ry: 9, seed: 5 }, { x: 246, y: 192, rx: 44, ry: 8, seed: 11 }, { x: 214, y: 226, rx: 30, ry: 6, seed: 17 }]
    for (const pool of pools) {
      shine(layer, SLIME[2]!, { x: pool.x, y: pool.y, rx: pool.rx * 1.6, ry: pool.ry * 1.9, amount: 0.34, seed: pool.seed })
      still(layer, { ...pool, water: SLIME, rim: MUD, sheen: SLIME[5]! })
      for (let i = 0; i < 7; i++) {
        const [x, y, r] = [pool.x + (noise(i, 1, pool.seed) - 0.5) * pool.rx * 1.3, pool.y + (noise(i, 2, pool.seed) - 0.4) * pool.ry, 1 + noise(i, 3, pool.seed) * 2]
        layer.ellipse(x, y, r, r * 0.7, SLIME[4]!)
        layer.dot(x - r * 0.4, y - r * 0.3, hex('#ffffff'))
      }
    }
    for (let i = 0; i < 34; i++) {
      const [x, y] = [noise(i, 1, 21) * 440 - 60, 172 + noise(i, 2, 21) * 64]
      if (Math.hypot((x - 160) / 48, (y - 196) / 13) > 1) tuft(layer, x, y, 4 + (y - 160) / 12, REED.slice(1), `v${i}`)
    }
    for (const [x, y, s] of [[116, 184, 8], [124, 187, 5], [204, 182, 7], [70, 224, 9]] as const) toadstool(layer, x, y, s * 1.6, s % 2 ? TEAL : CAP, 1, x)
    shadow(layer, 163, 199, 38, 7, NIGHT, 0.4)
    shine(layer, hex('#ffc0b0'), { rx: 66, ry: 15, amount: 0.36, seed: 2 })
    gather(NIGHT, { sides: 0.62, foot: 0.6, from: 86 })(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      rock(near, [[-4, 240], [-4, 214], [18, 206], [42, 216], [58, 240]], MUD.slice(0, 6), { seed: 8, grain: 8 })
      toadstool(near, 22, 240, 76, CAP, -4, 5)
      toadstool(near, 54, 242, 34, TEAL, 4, 9)
      toadstool(near, 300, 244, 58, TEAL, 6, 2)
    }, (near) => near.rim(hex('#ffb9c4'), NIGHT, 0.26), gather(NIGHT, { sides: 0.46, foot: 0.7, from: 90 }))
    blades(layer, 272, 240, { count: 14, tall: 52, wide: 40, ramp: REED, seed: 5, lean: -8, thick: 2.4 })
  },
  light(layer) {
    halo(layer, 246, 190, 58, hex('#8af04a'), { power: 0.3, flat: 0.34 })
    halo(layer, 84, 204, 58, hex('#8af04a'), { power: 0.3, flat: 0.34 })
  },
}
