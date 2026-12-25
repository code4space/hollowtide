import { hex, type RGB } from '../kit/color.ts'
import { noise } from './kit/chance.ts'
import { mix, pick, spread, tint, tones, type Ramp } from './kit/color.ts'
import { curve, scene, type Layer, type Point } from './kit/layer.ts'
import { glints, haze, mirror } from './kit/light.ts'
import { cloud, fern, ground, leaves, pebbles, ridge, rock, shadow, sky, tuft } from './kit/nature.ts'

const BARK = spread(6, '#3a2b46', '#574055', '#7a5b62', '#a17d70', '#c9a482', '#ecd3a0')
const LEAF = spread(7, '#16464f', '#1f6358', '#35835c', '#5ea562', '#97c76c', '#d6e88c')
const MOSS = spread(7, '#3f8261', '#4f9466', '#63a66b', '#7bb772', '#95c77c', '#b3d88b')
const STONE = spread(6, '#5b5f78', '#747c8c', '#929ba0', '#b3bab0', '#d5d8c0', '#f2f0d4')
const LIGHT = hex('#fff7c4')

const inks = (...pairs: [string, string][]): Record<string, RGB> => Object.fromEntries(pairs.map(([key, value]) => [key, hex(value)]))
// Reed, shell, pearl and moon
const CHARMS = [
  { rows: ['..g...G..', '..gG..G..', '.g.G.gG..', '.gGg.gG.G', '.gGgGgG.G', '.rrrrrrr.', '.sssssss.', '.gGgGgGG.', '..GgGgG..', '..G.G.G..', '....r....', '....r....'], inks: inks(['g', '#e8dc8c'], ['G', '#a3a85a'], ['r', '#e0604f'], ['s', '#a83b46']) },
  { rows: ['....h....', '...sss...', '.ssSsSss.', 'ssSssSssS', 'sSssSssSs', 'sSssSssSs', '.SssSssS.', '..SsSsS..', '...SSS...', '....h....', '...h.h...'], inks: inks(['s', '#ffdccb'], ['S', '#ee8f7d'], ['h', '#b8505a']) },
  { rows: ['....d....', '..ppppp..', '.pPPpppp.', '.pPPppps.', '.ppppppsS', '.pppppssS', '..ppsssS.', '...SSSS..', '....d....', '...ddd...', '....d....'], inks: inks(['p', '#f1eef6'], ['P', '#ffffff'], ['s', '#cfc6e2'], ['S', '#a497c6'], ['d', '#6f64a4']) },
  { rows: ['...mmm...', '..mmM....', '.mmM.....', '.mm....w.', '.mm......', '.mmM.....', '.MmmM..m.', '..MmmmmM.', '...MMMM..', '....t....', '....t....'], inks: inks(['m', '#ffe9a4'], ['M', '#dba94e'], ['w', '#fff8dc'], ['t', '#b07a48']) },
]

function trunk(layer: Layer, path: readonly Point[], from: number, to: number, bark: Ramp, seed: number) {
  const spine = curve(path, 160)
  spine.forEach(([x, y], i) => {
    const w = from + (to - from) * (i / spine.length)
    for (let d = -w; d <= w; d += 0.5) layer.dot(x + d, y, (px, py) => pick(bark, 0.66 - (d / w) * 0.34 + (noise(px / 2.6, py / 11, seed) - 0.5) * 0.4))
  })
}

// Where driftkin wash up and wait
export function encounter() {
  const { base, add } = scene(480, 270)
  sky(base, 118, spread(12, '#3f9fa6', '#6cbcb0', '#a2d6bd', '#d6ebc6', '#fbf6d0'), { x: 228, width: 150, pull: 0.3 })
  cloud(base, 236, 88, 110, 24, tones('#b9dccb', '#d5ead2', '#eef6da', '#fffbe4'), 'enc')
  add((layer) => ridge(layer, [[150, 104], [186, 98], [214, 93], [240, 97], [268, 101], [300, 105]], 106, tones('#8fc4bd', '#a3d0c2', '#bddcc8'), { grain: 4 }))
  mirror(base, 105, 126, { deep: spread(4, '#a5dcc8', '#66bdbd', '#3f9fb0', '#2f86a0'), seed: 4, amount: 0.4, wobble: 0.7 })
  glints(base, 105, 126, hex('#fffbe0'), { seed: 5, share: 0.28, amount: 0.7 })

  add((layer) => {
    for (const [x, w] of [[54, 3], [92, 3], [128, 2], [350, 2], [384, 3], [424, 3]] as const) trunk(layer, [[x, 128], [x + 1, 108], [x, 84]], w, w * 0.7, BARK, x)
    const woods = [[20, 60, 44], [66, 74, 34], [108, 84, 26], [142, 93, 17], [462, 60, 46], [412, 74, 34], [368, 84, 26], [334, 94, 17]] as const
    leaves(layer, woods.map(([x, y, r]) => ({ x, y, r, flat: 0.9 })), LEAF.slice(1, 6), 'back', { density: 0.18 })
  }, haze(hex('#a6d8bd'), 0.42))

  const shore = (x: number) => 122 + ((x - 240) / 240) ** 2 * 3 + (noise(x / 15, 1, 5) - 0.5) * 5
  const pool = (x: number, y: number) => ((x - 118) / 62) ** 2 + ((y - 226) / 19) ** 2 + (noise(x / 13, y / 7, 8) - 0.5) * 0.55 < 1
  add((layer) => ground(layer, MOSS, { top: 116, horizon: 94, seed: 71, scale: 1.3, bias: 0.46, edge: 0.4, flat: 0.62 }, (x, y) => y >= shore(x)))
  base.each((color, x, y) => {
    const depth = y - shore(x)
    if (depth < 0) return undefined
    if (depth < 2) return hex('#f3e6b4')
    if (depth < 5) return mix(color, hex('#e2d49a'), 0.75)
    // Sun reaches the middle of the clearing
    const spot = Math.hypot((x - 240) / 138, (y - 190) / 44) + (noise(x / 15, y / 6, 14) - 0.5) * 0.2
    return spot < 0.56 ? mix(color, LIGHT, 0.46) : spot < 0.8 ? mix(color, LIGHT, 0.3) : spot < 1 ? mix(color, LIGHT, 0.14) : undefined
  })
  mirror(base, 206, 247, { deep: spread(4, '#63b5b0', '#3f93a0', '#2c7690', '#215d7c'), seed: 9, amount: 0.5, wobble: 0.5, inside: pool })
  base.each((color, x, y) => {
    if (pool(x, y)) return pool(x, y - 2) ? undefined : mix(color, hex('#1f4f66'), 0.5)
    return pool(x, y - 1) || pool(x, y + 1) || pool(x - 1, y) || pool(x + 1, y) ? hex('#d8d69c') : undefined
  })
  glints(base, 206, 247, hex('#eafbe8'), { seed: 12, share: 0.2, amount: 0.6, inside: pool })

  // Old marker stone with the tide spiral
  shadow(base, 334, 146, 26, 4, LEAF[0]!, 0.4)
  add((layer) => {
    rock(layer, [[312, 146], [309, 118], [314, 94], [326, 86], [339, 91], [345, 112], [346, 146]], STONE, { seed: 6, grain: 8, tall: 1.5, cap: 0.12 })
    const spiral = Array.from({ length: 40 }, (_, i): Point => [327 + Math.cos(i / 3.4) * (1 + i * 0.22), 112 + Math.sin(i / 3.4) * (1 + i * 0.26)])
    layer.line(spiral, STONE[1]!, 1.6)
    leaves(layer, [{ x: 322, y: 90, r: 7, flat: 0.5 }, { x: 337, y: 95, r: 6, flat: 0.6 }, { x: 314, y: 143, r: 7, flat: 0.6 }, { x: 343, y: 144, r: 6, flat: 0.6 }], MOSS, 'marker', { density: 0.3, big: 1 })
  })
  // Driftwood
  shadow(base, 398, 186, 46, 5, LEAF[0]!, 0.4)
  add((layer) => {
    const bark = tint(BARK, '#d8c9a4', 0.25)
    layer.line(curve([[354, 183], [380, 178], [412, 180], [444, 174]], 12), bark[0]!, (t) => 13 - t * 4)
    layer.line(curve([[354, 182], [380, 177], [412, 179], [444, 173]], 12), (x, y) => pick(bark, 0.6 + (noise(x / 9, y / 1.6, 5) - 0.5) * 0.5), (t) => 11 - t * 4)
    layer.line(curve([[354, 178], [380, 173], [412, 175], [444, 170]], 12), bark[4]!, 2)
    layer.line(curve([[408, 176], [418, 162], [430, 156]], 8), bark[2]!, (t) => 5 - t * 3)
    layer.line(curve([[407, 174], [417, 161], [429, 155]], 8), bark[4]!, 1.4)
    layer.ellipse(354, 182, 4.5, 6, bark[4]!)
    layer.ellipse(354, 182, 2.4, 3.6, bark[2]!)
    leaves(layer, [{ x: 376, y: 174, r: 7, flat: 0.45 }, { x: 394, y: 176, r: 6, flat: 0.45 }], MOSS, 'log', { density: 0.32, big: 1 })
  })

  // Small things around the edge, none in the light
  const aside = (x: number, y: number) => Math.hypot((x - 240) / 150, (y - 192) / 58) > 1 && !pool(Math.round(x), Math.round(y)) && y > 130
  pebbles(base, 46, 132, [LEAF[1]!, STONE[1]!, STONE[3]!, STONE[5]!], 'enc', aside)
  add((layer) => {
    for (let i = 0; i < 74; i++) {
      const [x, y] = [noise(i, 1, 81) * 640 - 80, 134 + noise(i, 2, 81) ** 1.2 * 134]
      if (aside(x, y)) tuft(layer, x, y, 4 + (y - 130) / 15, MOSS.slice(1), `e${i}`)
    }
    for (let i = 0; i < 40; i++) {
      const [x, y] = [Math.round(noise(i, 1, 91) * 640 - 80), Math.round(136 + noise(i, 2, 91) * 126)]
      if (aside(x, y)) layer.sprite(['.w.', 'wow', '.w.'], { w: i % 3 ? hex('#fffbe8') : hex('#ffb3b8'), o: hex('#f0b84f') }, x, y)
    }
  })

  // Near frame
  add((layer) => {
    trunk(layer, [[18, 284], [24, 200], [16, 120], [30, 40], [48, -8]], 17, 11, BARK, 3)
    trunk(layer, [[26, 70], [70, 34], [128, 20], [178, 24]], 7, 1.6, BARK, 5)
    trunk(layer, [[464, 284], [454, 204], [466, 120], [452, 50], [438, -8]], 18, 11, BARK, 4)
    trunk(layer, [[456, 74], [414, 38], [356, 22], [312, 28]], 7, 1.6, BARK, 6)
    const crown = [[0, 8, 36], [44, -2, 32], [88, 4, 26], [128, 6, 21], [164, 12, 15], [190, 20, 9], [480, 8, 38], [434, -2, 32], [390, 4, 26], [350, 8, 20], [318, 14, 14], [298, 20, 9], [20, 30, 26], [66, 16, 26], [108, 14, 20], [146, 12, 16], [178, 14, 13], [462, 32, 26], [412, 18, 26], [370, 14, 20], [334, 12, 16]] as const
    leaves(layer, crown.map(([x, y, r]) => ({ x, y, r, flat: 0.8 })), tint(LEAF.slice(0, 6), '#3b8a5e', 0.3), 'crown', { density: 0.16, big: 3 })
  })
  add((layer) => {
    CHARMS.forEach(({ rows, inks: colors }, i) => {
      const [x, y, long] = [[124, 26, 22], [160, 24, 34], [324, 26, 30], [360, 26, 18]][i] as [number, number, number]
      layer.line([[x, y], [x, y + long]], BARK[1]!)
      layer.sprite(rows, colors, x - 4, y + long)
    })
  })
  // Slanting light, two soft steps
  for (const [x, w, amount] of [[128, 34, 0.12], [184, 22, 0.1], [226, 42, 0.13]] as const) for (const inset of [0, 5])
    base.poly([[x + inset, 0], [x + w - inset, 0], [x + w * 1.5 + 78 - inset, 196], [x + 78 + inset, 196]], (px, py) => mix(base.color(px, py), LIGHT, amount * (1 - py / 230)))
  add((layer) => {
    for (const [x, y, s] of [[52, 252, 34], [8, 226, 26], [16, 274, 34], [94, 276, 28], [430, 246, 32], [474, 226, 28], [462, 276, 38], [398, 276, 26]] as const) fern(layer, x, y, s, LEAF.slice(1), `f${x}`)
    rock(layer, [[166, 252], [168, 240], [178, 234], [190, 236], [198, 246], [198, 254]], STONE, { seed: 9, grain: 5 })
    leaves(layer, [{ x: 180, y: 237, r: 6, flat: 0.5 }], MOSS, 'rock', { density: 0.3, big: 1 })
    layer.sprite(['..ss..', '.sSsS.', 'sSsSsS', 'sSsSsS', '.sSsS.'], { s: hex('#ffd9c4'), S: hex('#ec8a78') }, 204, 248)
  })
  for (const [x, y] of [[214, 128], [262, 112], [244, 150], [288, 140], [196, 106], [276, 166], [228, 92]] as const) base.dot(x, y, LIGHT)
  return base
}
