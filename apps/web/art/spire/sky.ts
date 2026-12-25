import { hex, type RGB } from '../kit/color.ts'
import { gull, tower } from '../scenes/kit/built.ts'
import { fbm, noise, random } from '../scenes/kit/chance.ts'
import { bayer, dither, mix, spread, tones, type Ramp } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'
import { glow } from '../scenes/kit/light.ts'
import { cloud, ridge, streak } from '../scenes/kit/nature.ts'

export const WIDTH = 760
// Middle 240 starts here
export const SIDE = 260
export const HEIGHT = 1860
// Sea height from the picture foot
const HORIZON = 98

const AIR: [altitude: number, color: string][] = [
  [98, '#fbf2d2'], [140, '#d9efe6'], [220, '#9fd6ee'], [330, '#6fb5e6'], [420, '#86aee4'], [490, '#b9b3e0'], [560, '#eebfc0'], [640, '#f8b48f'], [730, '#ee8b80'],
  [830, '#c56a8e'], [940, '#8a5597'], [1050, '#573f8c'], [1170, '#33306f'], [1320, '#1f2558'], [1500, '#141a45'], [1700, '#0e1236'], [1860, '#0c0f30'],
]
const BANDS: Ramp = Array.from({ length: 72 }, (_, i) => {
  const altitude = HORIZON + (i / 71) * (HEIGHT - HORIZON)
  const next = Math.max(1, AIR.findIndex(([at]) => at >= altitude))
  const [[low, from], [high, to]] = [AIR[next - 1]!, AIR[next]!]
  return mix(hex(from), hex(to), (altitude - low) / (high - low))
})
const SEA = spread(8, '#bfe3dc', '#86cdd6', '#55aecb', '#3b8fb8', '#2f77a4')

const DAY = tones('#a9cbe6', '#c5def0', '#e2eff5', '#f8f8f0', '#fffdf2')
const LATE = tones('#b493c8', '#d9a5c0', '#f3bfae', '#fbdcb6', '#fff3d2')
const EVENING = tones('#6a4a8c', '#93578f', '#c46c8d', '#f08f86', '#ffc79a')
const NIGHTFALL = tones('#2c2c68', '#3d3a7c', '#54498f', '#75609f')

const y = (altitude: number) => HEIGHT - altitude

function sparkle(layer: Layer, from: number, to: number, count: number, seed: string, inks: Ramp) {
  const next = random(seed)
  for (let i = 0; i < count; i++) {
    const [x, at, rank] = [Math.floor(next() * WIDTH), from + next() ** 0.7 * (to - from), next()]
    layer.dot(x, y(at), inks[rank > 0.8 ? 2 : rank > 0.45 ? 1 : 0]!)
    if (rank > 0.95) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) layer.dot(x + dx, y(at) + dy, inks[0]!)
  }
}

// Curtains of light over the last floors
function aurora(layer: Layer, altitude: number, reach: number, inks: readonly RGB[], phase: number) {
  for (let x = 0; x < WIDTH; x++) {
    const foot = y(altitude) + Math.sin(x / 23 + phase) * 16 + Math.sin(x / 9 + phase * 2) * 4
    const tall = reach * (0.55 + 0.45 * noise(x / 6, phase, 21))
    for (let up = 0; up < tall; up++) {
      const at = Math.round(foot - up)
      const power = (up < 4 ? up / 4 : 1 - up / tall) * 0.55
      const step = Math.floor((power + (bayer(x, at) - 0.5) * 0.12) * 8) / 8
      if (step > 0) layer.dot(x, at, mix(layer.color(x, at), inks[up / tall > 0.5 ? 1 : 0]!, step))
    }
  }
}

function farSea(layer: Layer) {
  layer.fill(0, y(HORIZON), WIDTH - 1, HEIGHT - 1, (x, py) => {
    const near = (py - y(HORIZON)) / HORIZON
    const ripple = noise(x / (4 + near * 22), py / (0.8 + near * 1.4), 5)
    if (ripple > 0.8 - near * 0.06) return mix(SEA[0]!, hex('#ffffff'), 0.4)
    return dither(SEA, near * 1.15 + (ripple - 0.5) * 0.16, x, py)
  })
}

// The Held Tide, a day's sail away
function wave(layer: Layer) {
  const face: Point[] = [[186, 98], [199, 101], [208, 110], [210, 121], [205, 126], [200, 121]]
  const back: Point[] = [[262, 98], [246, 121], [232, 136], [218, 141], [206, 136], [200, 121]]
  const flip = (points: readonly Point[]) => curve(points.map(([x, at]): Point => [SIDE + x, y(at)]), 8)
  const [front, crest] = [flip(face), flip(back)]
  layer.poly([...front, ...[...crest].reverse()], (x, py) => dither(spread(6, '#74aed2', '#93c6de', '#b4dbe5', '#d9efe9'), 0.3 + (y(98) - py) / 60 - Math.max(0, 12 - Math.hypot(x - SIDE - 204, py - y(116))) / 22, x, py))
  layer.line(crest, hex('#f7fbf4'), (t) => 1 + Math.sin(t * Math.PI) * 2.4)
  for (const [i, long] of [[14, 9], [22, 16], [30, 12]] as const) {
    const [x, py] = crest[i]!
    layer.line([[x, py], [x - 2, py + long * 0.5], [x - 6, py + long]], hex('#e6f5ee'))
  }
}

type Mass = readonly [x: number, altitude: number, width: number, height: number, ramp: Ramp, seed: string]
const CLOUDS: readonly Mass[] = [
  [30, 168, 78, 26, DAY, 'low'], [214, 236, 84, 30, DAY, 'tower'], [18, 318, 70, 24, DAY, 'left'], [120, 372, 96, 20, DAY, 'behind'], [222, 420, 72, 26, DAY, 'peak'],
  [26, 500, 82, 30, LATE, 'gold'], [220, 560, 88, 32, LATE, 'rose'], [200, 668, 70, 20, LATE, 'thin'],
  [-190, 196, 130, 44, DAY, 'bank'], [-80, 262, 92, 30, DAY, 'drift'], [350, 176, 120, 38, DAY, 'shore'], [450, 290, 128, 46, DAY, 'heap'], [320, 356, 90, 26, DAY, 'loose'], [-210, 366, 116, 40, DAY, 'west'], [-90, 436, 104, 30, DAY, 'slow'],
  [430, 470, 130, 42, LATE, 'east'], [-180, 556, 140, 44, LATE, 'ember'], [340, 620, 110, 32, LATE, 'fade'], [-90, 640, 90, 24, LATE, 'calm'],
]
type Strip = readonly [x: number, altitude: number, width: number, thick: number]
const EVENINGS: readonly Strip[] = [
  [60, 622, 120, 5], [22, 652, 90, 4], [200, 730, 130, 6], [40, 770, 110, 6], [214, 820, 90, 5], [110, 700, 120, 4],
  [-150, 690, 170, 6], [-210, 742, 130, 5], [-90, 806, 140, 6], [370, 700, 160, 6], [450, 780, 150, 5], [330, 846, 120, 5],
]
const NIGHTS: readonly Strip[] = [
  [30, 900, 120, 6], [210, 960, 110, 6], [40, 1060, 90, 5], [216, 1120, 80, 4], [30, 1200, 90, 4], [130, 1010, 120, 4],
  [-160, 890, 170, 6], [-110, 980, 130, 5], [-210, 1070, 120, 5], [380, 920, 170, 6], [450, 1030, 140, 5], [340, 1100, 110, 4], [-120, 1160, 100, 4],
]
const SHORES: readonly Point[][] = [
  [[-6, 99], [6, 106], [16, 109], [28, 104], [44, 98]], [[60, 98], [78, 103], [96, 98]],
  [[-270, 98], [-230, 106], [-196, 118], [-180, 119], [-160, 112], [-128, 106], [-96, 98]], [[-70, 98], [-52, 102], [-30, 98]],
  [[300, 98], [322, 104], [352, 107], [384, 103], [408, 98]], [[440, 98], [468, 112], [488, 124], [500, 114], [520, 104]],
]
const GULLS = [[22, 212], [33, 206], [207, 300], [222, 306], [200, 292], [16, 398], [214, 470], [-120, 160], [-108, 166], [-96, 158], [330, 236], [344, 230], [-60, 330], [380, 404]] as const

// Kiln Atoll never lets its fire go out
function kiln(layer: Layer, land: Ramp) {
  const [x, base] = [SIDE - 184, y(118)]
  for (const [at, tall] of [[-9, 13], [2, 19], [12, 10]] as const) layer.rect(x + at, base - tall, 4, tall, (px) => land[px === x + at ? 2 : 0]!)
  for (let i = 0; i < 46; i++) {
    const drift = i * 1.5 + Math.sin(i / 5) * 2
    layer.ellipse(x + 4 + drift, base - 20 - i * 0.62, 1.4 + i / 13, 1 + i / 20, mix(hex('#a3b9ca'), hex('#d3e3e6'), i / 46))
  }
  layer.rect(x + 2, base - 19, 4, 1, hex('#ffb070'))
}

function sails(layer: Layer) {
  const cloth = tones('#8fb4cc', '#dcebe8', '#fbfaee')
  for (const [x, at, tall] of [[-76, 90, 9], [286, 92, 7], [420, 84, 12]] as const) {
    layer.poly([[SIDE + x, y(at) - tall], [SIDE + x, y(at) - 1], [SIDE + x + tall * 0.7, y(at) - 1]], cloth[2]!)
    layer.poly([[SIDE + x - 1, y(at) - tall * 0.8], [SIDE + x - 1, y(at) - 1], [SIDE + x - tall * 0.4, y(at) - 1]], cloth[1]!)
    layer.rect(SIDE + x - tall * 0.5, y(at), tall * 1.2, 1, cloth[0]!)
  }
}

export function panorama() {
  const layer = new Layer(WIDTH, HEIGHT)
  layer.fill(0, 0, WIDTH - 1, HEIGHT - 1, (x, py) => dither(BANDS, (HEIGHT - py - HORIZON) / (HEIGHT - HORIZON), x, py, 0.45))
  sparkle(layer, 860, 1180, 210, 'first', tones('#8a6fae', '#c9a6cf', '#ffe9d6'))
  sparkle(layer, 1120, HEIGHT, 1250, 'deep', tones('#4d5298', '#a3aae0', '#fff6e0'))
  // Pale river of far stars
  layer.fill(0, 0, WIDTH - 1, y(1180), (x, py) => {
    const off = Math.abs(x - SIDE - 120 - Math.sin(py / 170) * 70 - (py - 340) * 0.5) / 46
    const dust = fbm(x / 15, py / 24, 8) - off * 0.4 - Math.max(0, 70 - py) / 200
    return dust > 0.34 ? mix(layer.color(x, py), hex('#6a62b4'), dust > 0.46 ? 0.3 : 0.16) : undefined
  })
  aurora(layer, 1500, 70, tones('#4fe0b0', '#5a78d8'), 0.4)
  aurora(layer, 1660, 84, tones('#58d8d0', '#8a5fd0'), 2.1)

  // Moon by the twenty-fifth floor
  const [mx, my] = [SIDE + 212, y(1240)]
  glow(layer, mx, my, 40, hex('#8f8fd4'), { strength: 0.45, soft: true })
  layer.ellipse(mx, my, 12.4, 12.4, (x, py) => (noise(x / 4, py / 4, 3) > 0.62 ? hex('#e3d4c0') : hex('#fff3cf')))
  layer.ellipse(mx + 6, my - 4, 11.4, 11.4, (x, py) => (Math.hypot(x - mx, py - my) <= 12.9 ? mix(BANDS[46]!, hex('#8f8fd4'), 0.2) : undefined))

  // Low sun by the twelfth
  const [sx, sy] = [SIDE + 36, y(640)]
  glow(layer, sx, sy, 62, hex('#ffb070'), { strength: 0.4, rings: 6, soft: true })
  layer.ellipse(sx, sy, 15.4, 15.4, hex('#fff0bd'))

  for (const [x, at, wide, tall, ramp, seed] of CLOUDS) cloud(layer, SIDE + x, y(at), wide, tall, ramp, seed)
  for (const [x, at, wide, thick] of EVENINGS) streak(layer, SIDE + x, y(at), wide, [...EVENING].reverse(), `e${at}`, thick)
  for (const [x, at, wide, thick] of NIGHTS) streak(layer, SIDE + x, y(at), wide, [...NIGHTFALL].reverse(), `n${at}`, thick)
  // One falling star
  for (let i = 0; i < 16; i++) layer.dot(SIDE + 44 - i, y(1400) + Math.round(i * 0.5), mix(BANDS[54]!, hex('#fff6e0'), 1 - i / 16))

  wave(layer)
  farSea(layer)
  const land = tones('#7fb0cf', '#93c1d9', '#a9d2df')
  for (const [i, shape] of SHORES.entries()) ridge(layer, shape.map(([x, at]): Point => [SIDE + x, y(at)]), y(97), land, { seed: 4 + i * 2, grain: 4 })
  tower(layer, SIDE + 14, y(107), 11, land, hex('#f7fbf0'))
  kiln(layer, land)
  sails(layer)
  for (const x of [184, 236]) for (let i = 0; i < 26; i++) layer.dot(SIDE + x + i - 6, y(97) + (i % 5 === 0 ? 1 : 0), hex('#f7fbf4'))
  for (const [x, at] of GULLS) gull(layer, SIDE + x, y(at), hex('#ffffff'), hex('#6d92b8'))
  return layer
}

// Stars that somebody once joined up
const SIGNS: readonly (readonly Point[])[] = [
  // The whale
  [[40, 120], [66, 100], [104, 92], [140, 104], [164, 124], [186, 112], [204, 122], [186, 112], [198, 92], [186, 112], [164, 124], [128, 140], [80, 142], [40, 120]],
  // The ship
  [[560, 330], [580, 356], [646, 356], [668, 328], [560, 330], [612, 330], [612, 262], [654, 316], [612, 318], [612, 270], [578, 318], [612, 318]],
  // The lantern
  [[300, 392], [300, 408], [286, 420], [282, 452], [292, 466], [308, 466], [318, 452], [314, 420], [300, 408]],
]
// Repeats for every floor above the picture
export function deepSky() {
  const [wide, tall] = [WIDTH, 480]
  const layer = new Layer(wide, tall)
  const cloudy = (x: number, py: number) => noise(x / 47.5, py / 40, 31, 16) * 0.55 + noise(x / 19, py / 16, 32, 40) * 0.3 + noise(x / 9.5, py / 8, 33, 80) * 0.15
  layer.fill(0, 0, wide - 1, tall - 1, (x, py) => {
    const dust = cloudy(x, py)
    return dust > 0.56 ? mix(BANDS.at(-1)!, hex(x + py > 620 ? '#4a6aa8' : '#6a55a8'), dust > 0.68 ? 0.26 : dust > 0.62 ? 0.18 : 0.1) : BANDS.at(-1)!
  })
  const next = random('far')
  const inks = tones('#4d5298', '#a3aae0', '#fff6e0')
  for (let i = 0; i < 620; i++) layer.dot(Math.floor(next() * wide), Math.floor(next() * tall), inks[Math.floor(next() ** 1.6 * 3)]!)
  for (const sign of SIGNS) {
    layer.line(sign, hex('#3a4186'))
    for (const [x, py] of sign) for (const [dx, dy, ink] of [[0, 0, 2], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]] as const) layer.dot(x + dx, py + dy, inks[ink]!)
  }
  return layer
}
