import { fbm, noise, random } from '../kit/chance.ts'
import { bayer, dither, mix } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { lumps } from '../kit/nature.ts'
import type { Hour } from './palette.ts'
import { piece } from './sheet.ts'

const [W, H] = [440, 176]
const BASE = 170

const between = (a: readonly Point[], b: readonly Point[], t: number): Point[] =>
  a.map(([x, y], i) => [x + (b[i]![0] - x) * t, y + (b[i]![1] - y) * t])

// From the trough up into the curl, and over the long back
const FACE = curve([[34, 170], [84, 164], [122, 146], [146, 118], [152, 88], [140, 66], [118, 62], [98, 78]], 16)
const BACK = curve([[436, 170], [388, 146], [340, 106], [288, 58], [230, 22], [168, 14], [118, 38], [98, 78]], 16)
const FLOWS = Array.from({ length: 25 }, (_, i) => between(FACE, BACK, (i / 24) ** 0.82))
const CREST = BACK.slice(38)

function body(layer: Layer, { wave }: Hour) {
  layer.poly([...FACE, ...[...BACK].reverse()], (x, y) => {
    const up = (BASE - y) / 156
    const barrel = Math.max(0, 1 - Math.hypot((x - 158) * 0.72, y - 104) / 52)
    // Late sun shines through the thin lip
    const thin = Math.max(0, 1 - Math.abs(Math.hypot(x - 186, (y - 104) * 1.02) - 74) / 26) * Math.min(1, Math.max(0, (118 - y) / 40))
    return dither(wave, 0.2 + up * 0.34 - barrel * 0.42 + thin * 0.5 - Math.max(0, x - 250) / 900 + (fbm(x / 26, y / 30, 5) - 0.5) * 0.12, x, y)
  })
  FLOWS.slice(1, -1).forEach((flow, i) => {
    const bright = i % 3 === 1
    const part = flow.slice(8 + ((i * 5) % 4) * 7, flow.length - 2 - (i % 3) * 5)
    layer.line(part, (x, y) => (layer.has(x, y) && noise(x / 14, y / 14, i) > 0.36 ? mix(layer.color(x, y), wave[bright ? 8 : 1]!, bright ? 0.42 : 0.36) : undefined), bright ? 1 : (t) => 2.6 - t * 1.4)
  })
}

function lace(layer: Layer, { foam }: Hour) {
  const next = random('lace')
  // Fingers run down from the lip
  for (let i = 4; i < CREST.length - 4; i += 3) {
    const [x, y] = CREST[i]!
    const reach = 9 + next() * 30
    const drift = i > 34 ? 0.55 : 0.18
    layer.line(curve([[x, y + 3], [x + reach * drift * 0.3, y + 3 + reach * 0.5], [x + reach * drift, y + 3 + reach]], 6), (px, py) => (layer.has(px, py) && noise(px / 3, py / 3, 8) > 0.24 ? mix(layer.color(px, py), foam[2]!, 0.72) : undefined), (t) => 2.8 - t * 2)
  }
  lumps(layer, CREST.map(([x, y], i) => {
    const swell = Math.sin(((i + 5) / (CREST.length + 4)) * Math.PI) ** 0.7
    return { x: x + 1, y: y + 1 + noise(i / 2, 3, 4) * 3 * swell, r: 1 + swell * (1.6 + noise(i / 3, 1, 4) * 6) }
  }), foam, { seed: 12, grain: 2.6, rough: 0.35, lean: 0.12 })
  lumps(layer, [[98, 82, 3.4], [92, 77, 2.4], [104, 88, 2.6], [96, 90, 1.8], [88, 85, 1.4]].map(([x, y, r]) => ({ x: x!, y: y!, r: r! })), foam, { seed: 4, grain: 2 })
}

const DROPS: readonly Point[] = [[84, 70], [78, 80], [82, 92], [90, 98], [74, 90], [100, 102], [94, 62], [104, 52], [70, 76], [88, 108], [112, 44], [80, 102], [66, 86], [128, 28], [96, 112], [60, 96]]

// The wave that stopped. Its light still runs along the marked lines.
export const heldWave = (hour: Hour, name = 'wave') => piece(name, W, H, [W / 2, BASE], (layer) => {
  body(layer, hour)
  lace(layer, hour)
  DROPS.forEach(([x, y], i) => layer.ellipse(x, y, i % 4 === 0 ? 1.5 : 0.6, i % 4 === 0 ? 1.5 : 0.6, hour.foam[i % 4 === 0 ? 3 : 2]!))
  // Far away means paler near the water
  layer.each((under, x, y) => mix(under, hour.mist, hour.haze * Math.max(0, 1 - (BASE - y) / 96) ** 1.3 + (bayer(x, y) - 0.5) * 0.09))
}, {
  flows: [3, 7, 11, 15, 19].flatMap((i) => FLOWS[i]!.slice(10, -4).filter((_, at) => at % 2 === 0)).map(([x, y]): Point => [x - W / 2, y - BASE]),
  drops: DROPS.map(([x, y]): Point => [x - W / 2, y - BASE]),
  crest: CREST.filter((_, i) => i % 3 === 0).map(([x, y]): Point => [x - W / 2, y - BASE]),
})
