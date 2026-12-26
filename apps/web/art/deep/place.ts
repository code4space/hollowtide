import { hex, type RGB } from '../kit/color.ts'
import { bell as bronzeBell, bellTower } from '../scenes/kit/landmarks.ts'
import { boat, lantern, post, rope } from '../scenes/kit/built.ts'
import { fbm, noise, random } from '../scenes/kit/chance.ts'
import { bayer, mix, pick, spread, tones } from '../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../scenes/kit/layer.ts'
import { glow, haze } from '../scenes/kit/light.ts'
import { cloud, lumps, ridge, sky as paintSky, stars, streak, tuft } from '../scenes/kit/nature.ts'

const INK = hex('#0b0d24')
const TAU = Math.PI * 2
const CLEAR: RGB = [0, 0, 0]

// Above: an evening without a sea
export const SKY = { w: 640, h: 190 }
export function sky(): Layer {
  const { w, h } = SKY
  const layer = new Layer(w, h)
  const line = 146
  paintSky(layer, line, spread(14, '#141a45', '#26306e', '#4a4b93', '#8a63a0', '#d98a92', '#ffc48a'), { x: 430, width: 220, pull: 0.3 })
  stars(layer, 70, 90, tones('#5b66ad', '#aab4e6', '#fff6de'), 'undertow')
  const clouds = spread(6, '#39407f', '#5f5896', '#97719f', '#e0a09a')
  cloud(layer, 90, 126, 200, 34, clouds, 'low')
  cloud(layer, 560, 122, 190, 30, clouds, 'far')
  const next = random('undertow streaks')
  for (let i = 0; i < 9; i++) streak(layer, next() * w, 34 + next() * 80, 70 + next() * 150, clouds, `u${i}`, 2 + next() * 2)

  // The dry bed runs to the edge of the world
  const bed = spread(7, '#2b2c5c', '#3f3a70', '#5c4b80', '#81618b', '#a87b91')
  layer.fill(0, line, w - 1, h - 1, (x, y) => {
    const far = (y - line) / (h - line)
    const ripple = Math.sin((14 / (far + 0.12)) + noise(x / 34, y / 5, 4) * 7) * 0.1
    return pick(bed, 0.86 - far * 0.8 + ripple + (noise(x / 12, y / 3, 9) - 0.5) * 0.2)
  })
  const far = new Layer(w, h)
  ridge(far, [[330, 150], [366, 134], [402, 120], [438, 116], [476, 128], [506, 140], [540, 151]], 151, spread(6, '#20265c', '#383a78', '#5f5592', '#8a709f'), { grain: 6, seed: 11, tall: 2 })
  bellTower(far, 418, 119, 50, {
    stone: spread(7, '#262c62', '#464a86', '#7470a4', '#a893b4'), roof: spread(5, '#241c42', '#5a3560', '#96536a'), bronze: spread(6, '#2a2036', '#8c6a48', '#f0c56a'), wood: spread(6, '#1a1634', '#3f3656'), hole: hex('#ffc861'),
  })
  haze(hex('#b98aa0'), 0.24)(far)
  layer.stamp(far)
  glow(layer, 418, 92, 24, hex('#ffc061'), { strength: 0.55, rings: 4 })
  const wreck = new Layer(w, h)
  boat(wreck, { x: 196, y: 158, length: 50, turn: 14, hull: spread(5, '#1b1c48', '#5a4f86'), trim: hex('#8f7ba6'), inside: hex('#141538'), mast: 38 })
  haze(hex('#8a6796'), 0.2)(wreck)
  layer.stamp(wreck)
  return layer
}

const ROCK = spread(8, '#141634', '#20224c', '#2f3064', '#45417a', '#605590', '#8371a0')
const SAND = spread(7, '#4a3f74', '#6d5786', '#9a7793', '#c99c9c', '#efc6a6')
const WEED = spread(5, '#123b45', '#1d6358', '#3b9468', '#8fd17c')
const LIT = ['#7ff0dc', '#ffb7d0', '#ffe27a'].map(hex)

// One side of the shaft. Repeats downwards
export const WALL = { w: 128, h: 360 }
function edgeOf(y: number, seed: number) {
  const round = (y / WALL.h) * TAU
  // Noise on a ring has no seam
  const ring = (size: number, salt: number) => noise(Math.cos(round) * size + 40, Math.sin(round) * size + 40, seed + salt)
  return 78 + (ring(1.6, 1) - 0.5) * 60 + (ring(5, 2) - 0.5) * 26 + (ring(16, 3) - 0.5) * 10
}
// Bent and folded, so no grid shows
const fold = (x: number, y: number, seed: number) => fbm((x + y * 0.45) / 30, (y - x * 0.3) / 22, seed)
const ledge = (value: number) => Math.abs(((value * 5) % 1) - 0.5)
export function wall(seed: number): Layer {
  const { w, h } = WALL
  const layer = new Layer(w, h)
  const wrap = (x: number, y: number, salt: number) => mixNumber(fold(x, y, seed + salt), fold(x, y - h, seed + salt), (y / h) ** 3)
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const edge = edgeOf(y, seed)
    if (x > edge) return undefined
    const inside = (edge - x) / 70
    // Slabs that catch light from above
    const light = (ledge(wrap(x, y, 5)) - ledge(wrap(x, y - 3, 5))) * 0.9 + (wrap(x, y, 9) - 0.5) * 0.7
    return pick(ROCK, 0.5 - inside * 0.36 + light + (edge - x < 3 ? 0.24 : 0) + (bayer(x, y) - 0.5) * 0.08)
  })
  layer.each((color, x, y) => (layer.has(x + 1, y) || x > w - 3 ? undefined : mix(color, INK, 0.55)))
  const next = random(`wall ${seed}`)
  for (let i = 0; i < 26; i++) {
    const y = 14 + next() * (h - 40)
    const edge = edgeOf(y, seed)
    if (i % 3 === 0) {
      const long = 14 + next() * 26
      for (const [n, dark] of [[0, WEED[0]!], [4, WEED[1]!]] as const) {
        const path = curve([[edge - 4, y + n], [edge + 2 + next() * 4, y + n + long * 0.35], [edge + next() * 3, y + n + long * 0.7], [edge + 3 + next() * 3, y + n + long]], 8)
        layer.line(path, dark, (t) => 3.4 * (1 - t * 0.8))
      }
    } else if (i % 3 === 1) {
      const spot: Point = [edge - 4 - next() * 26, y]
      for (let n = 0; n < 5; n++) layer.ellipse(spot[0] + (next() - 0.5) * 12, spot[1] + (next() - 0.5) * 9, 1.6 + next() * 1.6, 1.4 + next() * 1.2, n % 2 ? ROCK[7]! : ROCK[5]!)
    } else {
      // Small lights of whoever lives in the cracks
      const light = LIT[i % LIT.length]!
      const at: Point = [edge - 6 - next() * 34, y]
      for (let n = 0; n < 3; n++) layer.dot(at[0] + (next() - 0.5) * 9, at[1] + (next() - 0.5) * 8, light)
    }
  }
  return layer
}
const mixNumber = (a: number, b: number, share: number) => a + (b - a) * share

// Where the sand ends and the shaft begins. Stands on the first wall
export const BANK = { w: 176, h: 66 }
export function bank(seed: number): Layer {
  const { w, h } = BANK
  const layer = new Layer(w, h)
  const first = edgeOf(0, seed)
  const top = (x: number) => 15 + (noise(x / 24, 3, seed) - 0.5) * 9 + Math.max(0, x - first - 14) * 0.5
  const edge = (y: number) => mixNumber(first + 50, first, Math.min(1, Math.max(0, (y - 18) / (h - 20))) ** 0.7) + (noise(4, y / 7, seed) - 0.5) * 8 * (1 - y / h)
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const crust = top(x)
    if (y < crust || x > edge(y)) return undefined
    const down = y - crust
    if (down < 9 + noise(x / 9, 7, seed) * 5) return pick(SAND, 0.95 - down * 0.07 + (noise(x / 7, y / 2, seed + 8) - 0.5) * 0.3)
    return pick(ROCK, 0.72 - (down / h) * 0.32 - ((edge(y) - x) / 90) * 0.3 + (fbm(x / 18, y / 11, seed + 2) - 0.5) * 0.7)
  })
  layer.rim(hex('#ffe2bc'), INK, 0.36)
  const next = random(`bank ${seed}`)
  for (let i = 0; i < 5; i++) { const x = 8 + next() * (first + 20); tuft(layer, x, top(x) + 2, 8 + next() * 7, WEED, `t${seed}${i}`) }
  for (let i = 0; i < 6; i++) { const x = next() * (first + 30); layer.ellipse(x, top(x) + 3 + next() * 4, 2 + next() * 2.4, 1.6 + next(), SAND[6]!) }
  return layer
}

const WOOD = spread(7, '#2a1a34', '#4a2f42', '#73503f', '#a0764e', '#cda06a', '#f0cf96')
// Every 60 pixels a post
export const PLANKS = { w: 60, h: 51 }
function walkway(layer: Layer, deck: number, length: number) {
  for (let x = 18; x < length; x += PLANKS.w) {
    post(layer, x, deck + 4, layer.height - 1, WOOD, 6)
    layer.line([[x + 4, deck + 32], [x + 34, deck + 8]], WOOD[1]!, 3)
  }
  layer.rect(0, deck, length, 8, (x, y) => pick(WOOD, 0.76 - (y - deck) * 0.07 + (Math.floor(x / 12) % 2) * 0.07 - (x % 12 === 0 ? 0.5 : 0)))
  layer.rect(0, deck + 8, length, 2, WOOD[0]!)
}
// As many as the shore is wide
export function planks(): Layer {
  const layer = new Layer(PLANKS.w, PLANKS.h)
  walkway(layer, 1, PLANKS.w)
  layer.outline(INK)
  return layer
}

// The end of the walkway, and the winch that lets the bell down
export const JETTY = { w: 300, h: 132, rope: 258 }
export function jetty(): Layer {
  const { w, h, rope: drop } = JETTY
  const layer = new Layer(w, h)
  const wood = WOOD
  const iron = spread(5, '#151a3a', '#2c3560', '#56639a', '#9aa8d4')
  const deck = 82
  walkway(layer, deck, 236)

  // Its arm reaches out over the water
  const beam = (a: Point, b: Point, thick: number) => { layer.line([a, b], wood[1]!, thick + 2); layer.line([a, b], wood[3]!, thick); layer.line([[a[0] - 0.8, a[1] - 0.8], [b[0] - 0.8, b[1] - 0.8]], wood[5]!, 1) }
  beam([184, deck], [206, 14], 6)
  beam([228, deck], [208, 14], 6)
  beam([190, 58], [224, 58], 4)
  beam([196, 22], [drop + 4, 12], 6)
  beam([206, 52], [drop - 12, 18], 3)
  layer.ellipse(drop, 14, 7, 7, iron[0]!)
  layer.ellipse(drop, 14, 5.6, 5.6, iron[2]!)
  layer.ellipse(drop, 14, 2, 2, iron[4]!)
  rope(layer, [drop - 5, 11], [207, 57], 2, hex('#cda87a'))
  // The drum, with a handle for two
  layer.ellipse(207, 60, 15, 15, INK)
  layer.ellipse(207, 60, 13.6, 13.6, (x, y) => pick(wood, 0.8 - Math.hypot(x - 203, y - 56) / 26 + (Math.round(Math.hypot(x - 207, y - 60)) % 3 === 0 ? -0.2 : 0)))
  layer.ellipse(207, 60, 5, 5, iron[1]!)
  layer.ellipse(207, 60, 3, 3, iron[4]!)
  layer.line([[207, 60], [221, 70]], iron[3]!, 3)
  layer.line([[221, 70], [227, 68]], wood[5]!, 3)
  for (const [x, y] of [[182, 71], [152, 70]] as const) {
    layer.rect(x - 14, y, 13, 12, (px, py) => pick(wood, 0.66 - (py - y) * 0.03 - ((px - x + 14) % 5 === 0 ? 0.34 : 0)))
    layer.rect(x - 14, y + 5, 13, 1, wood[0]!)
  }
  lantern(layer, 170, 52, { iron: iron[1]!, glass: hex('#ffb84a'), core: hex('#fff3c4') })
  layer.line([[170, 52], [170, deck]], wood[1]!, 2)
  glow(layer, 170, 56, 20, hex('#ffb450'), { strength: 0.4, rings: 3 })
  layer.outline(INK)
  return layer
}

// Two rows of small waves, repeats sideways
export const SURFACE = { w: 128, h: 14 }
export function surface(): Layer {
  const { w, h } = SURFACE
  const layer = new Layer(w, h)
  const water = spread(6, '#1c7f8c', '#2ba3a2', '#5fd0bd', '#c9fff0')
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const crest = 4 + Math.sin((x / w) * TAU * 3) * 1.4 + Math.sin((x / w) * TAU * 5 + 1) * 1.1
    if (y < crest) return undefined
    if (y < crest + 1.2) return water[5]!
    return y < crest + 3 ? water[3]! : (x * 7 + y * 13) % 37 < 3 ? water[4]! : water[1]!
  })
  return layer
}

// Light that got in by the same hole
export const RAYS = { w: 256, h: 260 }
export function rays(): Layer {
  const { w, h } = RAYS
  const layer = new Layer(w, h)
  const light = hex('#b8fff0')
  const beams: readonly (readonly [number, number, number])[] = [[70, 34, -26], [118, 22, -4], [160, 40, 24], [200, 16, 44]]
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const down = y / h
    const share = beams.reduce((sum, [at, wide, lean]) => {
      const off = Math.abs(x - at - lean * down) / (wide * (0.5 + down * 0.9))
      return sum + Math.max(0, 1 - off)
    }, 0)
    return share * (1 - down) ** 1.3 * 0.62 > bayer(x, y) ? light : undefined
  })
  return layer
}

// A bell with a window, and room for three
export const BELL = { w: 60, h: 72, window: [30, 40, 13] as const }
export function bell(): Layer {
  const { w, h, window: [wx, wy, r] } = BELL
  const layer = new Layer(w, h)
  const brass = spread(8, '#3c2434', '#7a4a2c', '#b87a34', '#e6ae4a', '#ffdf8a', '#fff6d0')
  const iron = spread(5, '#151a3a', '#2c3560', '#56639a', '#9aa8d4')
  bronzeBell(layer, 30, 8, 52, brass)
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const down = (y - 10) / 50
    if (down < 0 || down > 1) return undefined
    const half = 10 + Math.sqrt(Math.min(1, down * 1.6)) * 14 + down ** 4 * 3
    const side = (x - 30) / half
    if (Math.abs(side) > 1) return undefined
    const shine = 0.62 - side * 0.34 - side * side * 0.3 + (Math.abs(side + 0.46) < 0.07 ? 0.3 : 0)
    return pick(brass, shine - (Math.floor(y - 10) % 16 === 0 ? 0.3 : 0))
  })
  layer.rect(1, 59, 58, 5, (x, y) => pick(brass, 0.8 - Math.abs(x - 22) / 62 - (y - 59) * 0.08))
  for (let x = 5; x < 58; x += 7) layer.ellipse(x, 61, 1.2, 1.2, brass[7]!)
  for (const x of [8, 30, 52]) { layer.line([[x, 64], [x, 71]], iron[2]!, 2); layer.ellipse(x, 71, 3, 1.4, iron[1]!) }
  layer.ellipse(wx, wy, r + 3.4, r + 3.4, INK)
  layer.ellipse(wx, wy, r + 2.6, r + 2.6, (x, y) => pick(brass, 0.74 - (x - wx + y - wy) / 46))
  layer.ellipse(wx, wy, r, r, (x, y) => mix(hex('#ffd27a'), hex('#a85a34'), Math.min(1, Math.hypot(x - wx, y - wy - 3) / (r + 4))))
  for (let i = 0; i < 8; i++) layer.ellipse(wx + Math.cos((i / 8) * TAU) * (r + 1.6), wy + Math.sin((i / 8) * TAU) * (r + 1.6), 1, 1, brass[1]!)
  layer.ellipse(30, 7, 5, 5, iron[1]!)
  layer.ellipse(30, 7, 2.4, 2.4, CLEAR)
  layer.each((_, x, y) => { if (Math.hypot(x - 30, y - 7) < 2.4) layer.set(x, y, CLEAR, 0); return undefined })
  layer.outline(INK)
  return layer
}

// A hollow in the rock, dark all the way in. Its rim lies over whoever sleeps there
export const CAVE = { w: 340, h: 248, floor: 214 }
export function cave(part: 'hollow' | 'rim'): Layer {
  const { w, h, floor } = CAVE
  const layer = new Layer(w, h)
  const rimOnly = part === 'rim'
  const [cx, cy] = [w / 2, 128]
  const rim = (angle: number, size: number) => size * (0.93 + noise(Math.cos(angle) * 3 + 9, Math.sin(angle) * 3 + 9, 5) * 0.16 + noise(Math.cos(angle) * 11 + 9, Math.sin(angle) * 11 + 9, 8) * 0.05)
  const share = (x: number, y: number, size: number) => {
    const [dx, dy] = [(x - cx) / 160, (y - cy) / (y > cy ? 112 : 120)]
    return Math.hypot(dx, dy) / rim(Math.atan2(dy, dx), size)
  }
  const deep = spread(7, '#070919', '#0b0f2b', '#101740', '#182256', '#22306b')
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const out = share(x, y, 1)
    if (out > 1) return undefined
    if (out > 0.86 !== rimOnly) return undefined
    if (rimOnly) {
      const light = (ledge(fold(x, y, 3)) - ledge(fold(x, y - 3, 3))) * 0.8 + (fold(x, y, 14) - 0.5) * 0.8
      return pick(ROCK, 0.6 + light - (out - 0.86) * 2 + (y < cy ? -0.12 : 0.1) + (out < 0.885 ? 0.2 : 0))
    }
    const wallTone = 0.62 - out * 0.7 + (fbm(x / 34, y / 24, 17) - 0.5) * 0.5
    if (y < floor - 16) return pick(deep, wallTone + (bayer(x, y) - 0.5) * 0.1)
    return pick(ROCK, 0.42 - (y - floor + 16) * 0.008 - out * 0.2 + (noise(x / 16, y / 4, 23) - 0.5) * 0.34)
  })
  if (!rimOnly) return layer
  const next = random('cave')
  // Teeth above and below
  for (let i = 0; i < 13; i++) {
    const x = 50 + i * 20 + next() * 10
    const top = cy - Math.sqrt(Math.max(0, 1 - ((x - cx) / 146) ** 2)) * 104
    const long = 10 + next() * 24
    layer.poly([[x - 5, top - 4], [x + 5, top - 4], [x + (next() - 0.5) * 3, top + long]], (px) => (px < x ? ROCK[4]! : ROCK[1]!))
  }
  lumps(layer, Array.from({ length: 12 }, (_, i) => ({ x: 46 + i * 22 + next() * 8, y: 224 + next() * 6 - Math.abs(i - 5.5) * 2.2, r: 5 + next() * 6 })), ROCK, { seed: 6 })
  for (let i = 0; i < 9; i++) tuft(layer, 50 + next() * 240, 220 + next() * 6, 9 + next() * 10, WEED, `c${i}`)
  layer.outline(INK)
  return layer
}

// Somebody large, under a great deal of sand
export const MOUND = { w: 240, h: 120 }
export function mound(): Layer {
  const { w, h } = MOUND
  const layer = new Layer(w, h)
  const back = (x: number) => h - 8 - Math.exp(-(((x - 112) / 58) ** 2)) * 88 - Math.exp(-(((x - 186) / 24) ** 2)) * 30
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const top = back(x)
    if (y < top || x < 8 || x > w - 9) return undefined
    return pick(SAND, 0.74 - (y - top) * 0.009 - (x - 60) / 520 + (noise(x / 17, y / 6, 4) - 0.5) * 0.36)
  })
  layer.rim(hex('#ffe2bc'), INK, 0.4)
  // Two lids, shut
  for (const x of [86, 134]) layer.line(curve([[x - 15, 62], [x, 71], [x + 15, 63]], 8), INK, 3)
  return layer
}

export const BOTTOM = { w: 640, h: 150 }
export function bottom(): Layer {
  const { w, h } = BOTTOM
  const layer = new Layer(w, h)
  const bed = spread(8, '#070a1e', '#0d1331', '#151d47', '#212b5e', '#34407a', '#51609a')
  // Whole steps around, so both ends meet
  const top = (x: number) => 84 + (fbm(x / 80, 2, 7, 8) - 0.5) * 44 + (noise(x / 16, 5, 3, 40) - 0.5) * 7
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const line = top(x)
    if (y < line) return undefined
    return pick(bed, 0.86 - (y - line) * 0.017 + (noise(x / 20, y / 5, 8, 32) - 0.5) * 0.3)
  })
  layer.rim(hex('#7f94d8'), INK, 0.36)
  const bone = spread(5, '#39447c', '#7480b4', '#b6bfe0')
  for (let i = 0; i < 6; i++) {
    const [x, tall] = [92 + i * 15, 38 + Math.sin((i / 5) * Math.PI) * 22]
    const path = curve([[x, top(x) + 4], [x - 12, top(x) - tall * 0.5], [x + 3, top(x) - tall]], 10)
    layer.line(path, bone[0]!, (t) => 7 - t * 3.4)
    layer.line(path.map(([px, py]): Point => [px - 0.8, py]), bone[3]!, (t) => 3.6 - t * 1.8)
  }
  // Somebody else's bell, from an earlier try
  const lost = new Layer(w, h)
  bronzeBell(lost, 520, 0, 44, spread(6, '#151c3e', '#2c3a62', '#4d5f86', '#7f93b0'))
  for (let y = 0; y < h; y++) for (let x = 470; x < 570; x++) if (lost.has(x, y)) {
    const [px, py] = [520 + (x - 520) * 0.94 - (y - 24) * 0.34, y + 52 + (x - 520) * 0.3]
    if (py < top(px) + 12) for (const nudge of [0, 0.5]) layer.dot(px + nudge, py + nudge, lost.color(x, y))
  }
  const next = random('bottom')
  for (let i = 0; i < 16; i++) { const x = next() * w; tuft(layer, x, top(x) + 3, 10 + next() * 14, spread(5, '#0f2a3e', '#1b4c58', '#2f7d74'), `b${i}`) }
  for (let i = 0; i < 24; i++) { const x = next() * w; layer.dot(x, top(x) + 3 + next() * 12, LIT[i % 3]!) }
  return layer
}

// Glass floats that mark a depth: dark, lit, and with a knot of green
export const FLOAT = { w: 18, h: 22 }
export function float(state: 'locked' | 'open' | 'beaten'): Layer {
  const layer = new Layer(FLOAT.w, FLOAT.h)
  const glass = { locked: spread(6, '#1b2148', '#2c3566', '#4a5688', '#7f8cba'), open: spread(6, '#a3480f', '#e8821e', '#ffc04a', '#fff3b8'), beaten: spread(6, '#0f4f48', '#1c8068', '#4fbf86', '#c8f7c0') }[state]
  const [cx, cy, r] = [9, 13, 7]
  layer.ellipse(cx, cy, r, r, (x, y) => pick(glass, 0.86 - Math.hypot(x - cx + 2.4, y - cy + 2.6) / 11))
  for (const x of [-3.4, 3.4]) layer.line(curve([[cx + x * 0.5, cy - r], [cx + x * 1.6, cy], [cx + x * 0.5, cy + r]], 8), hex(state === 'locked' ? '#5d5376' : '#8a5a34'), 1)
  layer.line([[cx - r, cy + 1], [cx + r, cy + 1]], hex(state === 'locked' ? '#5d5376' : '#8a5a34'), 1)
  layer.ellipse(cx - 3, cy - 3, 1.6, 1.6, mix(glass[5]!, [255, 255, 255], 0.5))
  if (state === 'beaten') { const tick: Point[] = [[cx - 4, cy], [cx - 1, cy + 4], [cx + 5, cy - 4]]; layer.line(tick, INK, 4); layer.line(tick, hex('#fff6d8'), 2) }
  layer.fill(cx - 1, 1, cx, cy - r, hex('#e0c08a'))
  layer.ellipse(cx - 0.5, cy - r, 2.4, 1.6, hex('#b07a48'))
  layer.outline(INK)
  return layer
}

// Something small that has not made up its mind to be seen
export const DREAM = { w: 64, h: 64 }
export function dream(): Layer {
  const { w, h } = DREAM
  const layer = new Layer(w, h)
  const mist = spread(6, '#3a4180', '#5c68ac', '#8f9fd6', '#d3e0ff')
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const [dx, dy] = [(x - 32) / (19 + Math.max(0, y - 36) * 0.3), (y - 36) / 23]
    const out = Math.hypot(dx, dy) + (noise(x / 7, y / 7, 4) - 0.5) * 0.34
    if (out > 1 || (out > 0.8 && bayer(x, y) > (1 - out) * 5)) return undefined
    return pick(mist, 0.9 - out * 0.7 - (y - 20) / 160)
  })
  for (const x of [25, 39]) { layer.ellipse(x, 34, 3, 4, INK); layer.dot(x - 1, 32, hex('#ffffff')) }
  return layer
}
