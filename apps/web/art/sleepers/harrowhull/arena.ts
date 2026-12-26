import { hex } from '../../kit/color.ts'
import { boat, rope } from '../../scenes/kit/built.ts'
import { fbm, noise, random } from '../../scenes/kit/chance.ts'
import { bayer, mix, pick, spread, tones, type Ramp } from '../../scenes/kit/color.ts'
import { bellTower } from '../../scenes/kit/landmarks.ts'
import { curve, Layer, type Point } from '../../scenes/kit/layer.ts'
import { glints, glow, haze, mirror } from '../../scenes/kit/light.ts'
import { cloud, ground, lumps, pebbles, ridge, rock, shadow, sky, stars, streak, tuft } from '../../scenes/kit/nature.ts'

// A little wider than the screen, so the layers can slide, and deep enough for phones
export const ARENA = { w: 512, h: 400, ground: 150 }
const { w: W, h: H, ground: HORIZON } = ARENA

interface Mood { sky: string[]; clouds: string[]; sand: string[]; mist: string; stars: number; shine: string }
const CALM: Mood = {
  sky: ['#0a0f2c', '#111a45', '#1c2a63', '#30407f', '#565c96', '#8a7ba2'], clouds: ['#1c2656', '#2b3670', '#424a88', '#6a669e'],
  sand: ['#1c1d42', '#282a56', '#37386a', '#4a487c', '#625b8b', '#7f729a', '#a28fa6'], mist: '#6f78b0', stars: 170, shine: '#dfe6ff',
}
const WINDY: Mood = {
  sky: ['#070b20', '#0e1838', '#152c50', '#21485f', '#3f6d6f', '#7d9a83'], clouds: ['#0c1530', '#15264a', '#23405f', '#3d6673'],
  sand: ['#141a36', '#1f2747', '#2c375a', '#3d4b6b', '#53647b', '#70828a', '#96a499'], mist: '#4d7c86', stars: 60, shine: '#e4ffe9',
}
const FLOODED: Mood = {
  sky: ['#050a1c', '#081633', '#0c2a4a', '#114660', '#1c6b74', '#3f9c90'], clouds: ['#081228', '#0d203e', '#143651', '#215264'],
  sand: ['#0d1a36', '#123050', '#184664', '#216077', '#328089', '#55a69d', '#8fd0bb'], mist: '#2e7f8c', stars: 0, shine: '#c6fff0',
}

function heaven({ sky: colours, clouds, stars: many }: Mood, seed: string, ragged: number) {
  const layer = new Layer(W, H)
  sky(layer, HORIZON + 6, spread(14, ...colours), { x: 330, width: 150, pull: 0.2 })
  layer.fill(0, HORIZON + 7, W - 1, H - 1, hex(colours.at(-2)!))
  if (many) stars(layer, 112, many, tones('#4b5695', '#9ba6dc', '#fff6de'), seed)
  const inks = spread(6, ...clouds)
  const next = random(`${seed} clouds`)
  if (!ragged) {
    cloud(layer, 70, 134, 170, 34, inks, 'left')
    cloud(layer, 470, 128, 150, 30, inks, 'right')
  }
  for (let i = 0; i < (ragged ? 26 * ragged : 8); i++) streak(layer, next() * W, 18 + next() ** 0.8 * 118, 60 + next() * 150, inks, `${seed}${i}`, ragged ? 3 + next() * 6 : 2 + next() * 2)
  return layer
}

// Broad and pale, and always right behind it
export function moon() {
  const [size, r] = [176, 62]
  const layer = new Layer(size, size)
  const middle = size / 2
  const face = tones('#8f9bd0', '#b9c2e6', '#dfe2f2', '#f6f1e6', '#fffbee')
  for (const [reach, amount] of [[86, 0.1], [77, 0.18], [69, 0.3]] as const) layer.ellipse(middle, middle, reach, reach, (x, y) => {
    const edge = 1 - Math.hypot(x - middle, y - middle) / reach
    return edge * 3.4 + amount > bayer(x, y) + 0.3 ? mix(hex('#22306b'), hex('#8fa2dc'), amount * 1.6) : undefined
  })
  layer.ellipse(middle, middle, r, r, (x, y) => {
    const [dx, dy] = [(x - middle) / r, (y - middle) / r]
    const seas = fbm(x / 17 + 3, y / 15 + 8, 12) * 0.9 + noise(x / 6, y / 6, 3) * 0.12
    return pick(face, 0.94 - Math.max(0, seas - 0.42) * 1.9 - (dx * 0.5 + dy * 0.62 + 0.3) ** 2 * 0.3)
  })
  for (const [x, y, size] of [[62, 74, 6], [104, 62, 4], [98, 112, 8], [74, 116, 4], [120, 94, 5]] as const) {
    layer.ellipse(x, y, size, size * 0.86, (px, py) => mix(layer.color(px, py), face[0]!, 0.5))
    layer.ellipse(x + 1, y + 1, size * 0.8, size * 0.66, (px, py) => mix(layer.color(px, py), face[3]!, 0.45))
  }
  return layer
}

const grey = (from: string, to: string): Ramp => spread(5, from, to)
// Old hulls, long picked clean
function ribcage(layer: Layer, x: number, base: number, size: number, count: number, lean: number, ramp: Ramp) {
  for (let i = 0; i < count; i++) {
    const tall = size * (0.62 + Math.sin(((i + 0.8) / (count + 0.6)) * Math.PI) * 0.42)
    const foot = x + i * size * 0.26
    const bow = size * 0.24
    const path = curve([[foot, base], [foot - bow, base - tall * 0.5], [foot - bow * 0.5 + lean, base - tall]], 12)
    layer.line(path, ramp[0]!, (t) => Math.max(1.6, size * 0.075 * (1.15 - t * 0.6)))
    layer.line(path.map(([px, py]): Point => [px - 0.8, py]), ramp[3]!, 1)
  }
  layer.line([[x - size * 0.1, base - 1], [x + count * size * 0.26, base - 3]], ramp[1]!, size * 0.08)
}

function distance({ mist }: Mood, flooded: boolean) {
  const layer = new Layer(W, H)
  const veil = hex(mist)
  const far = new Layer(W, H)
  ridge(far, [[-6, 122], [34, 104], [70, 92], [104, 90], [138, 104], [166, 132], [186, 152]], 152, spread(6, '#141b45', '#212c60', '#36427a', '#55608f'), { grain: 7, seed: 5, tall: 2.2 })
  // Isolde still has the light on
  bellTower(far, 86, 93, 58, {
    stone: spread(7, '#1b2250', '#2e3a6c', '#4b5788', '#7680a8'), roof: spread(5, '#1d1838', '#3c2a50', '#64405c'), bronze: spread(6, '#2a2036', '#8c6a48', '#f0c56a'), wood: spread(6, '#1a1634', '#3f3656'), hole: hex('#ffc861'),
  })
  haze(veil, 0.16)(far)
  layer.stamp(far)
  glow(layer, 86, 64, 26, hex('#ffb450'), { strength: 0.5, rings: 4 })
  const near = new Layer(W, H)
  ribcage(near, 196, 154, 34, 5, 5, grey('#1a1f49', '#6d74a4'))
  ribcage(near, 436, 156, 52, 5, -8, grey('#171b42', '#6068a0'))
  boat(near, { x: 256, y: 154, length: 38, turn: -15, flip: true, hull: grey('#171b40', '#4e5690'), trim: hex('#7a80ae'), inside: hex('#0f1230'), mast: 30 })
  haze(veil, flooded ? 0.34 : 0.2)(near)
  layer.stamp(near)
  return layer
}

const INK = hex('#080a20')
function floor(mood: Mood) {
  const layer = new Layer(W, H)
  const sand = spread(8, ...mood.sand)
  ground(layer, sand, { top: HORIZON, horizon: 128, seed: 31, scale: 1.5, bias: 0.46, edge: 0.34, flat: 0.72 })
  // Ripples the last tide left
  layer.each((color, x, y) => {
    const near = 62 / (y - 128)
    const ripple = Math.sin(near * 34 + noise(x / 30, y / 13, 9) * 8.5)
    if (ripple > 0.8 && noise(x / 44, y / 13, 6) > 0.4) return mix(color, sand[1]!, 0.42)
    return ripple < -0.9 && noise(x / 40, y / 11, 2) > 0.5 ? mix(color, sand.at(-1)!, 0.22) : undefined
  })
  haze(hex(mood.mist), (_x, y) => Math.max(0, 0.5 - (y - HORIZON) / 26), true)(layer)
  return layer
}
// Shallow pools that hold a piece of the sky
function pools(layer: Layer, back: Layer, shine: string, most: number) {
  const inside = (x: number, y: number) => y > HORIZON + 5 && fbm(((x - 256) * 62) / (y - 128) / 25 + 41, 400 / (y - 128) + 7, 27) > most
  layer.each((color, x, y) => {
    if (!inside(x, y)) return inside(x, y - 2) && y > HORIZON + 8 ? mix(color, INK, 0.3) : undefined
    const seen = back.color(x + Math.round((noise(x / 20, y / 3, 4) - 0.5) * 5), Math.round(HORIZON - (y - HORIZON) * 1.1))
    return mix(seen, color, 0.24)
  })
  glints(layer, HORIZON + 5, H - 1, hex(shine), { seed: 14, share: 0.2, amount: 0.62, inside })
}

function drySeabed(mood: Mood, back: Layer, wrecked: boolean) {
  const layer = floor(mood)
  pools(layer, back, mood.shine, wrecked ? 0.66 : 0.6)
  pebbles(layer, 90, HORIZON + 6, tones('#11143a', '#4c4a78', '#857fa6', '#c3bdd2'), 'bed', (x) => Math.abs(x - 256) > 40, 0.8)
  const things = new Layer(W, H)
  const wood = spread(6, '#171232', '#3a2c4a', '#6a4f5c', '#9a7a72')
  const next = random('planks')
  for (let i = 0; i < (wrecked ? 26 : 8); i++) {
    const [x, y, turn] = [next() * W, HORIZON + 14 + next() * 120, (next() - 0.5) * 1.1]
    const size = 5 + ((y - HORIZON) / 130) * 20
    shadow(layer, x, y + 2, size * 0.7, 2, INK, 0.4)
    things.line([[x - Math.cos(turn) * size * 0.6, y - Math.sin(turn) * size * 0.25], [x + Math.cos(turn) * size * 0.6, y + Math.sin(turn) * size * 0.25]], pick(wood, 0.3 + next() * 0.4), Math.max(1, size * 0.17))
  }
  things.rim(hex('#a9b4e0'), INK, 0.4)
  layer.stamp(things)
  return layer
}

function backOnTop(mood: Mood, back: Layer) {
  const layer = new Layer(W, H)
  layer.stamp(back)
  const deep = spread(6, '#1a7f83', '#125f72', '#0e4760', '#0b3450', '#08243f')
  mirror(layer, HORIZON, H - 1, { deep, seed: 6, amount: 0.42, wobble: 1.4 })
  glints(layer, HORIZON, H - 1, hex(mood.shine), { seed: 21, share: 0.2, amount: 0.5 })
  glints(layer, HORIZON + 8, H - 1, hex('#48d6cf'), { seed: 33, share: 0.13, amount: 0.55 })
  // Only the floor is kept, the sky has a layer of its own
  for (let y = 0; y < HORIZON; y++) for (let x = 0; x < W; x++) layer.set(x, y, [0, 0, 0], 0)
  return layer
}

// The sea on its way home, far out
function surge() {
  const layer = new Layer(W, 46)
  const wall = spread(7, '#0b3450', '#10607a', '#1f9296', '#6fd3bd', '#dafff0')
  layer.fill(0, 0, W - 1, 45, (x, y) => {
    const crest = 13 + Math.sin(x / 37) * 4 + (noise(x / 9, 1, 8) - 0.5) * 7
    if (y < crest) return undefined
    const down = (y - crest) / (45 - crest)
    const foam = noise(x / 7, y / 3, 15) > 0.36 + down * 1.6
    return pick(wall, foam ? 0.97 - down * 0.4 : 0.66 - down * 0.6 + (noise(x / 5, y / 16, 4) - 0.5) * 0.34)
  })
  return layer
}

// The wave that takes everybody under, with arms in it. Repeats sideways
export const BREAKER = { w: 256, h: 192 }
function breaker() {
  const { w, h } = BREAKER
  const layer = new Layer(w, h)
  const wall = spread(9, '#071b36', '#0a2f52', '#0f5672', '#1c8790', '#58c6b4', '#c9fff0')
  const round = (x: number) => (x / w) * Math.PI * 2
  // Noise on a ring has no seam
  const ring = (x: number, y: number, size: number, seed: number) => noise(Math.cos(round(x)) * size + 40, Math.sin(round(x)) * size + y + 40, seed)
  const crestAt = (x: number) => 32 + Math.sin(round(x) * 2) * 9 + (ring(x, 0, 4, 8) - 0.5) * 16
  layer.fill(0, 0, w - 1, h - 1, (x, y) => {
    const crest = crestAt(x)
    if (y < crest) return undefined
    const down = (y - crest) / (h - crest)
    const lip = y - crest < 5 + ring(x, 0, 14, 3) * 12
    const foam = ring(x, y / 5, 11, 15) > 0.44 + down * 2.2
    return pick(wall, lip ? 0.98 : foam ? 0.86 - down * 0.5 : 0.62 - down * 0.62 + (ring(x, y / 22, 13, 4) - 0.5) * 0.3)
  })
  const next = random('breaker')
  for (let x = 0; x < w; x += 4) {
    const [r, y] = [3 + next() * 6, crestAt(x) + 3 - next() * 6]
    for (const side of [-w, 0, w]) {
      layer.ellipse(x + side, y + 1.5, r, r * 0.8, wall[7]!)
      layer.ellipse(x + side - 0.6, y, r * 0.86, r * 0.66, wall[8]!)
    }
  }
  const flesh = spread(5, '#0a1c3c', '#1d2f68', '#40408e', '#6a5cb4')
  const reach = (points: Point[], thick: number) => {
    const path = curve(points, 22)
    layer.line(path, flesh[1]!, (t) => thick * (1 - t * 0.72))
    layer.line(path.map(([x, y]): Point => [x - thick * 0.2, y - thick * 0.1]), flesh[2]!, (t) => thick * 0.55 * (1 - t * 0.72))
    path.forEach(([x, y], i) => { if (i % 5 === 2) layer.ellipse(x + thick * 0.2, y, 1.8, 1.8, flesh[4]!) })
  }
  reach([[40, 192], [46, 140], [28, 100], [44, 70], [66, 72], [62, 90]], 17)
  reach([[142, 192], [128, 150], [140, 112], [168, 92], [178, 108], [164, 118]], 14)
  reach([[222, 192], [230, 156], [214, 122], [196, 118], [194, 134]], 12)
  return layer
}

const BEAM = spread(6, '#070718', '#10102b', '#1c1a3e', '#2f2b56', '#4d4776')
const [NEAR_W, NEAR_H] = [150, 288]
// Ribs of a larger wreck, close enough to touch
function nearSide(left: boolean, wet: boolean) {
  const layer = new Layer(NEAR_W, NEAR_H)
  const at = (x: number, y: number): Point => [left ? x : NEAR_W - 1 - x, y]
  const rib = (points: Point[], thick: number) => {
    const path = curve(points, 26)
    layer.line(path, BEAM[1]!, (t) => thick * (1 - t * 0.45))
    layer.line(path.map(([x, y]): Point => [x - thick * 0.2, y - thick * 0.14]), BEAM[2]!, (t) => thick * 0.5 * (1 - t * 0.45))
  }
  rib([at(-8, 292), at(-6, 180), at(8, 82), at(46, 16), at(98, -10)], 20)
  rib([at(-26, 232), at(-16, 110), at(12, 34), at(58, -8)], 15)
  for (const [x, y] of [[2, 150], [10, 92], [30, 40]] as const) {
    const [px, py] = at(x, y)
    layer.ellipse(px, py, 2.4, 2.4, BEAM[3]!)
    layer.dot(px - 1, py - 1, BEAM[4]!)
  }
  layer.rim(hex(wet ? '#3fa6a6' : '#5d64a6'), BEAM[0]!, 0.55)
  const line = rope(layer, at(36, 26), at(4, 128), left ? -16 : -10, BEAM[3]!, 1)
  for (const i of [9, 14, 20]) {
    const [x, y] = line[i]!
    layer.line(curve([[x, y], [x - 2, y + 9], [x + 1, y + 20 - i / 2]], 6), hex(wet ? '#1d6a62' : '#25504f'), 2)
  }
  const stones = new Layer(NEAR_W, NEAR_H)
  const [bx] = at(6, 0)
  rock(stones, [[bx - 40, 292], [bx - 34, 268], [bx - 12, 258], [bx + 14, 262], [bx + 32, 276], [bx + 40, 292]], BEAM, { seed: left ? 6 : 9, grain: 7 })
  lumps(stones, [{ x: bx + (left ? 34 : -34), y: 286, r: 12 }, { x: bx + (left ? 50 : -50), y: 290, r: 8 }], BEAM, { seed: 3 })
  stones.rim(hex(wet ? '#3fa6a6' : '#5d64a6'), BEAM[0]!, 0.5)
  layer.stamp(stones)
  tuft(layer, bx + (left ? 20 : -20), 278, 22, spread(5, '#0c1e30', '#17413f', '#2d6b58'), 'weed', left ? 4 : -4)
  return layer
}

// Sand thrown up around whatever comes out of it
function burrow(colours: string[]) {
  const layer = new Layer(76, 22)
  const ramp = spread(6, ...colours)
  const next = random('burrow')
  const heaps = Array.from({ length: 15 }, (_, i) => {
    const angle = Math.PI * (0.04 + (i / 14) * 0.92)
    return { x: 38 + Math.cos(angle) * 31, y: 8 + Math.sin(angle) * 8, r: 4.4 + next() * 3.2, flat: 0.72 }
  })
  lumps(layer, heaps.sort((a, b) => a.y - b.y), ramp, { seed: 7, grain: 3, rough: 0.3 })
  layer.rim(ramp.at(-1)!, ramp[0]!, 0.3)
  return layer
}
function ripple() {
  const layer = new Layer(76, 22)
  const ring = (rx: number, ry: number, ink: string, gap: number) => {
    for (let i = 0; i < 260; i++) {
      const angle = (i / 260) * Math.PI * 2
      if (noise(angle * 3 + gap, gap, 3) < 0.34 || Math.sin(angle) < -0.4) continue
      layer.dot(38 + Math.cos(angle) * rx, 9 + Math.sin(angle) * ry, hex(ink))
    }
  }
  ring(24, 6.4, '#eafff4', 1)
  ring(25, 7.2, '#a8ecd9', 2)
  ring(35, 11, '#58c2bb', 5)
  return layer
}
// Hides where the great body goes into the ground
function bank(colours: string[]) {
  const layer = new Layer(320, 40)
  const ramp = spread(7, ...colours)
  const balls = Array.from({ length: 34 }, (_, i) => ({ x: 14 + i * 8.9, y: 20 + Math.abs(i - 16.5) * 0.3 + noise(i, 2, 4) * 4, r: 9 + noise(i, 3, 4) * 5, flat: 0.42 }))
  lumps(layer, balls, ramp.slice(1, 6), { seed: 12, grain: 7, rough: 0.2 })
  // Runs out into the floor
  layer.each((_color, x, y) => {
    const out = clampTo((y - 18) / 9)
    if (out > bayer(x, y)) layer.set(x, y, [0, 0, 0], 0)
    return undefined
  })
  return layer
}

// Where the water breaks on it
function foam() {
  const layer = new Layer(320, 40)
  for (const [y, long, ink, share] of [[13, 118, '#f0fff6', 0.5], [15, 132, '#a8ecd9', 0.5], [19, 146, '#58c2bb', 0.42], [24, 126, '#3aa3a8', 0.34]] as const)
    layer.fill(160 - long, y - 3, 160 + long, y + 4, (x, py) => {
      const bow = y + ((x - 160) / long) ** 2 * -5
      return Math.abs(py - bow) < 1 && noise(x / 8, y, 5) < share + 0.1 ? hex(ink) : undefined
    })
  return layer
}

const clampTo = (value: number) => Math.min(1, Math.max(0, value))
const once = <T>(make: () => T) => {
  let made: T | undefined
  return () => (made ??= make())
}
const skies = { 1: once(() => heaven(CALM, 'calm', 0)), 2: once(() => heaven(WINDY, 'windy', 1)), 3: once(() => heaven(FLOODED, 'flooded', 1.6)) }
const fars = { 1: once(() => distance(CALM, false)), 2: once(() => distance(WINDY, false)), 3: once(() => distance(FLOODED, true)) }
// What a pool sees when it looks up
const above = (phase: 1 | 2 | 3) => {
  const layer = new Layer(W, H)
  layer.stamp(skies[phase]())
  layer.stamp(moon(), 346 - 156, -16)
  layer.stamp(fars[phase]())
  return layer
}

export const ARENA_PICTURES: Record<string, () => Layer> = {
  sky1: skies[1], sky2: skies[2], sky3: skies[3], far1: fars[1], far2: fars[2], far3: fars[3], moon,
  ground1: () => drySeabed(CALM, above(1), false), ground2: () => drySeabed(WINDY, above(2), true), ground3: () => backOnTop(FLOODED, above(3)), surge, breaker,
  'near-left': () => nearSide(true, false), 'near-right': () => nearSide(false, false), 'near-left-wet': () => nearSide(true, true), 'near-right-wet': () => nearSide(false, true),
  burrow1: () => burrow(CALM.sand), burrow2: () => burrow(WINDY.sand), burrow3: ripple, bank1: () => bank(CALM.sand), bank2: () => bank(WINDY.sand), bank3: foam,
}
