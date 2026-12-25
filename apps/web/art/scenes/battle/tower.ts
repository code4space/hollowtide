import { hex, type RGB } from '../../kit/color.ts'
import { barrel, crate, lantern, rope } from '../kit/built.ts'
import { noise } from '../kit/chance.ts'
import { mix, pick, spread, tones, type Ramp } from '../kit/color.ts'
import { curve, Layer, scene, type Point } from '../kit/layer.ts'
import { glow } from '../kit/light.ts'
import { flagstones, shadow, sky, stars, streak } from '../kit/nature.ts'

const STONE = spread(7, '#2a2142', '#3c2f55', '#524168', '#6b5779', '#887189', '#a98f9a')
const FLOOR = spread(7, '#4b3d62', '#594a6e', '#68577a', '#776585', '#877590', '#99879d')
const WOOD = spread(6, '#2a1a34', '#47293e', '#6b3f49', '#935b52', '#bd835f', '#e6b67c')
const CHALK = hex('#e6dcd2')
const [INK, AMBER] = [hex('#1a1230'), hex('#ffa244')]
const LAMP = { iron: hex('#1d1732'), glass: hex('#ffb24f'), core: hex('#fff6c9') }
const CLOTHS: Ramp[] = [
  tones('#7a3a4a', '#c05a4e', '#ee8a5f'), tones('#1f4a4c', '#3a7a62', '#7cb277'), tones('#6a1f38', '#b23a3c', '#ea6f45'),
  tones('#3a4a8c', '#6f86c6', '#b4c4ec'), tones('#1f3f78', '#2f7a9c', '#79c6bd'),
]
// Bell, lamp, flame, arrow, moon: one sign per island
const SIGNS = [
  ['..a..', '.aaa.', '.aaa.', '.aaa.', 'aaaaa', '..a..'], ['.aaa.', 'a...a', 'a.a.a', 'a.a.a', '.aaa.', '..a..'], ['..a..', '.aa..', '.aaa.', 'aa.aa', 'a...a', '.aaa.'],
  ['..a..', '.aaa.', 'a.a.a', '..a..', '..a..', '.a.a.'], ['.aa..', 'aa...', 'a....', 'a....', 'aa..a', '.aaa.'],
]

const ANCHOR = ['..a..', '.aaa.', '..a..', 'a.a.a', 'a.a.a', '.aaa.']

const arch = (cx: number, top: number, half: number, sill: number) => (x: number, y: number) => {
  if (y > sill || Math.abs(x - cx) > half) return false
  return y >= top + half || ((x - cx) / half) ** 2 + ((y - top - half) / half) ** 2 <= 1
}

function banner(layer: Layer, x: number, y: number, cloth: Ramp, sign: readonly string[]) {
  layer.rect(x - 1, y - 1, 16, 2, WOOD[3]!)
  layer.fill(x, y + 1, x + 13, y + 40, (px, py) => {
    const [u, v] = [px - x, py - y - 1]
    if (v > 33 + Math.abs(u - 6.5) * 0.9) return undefined
    const fold = Math.sin(u * 0.95 + v * 0.05)
    return u < 1 || u > 12 ? cloth[0]! : cloth[fold > 0.55 ? 2 : fold < -0.6 ? 0 : 1]!
  })
  layer.sprite(sign, { a: hex('#ffe9b8') }, x + 5, y + 12)
}

function tally(layer: Layer, x: number, y: number, groups: number, ink: RGB) {
  for (let g = 0; g < groups; g++) {
    for (let i = 0; i < 4; i++) layer.rect(x + g * 11 + i * 2, y, 1, 6, ink)
    if (g % 3 !== 2) layer.line([[x + g * 11 - 1, y + 5], [x + g * 11 + 7, y]], ink)
  }
}

// Moth keeps the score up here
export function tower() {
  const { base, add } = scene(480, 270)
  const windows = [arch(240, 14, 37, 100), arch(98, 30, 22, 94), arch(382, 30, 22, 94)]
  const outside = scene(480, 270).base
  sky(outside, 104, spread(12, '#0e1238', '#1a2055', '#2f2f75', '#58468f', '#a0608f', '#ef9a86'), { x: 262, width: 90, pull: 0.1 })
  stars(outside, 80, 420, tones('#5f66ac', '#a9b0e2', '#fff6e0'), 'tower')
  outside.ellipse(222, 40, 9, 9, hex('#fff3cf'))
  outside.ellipse(226, 37, 8.2, 8.2, (x, y) => (y < 35 ? hex('#161b4c') : x % 2 ? hex('#1f2560') : hex('#1a2055')))
  glow(outside, 220, 42, 26, hex('#8f8fd4'), { strength: 0.5, soft: true })
  streak(outside, 262, 72, 80, tones('#f0a08a', '#a8608f', '#5a4690'), 'w', 4)
  streak(outside, 90, 74, 70, tones('#f0a08a', '#a8608f', '#5a4690'), 'v', 3)
  streak(outside, 390, 66, 60, tones('#a8608f', '#5a4690'), 'u', 3)
  // The held wave, seen from above
  outside.poly(curve([[216, 101], [238, 96], [250, 84], [246, 78], [240, 82], [246, 74], [258, 72], [270, 82], [282, 101]], 8), (_x, y) => mix(hex('#4f7fa8'), hex('#9a6a98'), Math.max(0, (y - 78) / 26)))
  outside.line(curve([[240, 82], [246, 74], [258, 72], [268, 80]], 8), hex('#ffd9c9'), 1.6)
  outside.rect(0, 97, 480, 8, hex('#6a5590'))
  for (let x = 60; x < 420; x += 1) if (noise(x / 9, 1, 3) > 0.62) outside.rect(x, 97 + (x % 5), 5, 1, hex('#d8889a'))

  add((layer) => {
    layer.fill(0, 0, 479, 124, (x, y) => {
      if (windows.some((inside) => inside(x, y))) return outside.color(x, y)
      const row = Math.floor(y / 9)
      const along = x + (row % 2) * 11 + noise(row, 1, 5) * 6
      const seam = y % 9 === 0 || Math.floor(along) % 22 === 0
      const worn = noise(Math.floor(along / 22), row, 3) - 0.5
      const side = Math.abs(x - 240) / 240
      return pick(STONE, 0.44 + worn * 0.24 - (seam ? 0.15 : y % 9 === 1 ? -0.06 : 0) - side * side * 0.26 - Math.max(0, 26 - y) / 90)
    })
    // Deep reveals, lead bars, stone sills
    windows.forEach((inside, i) => {
      const [cx, half, sill] = [[240, 37, 100], [98, 22, 94], [382, 22, 94]][i] as [number, number, number]
      const outer = arch(cx, i ? 26 : 9, half + 5, sill)
      layer.fill(cx - half - 6, 0, cx + half + 6, sill, (x, y) => {
        if (!outer(x, y) || inside(x, y)) return undefined
        if (!outer(x - 1, y) || !outer(x, y - 1)) return STONE.at(-1)!
        return pick(STONE, x < cx ? 0.62 : 0.9)
      })
      for (const u of i ? [0] : [-0.36, 0.36]) layer.line([[cx + u * half, i ? 30 : 16], [cx + u * half, sill]], INK, 2)
      for (const y of i ? [54, 76] : [51, 76]) layer.rect(cx - half, y, half * 2, 1, INK)
      layer.rect(cx - half - 8, sill, half * 2 + 17, 3, STONE.at(-1)!)
      layer.rect(cx - half - 8, sill + 3, half * 2 + 17, 3, STONE[1]!)
    })
    CLOTHS.forEach((cloth, i) => banner(layer, [30, 152, 176, 290, 436][i]! - (i === 2 ? 1 : 0), i === 0 || i === 4 ? 34 : 30, cloth, SIGNS[i]!))
    banner(layer, 316, 30, tones('#8a5a3c', '#d99a45', '#ffd677'), ANCHOR)
    // Chalk scores
    const chalk = mix(CHALK, STONE[3]!, 0.32)
    tally(layer, 146, 84, 3, chalk)
    tally(layer, 150, 94, 2, chalk)
    tally(layer, 291, 84, 3, chalk)
    tally(layer, 440, 88, 3, chalk)
    tally(layer, 14, 90, 4, chalk)
    layer.sprite(['a.a..aaa', 'aaa....a', '.a...aaa', 'a.a..a..', '.....aaa'], { a: chalk }, 318, 94)
    // Skirting and pillars
    layer.rect(0, 112, 480, 3, STONE.at(-2)!)
    layer.rect(0, 115, 480, 9, (x, y) => pick(STONE, 0.3 - (x % 31 === 0 ? 0.2 : 0) - (y - 115) / 60))
    for (const x of [6, 128, 340, 462]) {
      layer.rect(x, 0, 12, 122, (px, py) => pick(STONE, 0.95 - ((px - x) / 12) * 0.85 - (py % 24 === 0 ? 0.16 : 0)))
      layer.rect(x - 3, 116, 18, 8, (px) => pick(STONE, 0.95 - ((px - x + 3) / 18) * 0.8))
      layer.rect(x - 2, 12, 16, 5, (px) => pick(STONE, 1 - ((px - x + 2) / 16) * 0.7))
    }
  })
  add((layer) => flagstones(layer, FLOOR, { top: 124, horizon: 88, seed: 33, scale: 1.3, bias: 0.5, edge: 0.55, flat: 0.62 }))
  shadow(base, 240, 124, 260, 4, INK, 0.4)
  // Chalk ring, rubbed by many feet
  for (let i = 0; i < 900; i++) {
    const angle = (i / 900) * Math.PI * 2
    for (const [rx, ry] of [[172, 50], [158, 45]] as const) {
      const [x, y] = [Math.round(240 + Math.cos(angle) * rx), Math.round(198 + Math.sin(angle) * ry)]
      if (noise(x / 7, y / 4, 6) > 0.4) base.dot(x, y, mix(base.color(x, y), CHALK, 0.26))
    }
  }
  // Moonlight, one patch for each pane
  for (const [from, to] of [[0.02, 0.32], [0.36, 0.66], [0.7, 0.98]] as const) for (const [near, far] of [[0, 0.34], [0.39, 0.72], [0.77, 1]] as const) {
    const at = (u: number, v: number): Point => [214 + v * 26 + u * (52 + v * 30), 134 + v * 82]
    base.poly([at(from, near), at(to, near), at(to, far), at(from, far)], (x, y) => mix(base.color(x, y), hex('#a9a6ea'), 0.24 - near * 0.1))
  }

  const lights: Point[] = []
  add((layer) => {
    // Candle wheel
    layer.line([[240, 0], [240, 10]], INK)
    for (const [x, y] of [[64, 24], [416, 24], [178, 16], [302, 16]] as const) {
      layer.line([[x, 0], [x, y]], INK)
      lantern(layer, x, y, LAMP)
      lights.push([x, y + 3])
    }
    crate(layer, 22, 142, 18, WOOD)
    crate(layer, 38, 141, 13, WOOD)
    crate(layer, 27, 125, 11, WOOD)
    barrel(layer, 440, 142, 15, 20, WOOD, STONE[4]!)
    barrel(layer, 424, 139, 12, 16, WOOD, STONE[4]!)
    // Stub of chalk, folded blanket, candles
    for (const [x, y] of [[33, 114], [430, 123], [447, 122]] as const) {
      layer.rect(x, y - 4, 2, 4, CHALK)
      layer.dot(x, y - 5, hex('#ffe9a0'))
      lights.push([x, y - 5])
    }
    layer.poly([[52, 142], [56, 134], [80, 134], [84, 142]], (x, y) => CLOTHS[0]![(x + y) % 7 < 2 ? 2 : 1]!)
  })
  add((layer) => {
    // Near frame: curtain and ropes
    for (const side of [-1, 1]) {
      const x = side < 0 ? -2 : 481
      layer.fill(side < 0 ? 0 : 440, 0, side < 0 ? 40 : 479, 269, (px, py) => {
        const reach = 20 + Math.sin(py / 52) * 7 - Math.max(0, 40 - Math.abs(py - 168)) * 0.24
        const inward = (px - x) * -side
        if (inward > reach) return undefined
        return pick(CLOTHS[2]!.concat([hex('#f7a070')]), 0.36 + Math.sin(inward * 0.72 + py * 0.012) * 0.3 - inward / 90)
      })
      layer.rect(side < 0 ? 0 : 465, 166, 15, 3, hex('#e8b75c'))
      rope(layer, [side < 0 ? 14 : 465, 169], [side < 0 ? 12 : 467, 190], 0, hex('#e8b75c'), 2)
    }
  })
  for (const [x, y] of lights) glow(base, x, y, y < 60 ? 34 : 15, AMBER, { strength: 0.55, rings: 5 })
  // Dust in the light
  for (let i = 0; i < 16; i++) base.dot(214 + noise(i, 1, 90) * 60 + i, 104 + noise(i, 2, 90) * 60, hex('#a99cc4'))
  return base
}
