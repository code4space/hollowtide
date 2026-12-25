import { hex, type RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { dither, mix, pick, spread, type Ramp } from '../../scenes/kit/color.ts'
import { curve, type Layer, type Point } from '../../scenes/kit/layer.ts'
import { haze } from '../../scenes/kit/light.ts'
import { flagstones, lit, lumps, pebbles, ridge, rock, shadow } from '../../scenes/kit/nature.ts'
import { blades, gather, plane, shine, still, type Painting } from '../kit.ts'

// The Lightning Mast, a minute before the storm
const SKY = spread(12, '#0d1034', '#1c1c55', '#3a2f7c', '#6a4a9c', '#a96fae', '#f0a7a0')
const CLOUD = spread(8, '#14143c', '#25235c', '#423a84', '#6f5aa8', '#a98cc6', '#e6c6d6', '#fff3cf')
const COPPER = spread(7, '#3a1f34', '#6e3638', '#ab5a3c', '#e08b4a', '#ffc277', '#fff0c2')
const SLATE = spread(8, '#15163a', '#252a56', '#3b4474', '#586590', '#808fae', '#b4c0cc')
const GLASS = spread(5, '#1f6a78', '#3fa89c', '#8fe0bc', '#e6fbd6')
const WATER = spread(6, '#171a48', '#2c3170', '#54509a', '#9a7dbb', '#f3c3b0')
const NIGHT = hex('#0b0c2a')
const BULB = hex('#ffd35c')

// Anvil heads: many small swellings, a torn dark foot
function thunderhead(layer: Layer, x: number, base: number, width: number, height: number, ramp: Ramp, seed: number) {
  const balls = Array.from({ length: Math.round(width / 3.4) }, (_, i) => {
    const u = noise(i * 1.7, 1, seed) * 1.5 - 0.25
    const crown = Math.max(0, Math.sin(Math.min(1, Math.max(0, u)) * Math.PI)) ** 0.7
    const up = noise(i * 2.3, 6, seed) * crown
    return { x: x + (u - 0.5) * width, y: base - up * height, r: (0.1 + noise(i * 3.1, 9, seed) * 0.17) * height * (1.1 - up * 0.45) }
  })
  plane(layer, (cloud) => {
    lumps(cloud, balls, ramp, { seed, grain: 3.4, rough: 0.12, lean: 0.55 })
    cloud.each((color, px, py) => {
      if (py > base - 3 + noise(px / 13, 2, seed) * 8) cloud.set(px, py, [0, 0, 0], 0)
      return py > base - 14 ? mix(color, ramp[0]!, Math.min(0.5, (py - base + 14) / 22)) : undefined
    })
  })
}

// Copper wound round a core, seen from the side
function coil(layer: Layer, x: number, base: number, width: number, height: number) {
  layer.fill(x - width / 2, base - height, x + width / 2, base - 1, (px, py) => {
    const u = ((px - x) / width) * 2
    if (Math.abs(u) > 1) return undefined
    const turn = (py - base + height + u * 1.4) / 3
    return pick(COPPER, lit(clamp(u * 0.92, -0.95, 0.95), -0.1) - ((turn % 1) + 1) % 1 * 0.4 + 0.16)
  })
}
function insulator(layer: Layer, x: number, y: number) {
  for (const [dy, w] of [[0, 5], [2, 7], [4, 5]] as const) layer.rect(x - (w - 1) / 2, y + dy, w, 2, (px) => pick(GLASS, 0.85 - (px - x + w / 2) / w * 0.6))
}

function mast(layer: Layer, x: number, base: number, height: number, iron: Ramp) {
  const half = (v: number) => 11 * (1 - v * 0.78)
  const at = (u: number, v: number): Point => [x + u * half(v), base - v * height]
  for (let i = 0; i < 6; i++) {
    const [a, b] = [i / 6, (i + 1) / 6]
    layer.line([at(-1, a), at(1, b)], iron[1]!)
    layer.line([at(1, a), at(-1, b)], iron[2]!)
    layer.line([at(-1, b), at(1, b)], iron[3]!)
  }
  layer.line([at(-1, 0), at(-1, 1)], iron[4]!, 2)
  layer.line([at(1, 0), at(1, 1)], iron[1]!, 2)
  coil(layer, x, base - height * 0.98, 12, 15)
  layer.line([[x, base - height - 14], [x, base - height - 34]], COPPER[3]!, 2)
  layer.ellipse(x, base - height - 36, 4, 4, (px, py) => pick(COPPER, lit((px - x) / 4.4, (py - base + height + 36) / 4.4)))
  for (const side of [-1, 1]) {
    layer.line(curve([[x, base - height - 16], [x + side * 9, base - height - 18], [x + side * 13, base - height - 30]], 6), COPPER[side < 0 ? 4 : 2]!, 2)
    layer.line([at(0, 0.86), [x + side * 19, base - height * 0.86]], iron[3]!, 2)
    insulator(layer, x + side * 19, base - height * 0.86 + 1)
  }
}

function wire(layer: Layer, from: Point, to: Point, sag: number, bulbs: number) {
  const path = curve([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag], to], 24)
  layer.line(path, NIGHT)
  for (let i = 1; i <= bulbs; i++) {
    const [x, y] = path[Math.round((i / (bulbs + 1)) * (path.length - 1))]!
    layer.sprite(['.k.', 'gwg', 'ggg', '.g.'], { k: COPPER[1]!, g: BULB, w: hex('#fffbe0') }, Math.round(x) - 1, Math.round(y))
  }
}

const tinted = (color: RGB) => (layer: Layer) => layer.each((under, _x, y) => (y > 96 ? mix(under, color, Math.min(0.4, (y - 96) / 120)) : undefined))

export const painting: Painting = {
  back(layer) {
    layer.fill(0, 0, 319, 170, (x, y) => dither(SKY, y / 142 + Math.exp(-(((x - 120) / 80) ** 2)) * 0.12 * (y / 140), x, y))
    plane(layer, (far) => {
      thunderhead(far, 130, 122, 190, 36, CLOUD.slice(2), 4)
      thunderhead(far, 286, 126, 120, 30, CLOUD.slice(2), 9)
    }, haze(hex('#c98fb4'), 0.4))
    plane(layer, (far) => {
      thunderhead(far, 26, 112, 190, 72, CLOUD.slice(1), 13)
      thunderhead(far, 262, 96, 190, 66, CLOUD.slice(1), 21)
    }, haze(hex('#8a5fa6'), 0.18))
    // The cloud that means it
    thunderhead(layer, 270, 42, 260, 70, CLOUD.slice(0, 6), 32)
    thunderhead(layer, 70, 54, 280, 84, CLOUD.slice(0, 7), 45)
    plane(layer, (far) => ridge(far, [[-4, 146], [24, 126], [58, 132], [92, 122], [132, 134], [178, 128], [230, 134], [276, 120], [324, 136]], 160, SLATE.slice(0, 5), { seed: 6, grain: 5 }), haze(hex('#7a5a9c'), 0.42))
    layer.fill(0, 142, 319, 170, (x, y) => dither(WATER, 0.76 - (y - 142) / 40 + (noise(x / 14, y / 1.6, 5) - 0.5) * 0.4, x, y))
    plane(layer, (near) => {
      rock(near, [[182, 164], [196, 146], [220, 136], [252, 134], [280, 146], [298, 164]], SLATE, { seed: 7, grain: 7, cap: 0.24 })
      mast(near, 238, 140, 84, SLATE)
      coil(near, 212, 146, 12, 16)
      coil(near, 266, 147, 14, 20)
      for (const [x, y] of [[212, 127], [266, 124]] as const) insulator(near, x, y)
    }, (near) => near.rim(hex('#ffd9a0'), NIGHT, 0.34))
    layer.line([[72, 164], [74, 78]], SLATE[0]!, 4)
    layer.line([[71, 164], [73, 78]], SLATE[4]!, 1)
    layer.line([[58, 86], [90, 84]], SLATE[2]!, 3)
    for (const x of [60, 88]) insulator(layer, x, 78)
    wire(layer, [88, 80], [219, 68], 26, 7)
    wire(layer, [60, 80], [-6, 62], 12, 2)
    wire(layer, [257, 68], [326, 50], 14, 3)
    layer.line(curve([[60, 80], [30, 78], [-6, 78]], 8), NIGHT)
  },
  ground(layer) {
    const edge = (x: number) => 156 + (noise(x / 18, 2, 9) - 0.5) * 5
    flagstones(layer, SLATE.slice(0, 7), { top: 148, horizon: 118, seed: 31, scale: 1.5, bias: 0.5, edge: 0.3, flat: 0.7 }, (x, y) => y >= edge(x))
    layer.each((_, x, y) => (y - edge(x) < 1.2 ? SLATE[7]! : undefined))
    for (const pool of [{ x: 92, y: 208, rx: 40, ry: 7, seed: 3 }, { x: 232, y: 178, rx: 30, ry: 4, seed: 8 }, { x: 246, y: 222, rx: 30, ry: 6, seed: 13 }]) still(layer, { ...pool, water: WATER, rim: SLATE.slice(0, 6), sheen: hex('#ffe6c0') })
    // Copper seams lead the charge away
    layer.line(curve([[238, 160], [214, 172], [204, 190], [216, 214], [212, 242]], 14), COPPER[1]!, 3)
    layer.line(curve([[238, 160], [214, 172], [204, 190], [216, 214], [212, 242]], 14), COPPER[4]!)
    pebbles(layer, 24, 162, [SLATE[0]!, SLATE[3]!, SLATE[5]!, SLATE[7]!], 'mast', (x) => Math.abs(x - 160) > 50)
    shadow(layer, 163, 199, 36, 7, NIGHT, 0.36)
    shine(layer, hex('#ffcf8a'), { rx: 70, ry: 16, amount: 0.42, seed: 8 })
    gather(NIGHT, { sides: 0.6, foot: 0.6, from: 84 })(layer)
    tinted(hex('#3a2f7c'))(layer)
  },
  front(layer) {
    plane(layer, (near) => {
      rock(near, [[-4, 240], [-4, 196], [16, 188], [36, 200], [50, 222], [58, 240]], SLATE.slice(0, 6), { seed: 5, grain: 8 })
      coil(near, 22, 196, 26, 36)
      near.ellipse(22, 160, 15, 4, (x, y) => pick(COPPER, 0.8 - (x - 22) / 40 - (y - 160) / 20))
      near.rect(20, 144, 4, 15, (x) => pick(COPPER, 0.9 - (x - 20) * 0.2))
      near.ellipse(22, 141, 6, 6, (x, y) => pick(COPPER, lit((x - 22) / 6.6, (y - 141) / 6.6)))
      rock(near, [[262, 240], [272, 218], [292, 208], [324, 204], [324, 240]], SLATE.slice(0, 6), { seed: 14, grain: 8 })
    }, (near) => near.rim(hex('#ffcf8a'), NIGHT, 0.4), gather(NIGHT, { sides: 0.36, foot: 0.7, from: 92 }))
    blades(layer, 286, 240, { count: 16, tall: 38, wide: 54, ramp: spread(6, '#14204a', '#23406a', '#3f7a86', '#8fc4a0', '#f0e6a0'), seed: 4, lean: -9, thick: 2.2 })
    blades(layer, 54, 240, { count: 9, tall: 24, wide: 26, ramp: spread(5, '#14204a', '#23406a', '#3f7a86', '#8fc4a0'), seed: 7, lean: -5, thick: 2 })
  },
}
