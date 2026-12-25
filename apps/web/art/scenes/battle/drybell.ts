import { hex } from '../../kit/color.ts'
import { boat, gull, post, rope } from '../kit/built.ts'
import { noise } from '../kit/chance.ts'
import { mix, spread, tones } from '../kit/color.ts'
import { scene } from '../kit/layer.ts'
import { bellTower } from '../kit/landmarks.ts'
import { glints, haze, mirror } from '../kit/light.ts'
import { cloud, ground, palm, pebbles, ridge, shadow, sky, tuft } from '../kit/nature.ts'
import { DRYBELL as P } from '../palettes.ts'

const HORIZON = 112
const FAR_PALM = { trunk: spread(5, '#7b5a5a', '#9b7763', '#bd9872', '#d9b98a'), leaf: spread(5, '#2f7f74', '#459a78', '#6fb57c', '#a5cf87') }

// Noon on a sandbar that used to be sea floor
export function drybell() {
  const { base, add } = scene(480, 270)
  const mist = hex('#d6eee6')
  const { sand, wood, bush, grey, shade } = P
  sky(base, HORIZON, spread(13, '#1f8fc9', '#3aa9d8', '#69c5e0', '#9cdce4', '#cdeedd', '#f6f1cf'), { x: 120, width: 170, pull: 0.14 })
  const clouds = tones('#a5d3e4', '#c6e6ec', '#e6f4ee', '#fbfaee', '#fffef6')
  cloud(base, 92, 98, 170, 52, clouds, 'left')
  cloud(base, 392, 84, 140, 38, clouds, 'right')
  cloud(base, 262, 42, 74, 15, clouds, 'top')
  cloud(base, 330, 104, 90, 14, clouds, 'low')

  add((layer) => {
    ridge(layer, [[-4, 108], [50, 101], [96, 106], [130, 112]], 113, tones('#7fbcd0', '#93cad6', '#acd9dc'), { grain: 5 })
    ridge(layer, [[352, 112], [392, 103], [440, 98], [484, 104]], 113, tones('#7fbcd0', '#93cad6', '#acd9dc'), { grain: 5, seed: 8 })
  })
  mirror(base, HORIZON, 126, { deep: spread(4, '#7fd0d4', '#4fbccb', '#35a5c0', '#2b8fb4'), seed: 3, amount: 0.5, wobble: 0.6 })
  glints(base, HORIZON, 126, hex('#f4fff4'), { seed: 3, share: 0.2 })

  // Sandbar the tower stands on
  const line = (x: number) => 122 - Math.exp(-(((x - 252) / 120) ** 2)) * 7 + (noise(x / 26, 1, 5) - 0.5) * 3
  add((layer) => ground(layer, sand, { top: 112, horizon: 96, seed: 22, scale: 1.4, stretch: 1.1, bias: 0.62, edge: 0.22, flat: 0.56 }, (x, y) => y >= line(x)))
  base.each((color, x, y) => {
    if (Math.abs(y - line(x)) < 0.6 && y < 130) return hex('#fff6da')
    const near = 60 / (y - 96)
    const ripple = Math.sin(near * 30 + noise(x / 34, y / 16, 3) * 8)
    return y > 128 && y < 196 && ripple > 0.88 && noise(x / 46, y / 14, 8) > 0.58 ? mix(color, sand[1]!, 0.3) : undefined
  })

  // Ship on its side, long dry
  add((layer) => {
    boat(layer, { x: 118, y: 129, length: 92, turn: 13, hull: grey, trim: wood[4]!, inside: wood[0]!, mast: 74 })
    // Holes where planks were taken
    for (const [x, y, w] of [[92, 112, 7], [126, 119, 9], [108, 117, 5]] as const) layer.poly([[x, y], [x + w, y + 2], [x + w - 1, y + 6], [x - 1, y + 4]], wood[0]!)
  }, haze(mist, 0.16))
  shadow(base, 122, 131, 52, 3.5, shade, 0.35)
  add((layer) => palm(layer, 398, 128, 56, 14, FAR_PALM, 'far'), haze(mist, 0.2))
  add((layer) => palm(layer, 378, 126, 40, -10, FAR_PALM, 'far2'), haze(mist, 0.28))

  shadow(base, 278, 120, 38, 3.5, shade, 0.4)
  add((layer) => {
    bellTower(layer, 252, 121, 98, P.tower)
    for (const x of [216, 224, 288, 300]) post(layer, x, 113 - (x % 3), 122, wood, 2)
    rope(layer, [217, 114], [225, 113], 3, wood[4]!)
    rope(layer, [289, 113], [301, 113], 3, wood[4]!)
    tuft(layer, 232, 121, 7, bush, 'a', 1)
    tuft(layer, 276, 122, 8, bush, 'b', 1)
  })
  pebbles(base, 60, 128, P.shell, 'dry', (x) => Math.abs(x - 240) > 60)

  // Near frame
  add((layer) => {
    palm(layer, 26, 214, 150, 30, { trunk: wood, leaf: bush }, 'near')
    tuft(layer, 12, 222, 26, bush, 'n1', 4)
    tuft(layer, 38, 220, 18, bush, 'n2', 4)
    tuft(layer, 462, 238, 28, bush, 'n3', -5)
    tuft(layer, 480, 246, 32, bush, 'n4', -6)
    post(layer, 440, 176, 226, wood, 7)
    for (const y of [184, 187]) layer.rect(439, y, 9, 2, wood[5]!)
    rope(layer, [446, 186], [484, 196], 12, wood[5]!, 2)
  })
  shadow(base, 450, 227, 20, 4, shade, 0.35)
  for (const [x, y] of [[300, 40], [312, 34], [194, 60], [206, 66]] as const) gull(base, x, y, hex('#ffffff'), hex('#6fa3bd'))
  return base
}
