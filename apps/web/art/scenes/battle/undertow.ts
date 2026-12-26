import { hex } from '../../kit/color.ts'
import { bell } from '../../deep/place.ts'
import { fbm, noise, random } from '../kit/chance.ts'
import { bayer, mix, pick, spread } from '../kit/color.ts'
import { curve, scene, type Point } from '../kit/layer.ts'
import { glow, haze } from '../kit/light.ts'
import { ground, pebbles, ridge, shadow, tuft } from '../kit/nature.ts'

const HORIZON = 132
const INK = hex('#07102a')
const WEED = spread(5, '#0f3a46', '#1b6460', '#3b9a78', '#9adf9c')

// The last ledge before it gets dark. The bell waits
export function undertow() {
  const { base, add } = scene(480, 270)
  const water = spread(12, '#2f9ea0', '#1f7c8e', '#185d7c', '#143f66', '#102a50')
  base.fill(0, 0, 479, 269, (x, y) => pick(water, (y / (HORIZON + 26)) * 0.94 + (bayer(x, y) - 0.5) * 0.1))
  add((layer) => {
    ridge(layer, [[-4, 70], [40, 64], [84, 92], [120, 118], [170, 128], [250, 130], [320, 120], [366, 92], [410, 70], [450, 58], [484, 62]], HORIZON + 8, spread(6, '#0d2348', '#16375e', '#235579', '#3a7f94'), { seed: 9, grain: 7, tall: 2 })
  }, haze(hex('#1d6a86'), 0.34))
  add((layer) => {
    const inks = spread(8, '#0e1b3c', '#1a2c55', '#2b426f', '#456187', '#6d86a0', '#a0b4b4')
    ground(layer, inks, { top: HORIZON, horizon: 104, seed: 17, scale: 1.4, bias: 0.52, edge: 0.3, flat: 0.7 })
    haze(hex('#1b5876'), (_x, y) => Math.max(0, 0.5 - (y - HORIZON) / 44), true)(layer)
    pebbles(layer, 60, HORIZON + 10, inks.slice(3), 'ledge', (x) => Math.abs(x - 240) > 30, 0.8)
  })
  // Light from the hole above
  const light = hex('#c6fff0')
  const beams: readonly (readonly [number, number, number])[] = [[176, 30, -40], [246, 44, 0], [318, 24, 46]]
  base.each((color, x, y) => {
    const down = y / 240
    const share = beams.reduce((sum, [at, wide, lean]) => sum + Math.max(0, 1 - Math.abs(x - at - lean * down) / (wide * (0.6 + down))), 0)
    return share > 0 && down < 1 ? mix(color, light, Math.round(share * (1 - down * 0.8) * 3 + bayer(x, y) - 0.5) / 3 * 0.22) : undefined
  })
  add((layer) => {
    shadow(base, 404, 206, 40, 7, INK, 0.5)
    layer.stamp(bell(), 374, 136)
    layer.fill(403, 0, 404, 138, (_x, y) => (y % 5 < 3 ? hex('#c9ab7c') : hex('#7d6552')))
  })
  glow(base, 404, 176, 40, hex('#ffcf7a'), { strength: 0.34, rings: 4 })
  add((layer) => {
    const next = random('ledge weeds')
    for (let i = 0; i < 9; i++) {
      const [x, y] = [i % 2 ? 418 + next() * 70 : next() * 70, 214 + next() * 40]
      const tall = 50 + next() * 60
      const path: Point[] = curve([[x, y], [x + 6, y - tall * 0.4], [x - 5, y - tall * 0.7], [x + 4, y - tall]], 14)
      layer.line(path, WEED[1 + (i % 2)]!, (t) => 5 * (1 - t * 0.7))
      layer.line(path.map(([px, py]): Point => [px - 1, py]), WEED[3]!, 1)
    }
    for (let i = 0; i < 12; i++) tuft(layer, next() * 480, 236 + next() * 32, 12 + next() * 12, WEED, `l${i}`)
  })
  // Where the ledge ends
  add((layer) => layer.fill(0, 246, 479, 269, (x, y) => (y > 256 + (fbm(x / 30, 3, 5) - 0.5) * 16 + noise(x / 6, 1, 4) * 4 ? INK : undefined)))
  return base
}
