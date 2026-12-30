import { hex } from '../../kit/color.ts'
import { noise } from '../kit/chance.ts'
import { bayer, dither, mix, pick, spread, tones } from '../kit/color.ts'
import { curve, type Point } from '../kit/layer.ts'
import { glints, haze } from '../kit/light.ts'
import { ridge, streak, type Ball } from '../kit/nature.ts'
import { piece } from '../title/sheet.ts'
import { foliage } from './foliage.ts'
import { BARK, FAR, WATER, WOODS } from './palette.ts'
import { strand } from './strand.ts'

const [W, H] = [820, 120]
const LINE = 92
const MIST = hex('#c9d79c')
const MOON = tones('#ffd9a0', '#ffeec4', '#fffbe6')

// Between the trunks: evening sea, the Held Wave no larger than a hand
const sea = piece('sea', W, 40, [W / 2, 0], (layer) => {
  layer.fill(0, 0, W - 1, 39, (x, y) => {
    const glow = Math.exp(-(((x - 250) / 120) ** 2)) * 0.22
    return dither(WATER, y / 34 - glow + (noise(x / 40, y / 2, 3) - 0.5) * 0.3, x, y)
  })
  glints(layer, 0, 39, hex('#fff3c4'), { seed: 6, share: 0.2, amount: 0.7 })
})

const place = (points: readonly Point[]) => curve(points.map(([x, y]): Point => [218 + (x - 168) * 0.78, LINE + (y - 92) * 1.2]), 12)
const WAVE_BASE = place([[160, 92], [184, 88], [202, 78], [211, 64], [207, 54], [198, 55], [192, 62]])
const WAVE_TOP = place([[192, 62], [195, 47], [210, 37], [234, 38], [258, 52], [282, 74], [312, 92]])
// Lies behind the sea until the wave rises
const WAVE_ROOT: Point[] = [[213, LINE - 0.5], [330, LINE - 0.5], [343, LINE + 12], [180, LINE + 12], [186, LINE + 8], [195, LINE + 4], [203, LINE + 1.5]]
const DROP: Point = [238, 67]
const fromFoot = ([x, y]: Point): Point => [x - W / 2, y - LINE]
const TIDE = spread(6, '#235e7c', '#3a8391', '#6db39c', '#bfe0b0')
const SPRAY = hex('#fff8d6')

const wave = piece('wave', W, H, [W / 2, LINE], (layer) => {
  const water = (x: number, y: number) => {
    const curl = Math.max(0, 1 - Math.hypot((x - 252) * 0.7, y - 62) / 22)
    const tone = 0.42 + (LINE - y) / 130 - curl * 0.55 + (noise(x / 9, y / 12, 4) - 0.5) * 0.34
    return mix(dither(TIDE, tone, x, y), MIST, 0.5 * Math.max(0, 1 - (LINE - y) / 40) + (bayer(x, y) - 0.5) * 0.06)
  }
  layer.poly([...WAVE_BASE, ...WAVE_TOP], water)
  layer.poly(WAVE_ROOT, water)
  layer.line(WAVE_TOP.slice(0, -14), SPRAY, (t) => 4 - t * 2.6)
  for (const [x, y] of [[240, 58], [237, 62], [241, 64]] as const) layer.dot(x, y, SPRAY)
}, { crest: WAVE_TOP.filter((_, i) => i % 3 === 0).map(fromFoot), drop: [fromFoot(DROP)] })

// Has hung there for forty years
const drop = piece('drop', 3, 4, [1, 2], (layer) => layer.sprite(['.w.', 'wwt', 'wwt', '.t.'], { w: SPRAY, t: TIDE[2]! }, 0, 0))

const land = piece('land', W, H, [W / 2, LINE], (layer) => {
  ridge(layer, [[520, 92], [548, 84], [580, 74], [612, 70], [640, 76], [676, 80], [712, 92]], 92, FAR, { seed: 4, grain: 5 })
  ridge(layer, [[60, 92], [84, 86], [110, 84], [138, 92]], 92, FAR.slice(1), { seed: 9, grain: 4 })
})

const moon = piece('moon', 24, 24, [12, 12], (layer) => {
  layer.ellipse(11.5, 11.5, 10.9, 10.9, (x, y) => {
    if (Math.hypot(x - 16.4, y - 7.8) < 9.8) return undefined
    return pick(MOON, 1.12 - Math.hypot(x - 6, y - 14) / 15 + (noise(x / 3, y / 3, 3) - 0.5) * 0.4)
  })
})

// Woods at the edge of the clearing, one group for each side
function woods(name: string, width: number, height: number, trunks: readonly (readonly [number, number, number])[], crowns: readonly Ball[], far: number) {
  return piece(name, width, height, [width / 2, height - 4], (layer) => {
    for (const [x, w, lean] of trunks) strand(layer, { path: [[x, height], [x + lean * 0.3, height - 40], [x + lean, height - 92]], girth: [w * 1.5, w, w * 0.8], seed: x, shade: 0.14 }, BARK.slice(0, 6), WOODS)
    foliage(layer, crowns, WOODS, name, { sun: [0.5, 0.35], density: 0.14, lift: 0.08 })
    haze(FAR[2]!, far)(layer)
  })
}
const back = woods('woods-back', 210, 150, [[30, 3, 2], [70, 4, -3], [112, 3, 3], [150, 4, -2], [186, 3, 2]], [
  { x: 24, y: 56, r: 34 }, { x: 64, y: 44, r: 36 }, { x: 108, y: 54, r: 32 }, { x: 146, y: 62, r: 28 }, { x: 180, y: 74, r: 22 }, { x: 44, y: 84, r: 20, flat: 0.7 }, { x: 128, y: 88, r: 18, flat: 0.7 }, { x: 200, y: 86, r: 13 },
], 0.36)
const front = woods('woods-front', 190, 230, [[32, 8, 6], [84, 6, -5], [134, 5, 4]], [
  { x: 18, y: 92, r: 46 }, { x: 62, y: 70, r: 48 }, { x: 104, y: 92, r: 38 }, { x: 134, y: 116, r: 28 }, { x: 40, y: 136, r: 28, flat: 0.7 }, { x: 92, y: 138, r: 22, flat: 0.7 }, { x: 158, y: 130, r: 17 },
], 0.08)

const bands = tones('#5d9a8c', '#9cc096', '#dcd99c', '#ffeeb4')
const clouds = ([['cloud-a', 190, 5, 'g1'], ['cloud-b', 130, 4, 'g2'], ['cloud-c', 90, 3, 'g3']] as const).map(([name, width, thick, seed]) =>
  piece(name, width, thick * 2 + 4, [width / 2, thick + 2], (layer) => streak(layer, width / 2, thick + 2, width, [...bands].reverse(), seed, thick)))

export const BEYOND = [sea, land, wave, drop, moon, back, front, ...clouds]
