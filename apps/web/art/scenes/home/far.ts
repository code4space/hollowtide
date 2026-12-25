import { noise } from '../kit/chance.ts'
import { bayer, dither, mix, type Ramp } from '../kit/color.ts'
import { bellTower } from '../kit/landmarks.ts'
import { tower } from '../kit/built.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { cloud, lumps, ridge, streak } from '../kit/nature.ts'
import { sprite } from './kit.ts'
import type { Mood } from './moods.ts'

const [WAVE_W, WAVE_H, SCALE_X, SCALE_Y] = [406, 122, 1.2, 1.17]
const at = ([x, y]: Point): Point => [(x - 158) * SCALE_X, WAVE_H + (y - 161) * SCALE_Y]
const FACE = curve([[158, 161], [206, 157], [240, 146], [264, 128], [274, 109], [267, 97], [252, 99], [240, 111]], 14)
const BACK = curve([[496, 161], [446, 143], [412, 116], [376, 86], [334, 65], [286, 65], [252, 84], [240, 111]], 14)
const CREST = BACK.slice(36)
const between = (a: readonly Point[], b: readonly Point[], t: number): Point[] => a.map(([x, y], i) => [x + (b[i]![0] - x) * t, y + (b[i]![1] - y) * t])

// `lift` paints the same water with light inside
function glass(layer: Layer, mood: Mood, lift: number) {
  layer.poly([...FACE, ...[...BACK].reverse()].map(at), (px, py) => {
    const [x, y] = [px / SCALE_X + 158, (py - WAVE_H) / SCALE_Y + 161]
    const up = (161 - y) / 96
    const hollow = Math.max(0, 1 - Math.hypot((x - 280) * 0.8, y - 122) / 34)
    const thin = Math.max(0, 1 - Math.abs(Math.hypot(x - 300, (y - 122) * 1.05) - 44) / 17) * Math.max(0, Math.min(1, (128 - y) / 24))
    const tone = 0.2 + up * 0.36 - hollow * 0.36 + thin * 0.42 - Math.max(0, x - 340) / 620
    const veil = mood.waveHaze * Math.max(0, Math.min(1, 1 - (161 - y) / 74)) ** 1.5
    const color = dither(mood.wave, tone + lift * (0.6 + thin), px, py)
    return mix(color, mood.mist, veil + (bayer(px, py) - 0.5) * 0.07)
  })
  const flows = Array.from({ length: 25 }, (_, i) => between(FACE, BACK, (i / 24) ** 0.85))
  flows.slice(1, -1).forEach((flow, i) => {
    const bright = i % 4 === 1
    const part = flow.slice(7 + ((i * 5) % 4) * 7, flow.length - 3 - (i % 3) * 5).map(at)
    layer.line(part, (x, y) => (layer.has(x, y) && noise(x / 14, y / 14, i) > 0.38 ? mix(layer.color(x, y), mood.wave[bright ? 9 : 1]!, bright ? 0.42 + lift : 0.28) : undefined), bright ? 1 : (t) => 0.8 + Math.sin(t * Math.PI) * (i % 3))
  })
}

function crown(layer: Layer, foam: Ramp) {
  lumps(layer, CREST.map((point, i) => {
    const [x, y] = at(point)
    const swell = Math.sin(((i + 4) / (CREST.length + 4)) * Math.PI) ** 0.8
    return { x: x + 1, y: y + 2 + noise(i / 2, 3, 4) * 3 * swell, r: 0.9 + swell * (1.3 + noise(i / 3, 1, 4) * 4.8) }
  }), foam, { seed: 12, grain: 2.4, rough: 0.35, lean: 0.1 })
  for (const [index, reach] of [[16, 15], [21, 28], [28, 18], [34, 33], [40, 17], [46, 25], [52, 13]] as const) {
    const [x, y] = at(CREST[index] ?? CREST.at(-1)!)
    const drift = index > 32 ? 0.9 : 0.25
    layer.line(curve([[x, y + 4], [x + reach * drift * 0.3, y + 4 + reach * 0.5], [x + reach * drift, y + 4 + reach]], 8), (px, py) => (layer.has(px, py) ? mix(layer.color(px, py), foam[2]!, 0.75) : undefined), (t) => 2.8 - t * 1.9)
  }
}

const crestMarks: Point[] = CREST.filter((_, i) => i % 3 === 0).map(at).map(([x, y]) => [Math.round(x), Math.round(y) - WAVE_H])
const wave = sprite('wave', WAVE_W, WAVE_H, [0, WAVE_H], (layer, mood) => {
  glass(layer, mood, 0)
  crown(layer, mood.foam)
}, { crest: crestMarks })
const waveLight = sprite('wave-light', WAVE_W, WAVE_H, [0, WAVE_H], (layer, mood) => {
  glass(layer, mood, 0.2)
  crown(layer, mood.foam)
})

// Surf that stands where the wave meets the sea
const surf = sprite('surf', 420, 5, [0, 4], (layer, mood) => {
  for (let x = 0; x < 420; x++) if (noise(x / 9, 2, 19) > 0.36) layer.rect(x, 1 + Math.round(noise(x / 13, 5, 19) * 2), 2, 1, mood.foam[noise(x / 6, 7, 19) > 0.55 ? 1 : 0]!)
})

const cay = sprite('cay', 78, 48, [39, 46], (layer, { far, foam, night, window }) => {
  ridge(layer, [[2, 46], [14, 42], [28, 38], [42, 37], [58, 41], [76, 46]], 46, far, { seed: 2, grain: 3 })
  bellTower(layer, 34, 40, 38, { stone: far, roof: far.slice(0, 2), bronze: far, wood: far, hole: far[0]! })
  for (const [x, y] of [[50, 42], [56, 43], [46, 41]] as const) layer.rect(x, y - 3, 4, 3, far[2]!)
  if (night) layer.dot(51, 41, window.pane)
  for (let x = 4; x < 74; x++) if (noise(x / 6, 1, 5) > 0.5) layer.dot(x, 47, foam[0]!)
}, { bell: [[-5, -26]] })

const spire = sprite('spire', 40, 62, [18, 60], (layer, { far, foam }) => {
  ridge(layer, [[2, 60], [9, 55], [18, 53], [28, 56], [37, 60]], 60, far, { seed: 6, grain: 3 })
  tower(layer, 18, 55, 48, far, far[0]!)
  for (let x = 4; x < 36; x++) if (noise(x / 5, 1, 8) > 0.45) layer.dot(x, 61, foam[0]!)
}, { window: [[0, -43]] })

const sail = sprite('sail', 11, 12, [5, 11], (layer, { far, foam }) => {
  layer.sprite(['....w......', '...ww......', '...www.....', '..wwwwl....', '..wwwwll...', '.wwwwwll...', '.....d.....', 'dddddddddd.', '.dddddddd..'], { w: foam[2]!, l: foam[1]!, d: far[0]! }, 0, 2)
})

const clouds = ([['cloud-a', 176, 54, 'big'], ['cloud-b', 118, 34, 'mid'], ['cloud-c', 84, 24, 'high']] as const).map(([name, width, height, seed]) =>
  sprite(name, width + 16, height + 14, [(width + 16) / 2, height + 8], (layer, mood) => cloud(layer, (width + 16) / 2, height + 8, width, height, mood.clouds, seed)))
const wisps = ([['wisp-a', 210, 5, 'a'], ['wisp-b', 150, 4, 'b'], ['wisp-c', 104, 3, 'c']] as const).map(([name, width, thick, seed]) =>
  sprite(name, width, thick * 2 + 4, [width / 2, thick + 2], (layer, mood) => streak(layer, width / 2, thick + 2, width, [...mood.streaks].reverse(), seed, thick)))

export const FAR = [wave, waveLight, surf, cay, spire, sail, ...clouds, ...wisps]
