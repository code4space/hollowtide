import { hex, type RGB } from '../../kit/color.ts'
import { bunting, post } from '../kit/built.ts'
import { noise, random } from '../kit/chance.ts'
import { mix, pick, spread, tones, type Ramp } from '../kit/color.ts'
import { curve, scene, type Layer } from '../kit/layer.ts'
import { turned } from '../kit/landmarks.ts'
import { glints, glow, haze, mirror } from '../kit/light.ts'
import { cloud, ground, pebbles, shadow, sky } from '../kit/nature.ts'

const STONE = spread(7, '#6a4f6e', '#8a6a7c', '#ad8a88', '#ccaa95', '#e6c8a4', '#f8e4bd')
const SAND = spread(7, '#c79a72', '#d3a97d', '#ddb78a', '#e6c498', '#edd0a7', '#f4ddb8')
const WOOD = spread(6, '#4a2c42', '#6b4048', '#905a50', '#b67f60', '#d8a67a', '#f0cd9c')
const FLAGS: Ramp[] = [tones('#b2443f', '#df6b4e', '#f79a6a'), tones('#2c6a86', '#4397a8', '#83c8c4'), tones('#c98a3c', '#f0b84f', '#ffe08a'), tones('#cfc0b4', '#efe3d0', '#fffaf0')]
const COATS: RGB[] = ['#8c5a6c', '#a86a62', '#6f6a8c', '#5f7f94', '#b58a68', '#7a5a7e', '#c0a07c', '#6a8a84'].map(hex)
const SKINS: RGB[] = ['#d9a583', '#b97f68', '#8f5f5c', '#e6bd98'].map(hex)
const HAIRS: RGB[] = ['#4a3048', '#6b4448', '#8f6250', '#3f3a5c', '#c09468'].map(hex)

// The bowl: low in the middle, tall at the sides
const foot = (x: number) => 119 + ((x - 240) / 240) ** 2 * 26
const rim = (x: number) => 92 - Math.abs((x - 240) / 240) ** 1.7 * 62
const ROWS = 6

function stands(layer: Layer) {
  layer.fill(0, 20, 479, 150, (x, y) => {
    const [low, high] = [foot(x), rim(x)]
    if (y > low || y < high) return undefined
    const v = (low - y) / (low - high)
    const lightSide = x < 240 ? -0.12 : 0.08
    if (v < 0.24) return pick(STONE, 0.66 + lightSide - (v > 0.2 ? -0.24 : 0) - (Math.floor(x / 14 + Math.floor(v * 12)) % 5 === 0 ? 0.1 : 0) - (v < 0.04 ? 0.24 : 0))
    if (v > 0.95) return pick(STONE, 0.92 + lightSide)
    const row = ((v - 0.24) / 0.71) * ROWS
    return pick(STONE, 0.4 + lightSide + (row % 1 > 0.62 ? 0.18 : 0) - (row % 1 < 0.14 ? 0.12 : 0))
  })
  // The crowd stays quieter than the fight
  const next = random('crowd')
  for (let row = ROWS - 1; row >= 0; row--) {
    for (let x = 2; x < 478;) {
      const [low, high] = [foot(x), rim(x)]
      const size = 0.75 + Math.abs((x - 240) / 240) * 1.1
      const y = low - (0.24 + ((row + 0.2) / ROWS) * 0.71) * (low - high)
      if (next() > 0.24 && Math.abs(x - 240) > 42) {
        const [coat, skin, hair] = [COATS[Math.floor(next() * 8)]!, SKINS[Math.floor(next() * 4)]!, HAIRS[Math.floor(next() * 5)]!]
        const [w, h] = [Math.max(2, Math.round(3.4 * size)), Math.max(2, Math.round(3 * size))]
        layer.rect(x, y - h, w, h, coat)
        layer.rect(x, y - h, 1, h, mix(coat, hex('#fff0cf'), 0.35))
        const head = Math.max(1, Math.round(1.9 * size))
        layer.rect(x + (w - head) / 2, y - h - head, head, head, skin)
        layer.rect(x + (w - head) / 2, y - h - head, head, Math.max(1, Math.round(head / 2.4)), hair)
        if (next() > 0.93) {
          const flag = FLAGS[Math.floor(next() * 4)]!
          layer.rect(x + w, y - h - head - 4, 1, 6, WOOD[1]!)
          layer.rect(x + w + 1, y - h - head - 4, 3, 2, flag[1]!)
        }
      }
      x += Math.round(4.4 * size + next() * 2)
    }
  }
}

export function arena() {
  const { base, add } = scene(480, 270)
  sky(base, 104, spread(14, '#3a86b8', '#64acc9', '#9accd0', '#d5e3c8', '#fbe2b0', '#ffc98e'), { x: 240, width: 170, pull: 0.12 })
  const clouds = tones('#d59a94', '#efbfa0', '#fbdcb4', '#fff2d4', '#fffbee')
  cloud(base, 132, 66, 120, 30, clouds, 'a')
  cloud(base, 344, 58, 130, 34, clouds, 'b')
  cloud(base, 246, 30, 70, 13, clouds, 'c')

  // Sea and the still wave beyond the gate
  add((layer) => {
    layer.poly(curve([[204, 104], [222, 101], [233, 95], [238, 87], [235, 82], [229, 83], [225, 88], [229, 77], [239, 71], [251, 73], [263, 84], [282, 104]], 8), (x, y) => pick(tones('#4f86ab', '#5f98b6', '#79b0c0', '#a5d0ca'), 0.98 - (y - 70) / 60 - Math.max(0, 1 - Math.hypot(x - 243, y - 90) / 13) * 0.6 - (noise(x / 2.4 + y / 9, y / 11, 3) > 0.66 ? 0.22 : 0)))
    layer.line(curve([[225, 88], [229, 77], [239, 71], [251, 73], [259, 79]], 8), hex('#fffbee'), 2.4)
  }, haze(hex('#f6dcb4'), 0.24))
  mirror(base, 103, 122, { deep: spread(3, '#8cc4c4', '#5fa9b8', '#3f8fa8'), seed: 3, amount: 0.42, wobble: 0.7 })
  glints(base, 103, 122, hex('#fff6da'), { seed: 5, share: 0.26, amount: 0.6 })
  add((layer) => stands(layer), (layer) => layer.each((_c, x, y) => {
    // Open water gate
    if (Math.abs(x - 240) < 31 && y < foot(x)) layer.data[(y * layer.width + x) * 4 + 3] = 0
    return undefined
  }))
  add((layer) => {
    for (const x of [24, 74, 124, 172, 308, 356, 406, 456]) {
      const top = rim(x) - 20 - Math.abs(x - 240) / 14
      post(layer, x, top, rim(x) + 2, WOOD, 2)
      const flag = FLAGS[[0, 3, 2, 0, 0, 2, 3, 0][(x / 50) | 0] ?? 0]!
      const size = 9 + Math.abs(x - 240) / 26
      for (let i = 0; i < size * 1.7; i++) layer.rect(x + 2 + i, top + 1 + Math.sin(i / 3 + x) * 1.2 + i * 0.18, 1, Math.max(1, size * 0.62 * (1 - i / (size * 1.8))), flag[Math.sin(i / 3 + x) > 0.3 ? 2 : 1]!)
    }
  })

  // Gate towers with shell lamps
  add((layer) => {
    for (const x of [204, 276]) {
      turned(layer, x, 122, 62, { ramp: STONE, half: (v) => (v < 0.06 ? 11 : v > 0.94 ? 11 : 9 - v), mark: (u, v, tone) => tone - ((v * 11) % 1 < 0.14 ? 0.14 : 0) - ((u * 2 + Math.floor(v * 11) * 0.5 + 9) % 1 < 0.1 ? 0.1 : 0) })
      layer.poly([[x - 12, 60], [x, 42], [x + 12, 60]], (px, py) => pick(FLAGS[0]!, 0.9 - (px - x + 12) / 30 - (py % 3 === 0 ? 0.2 : 0)))
      layer.rect(x - 2, 78, 4, 7, hex('#4a3352'))
    }
    // Lintel shaped like a tide
    layer.line(curve([[212, 70], [226, 63], [240, 61], [254, 63], [268, 70]], 8), STONE[1]!, 7)
    layer.line(curve([[212, 69], [226, 62], [240, 60], [254, 62], [268, 69]], 8), STONE[5]!, 4)
    layer.ellipse(240, 60, 7.5, 7.5, STONE[1]!)
    layer.ellipse(240, 60, 6.3, 6.3, hex('#f4c25c'))
    layer.ellipse(242.6, 58.6, 5, 5, hex('#8a5a62'))
  })

  add((layer) => ground(layer, SAND, { top: 118, horizon: 92, seed: 63, scale: 1.5, bias: 0.58, edge: 0.26, flat: 0.6 }, (x, y) => y > foot(x) || (Math.abs(x - 240) < 31 && y > 119)))
  base.each((color, x, y) => (y > foot(x) && y < foot(x) + 4 ? mix(color, STONE[0]!, 0.34 - (y - foot(x)) * 0.06) : undefined))
  // Inlaid ring and tide spiral, worn into the sand
  const inlay = hex('#b98a68')
  for (let i = 0; i < 1500; i++) {
    const angle = (i / 1500) * Math.PI * 2
    for (const [rx, ry, amount] of [[196, 58, 0.5], [193, 57, 0.5], [180, 52, 0.28]] as const) {
      const [x, y] = [Math.round(240 + Math.cos(angle) * rx), Math.round(199 + Math.sin(angle) * ry)]
      if (noise(x / 9, y / 5, 6) > 0.3) base.dot(x, y, mix(base.color(x, y), inlay, amount * 0.6))
    }
    const t = i / 1500
    const [sx, sy] = [240 + Math.cos(t * 15) * (8 + t * 58), 199 + Math.sin(t * 15) * (8 + t * 58) * 0.3]
    if (noise(sx / 9, sy / 5, 7) > 0.34) base.rect(Math.round(sx), Math.round(sy), 2, 1, mix(base.color(Math.round(sx), Math.round(sy)), inlay, 0.22))
  }
  pebbles(base, 26, 150, [SAND[0]!, STONE[2]!, STONE[4]!, STONE[6]!], 'arena', (x) => Math.abs(x - 240) > 150, 0.8)

  add((layer) => {
    bunting(layer, [193, 70], [126, 56], 9, WOOD[0]!, FLAGS, 5, 8)
    bunting(layer, [287, 70], [354, 56], 9, WOOD[0]!, FLAGS, 5, 8)
  })
  // Near frame
  add((layer) => {
    for (const [x, y] of [[14, 236], [462, 236]] as const) {
      shadow(base, x + 8, y + 1, 18, 4, STONE[0]!, 0.5)
      turned(layer, x, y, 62, { ramp: STONE, half: (v) => (v < 0.12 || v > 0.9 ? 12 : 9), mark: (_u, v, tone) => tone - (Math.abs(v - 0.12) < 0.02 || Math.abs(v - 0.9) < 0.02 ? 0.3 : 0) })
      // Tide fire in a bronze bowl
      turned(layer, x, y - 61, 8, { ramp: tones('#5a3548', '#93583f', '#cf8f4a', '#f6cf78'), half: (v) => 4 + v * 7 })
      layer.sprite(['....a....', '...ab....', '..abb..a.', '..abcb.a.', '.abccbab.', '.abcdcbb.', 'abcddcbb.', 'abcdddcba', '.bcdddcb.'], { a: hex('#e8583c'), b: hex('#ff9440'), c: hex('#ffd066'), d: hex('#fff6c8') }, x - 4, y - 77)
      glow(base, x, y - 72, 26, hex('#ff9d4a'), { strength: 0.4 })
    }
  })
  return base
}
