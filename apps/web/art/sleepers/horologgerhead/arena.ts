import { hex } from '../../kit/color.ts'
import { fbm, noise, random } from '../../scenes/kit/chance.ts'
import { bayer, mix, pick, spread, type Ramp } from '../../scenes/kit/color.ts'
import { boat, lamp, post, rope } from '../../scenes/kit/built.ts'
import { curve, Layer, type Point } from '../../scenes/kit/layer.ts'
import { glints, glow, haze } from '../../scenes/kit/light.ts'
import { lumps, rock, tuft } from '../../scenes/kit/nature.ts'
import { FLOOR } from '../../../src/features/battle/boss/horologgerhead/scene.ts'
import { bits, front, GRAIN, halo, hand, HANDS, hour, SPANS } from './light.ts'
import { ARENA, heldWave, looseWave, SKIES } from './skies.ts'

const { w: W, h: H, ground: HORIZON } = ARENA
const TAU = Math.PI * 2
const INK = hex('#080a20')

// A floor as flat as a dial, with its middle under the giant
const [EYE, FAR, CENTER] = [128, 300, 352]
const STANDS = 196
export const DISC = { edge: 176, ring: 158, inner: 96 }
const below = (x: number, y: number) => {
  const size = (y - EYE) / (STANDS - EYE)
  const [across, deep] = [(x - 256) / size - (CENTER - 256), FAR / size - FAR]
  return { size, far: Math.hypot(across, deep), angle: Math.atan2(deep, across), across, deep }
}
const above = (across: number, deep: number): { x: number; y: number; size: number } => {
  const size = FAR / (FAR + deep)
  return { x: 256 + (across + CENTER - 256) * size, y: EYE + (STANDS - EYE) * size, size }
}

interface Stone { slabs: string[]; brass: string[]; wet: number; shine: string }
const STONES: Record<1 | 2 | 3, Stone> = {
  1: { slabs: ['#1a1d46', '#262b5a', '#353c6e', '#485183', '#626d98', '#8390ad'], brass: ['#5a3c34', '#93683c', '#cf9c4a', '#f6d68a'], wet: 0.56, shine: '#cfe6ff' },
  2: { slabs: ['#2a2c4c', '#3a3e60', '#4d5374', '#646c88', '#7f889c', '#a3abb2'], brass: ['#5a3c34', '#93683c', '#cf9c4a', '#f6d68a'], wet: 0.5, shine: '#fff6dc' },
  3: { slabs: ['#0b1230', '#121f44', '#1b3158', '#28486c', '#3c6880', '#639494'], brass: ['#6a3a2c', '#b5722f', '#f0b04a', '#ffe9a0'], wet: 0.36, shine: '#a9f0e0' },
}

// Water stays open, the sky shows from under it
// Below the picture there is only the plain floor, so it gets there bit by bit
const FADE = { from: 292, to: 392 }
function sink(layer: Layer, floor: string) {
  layer.fill(0, FADE.from, W - 1, H - 1, (x, y) => ((y - FADE.from) / (FADE.to - FADE.from) > (GRAIN[(y % 4) * 4 + (x % 4)]! + 0.5) / 16 ? hex(floor) : undefined))
}
function terrace({ slabs, brass, wet, shine }: Stone, floor: string) {
  const layer = new Layer(W, H)
  const [stone, metal] = [spread(9, ...slabs), spread(5, ...brass)]
  const pool = (x: number, y: number) => {
    const { across, deep, far } = below(x, y)
    const depth = fbm(across / 74 + 9, deep / 74 + 4, 31) + Math.max(0, far - 330) / 900
    return depth - wet
  }
  layer.fill(0, HORIZON + 8, W - 1, H - 1, (x, y) => {
    const { far, angle, across, deep, size } = below(x, y)
    const shore = 700 + (noise(x / 24, 3, 6) - 0.5) * 260
    const wetness = pool(x, y)
    const onRing = Math.abs(far - DISC.ring) < 7 || Math.abs(far - DISC.edge) < 2.4 || Math.abs(far - DISC.inner) < 2.2
    const mark = Math.abs((((angle / TAU) * 12 + 12) % 1) - 0.5) < 0.5 - 0.47 && far > DISC.ring + 12 && far < DISC.edge + 34
    if (deep > shore) return undefined
    if (onRing || mark) {
      if (wetness > 0.13) return undefined
      return pick(metal, 0.72 - (y - STANDS) / 260 + (noise(across / 9, deep / 9, 3) - 0.5) * 0.5 - (wetness > 0 ? 0.3 : 0))
    }
    if (wetness > 0) return undefined
    // Slabs follow the rings
    const row = Math.floor(far / 32)
    const turn = (angle / TAU) * Math.max(6, row * 5) + row * 0.4
    const [inRow, inTurn] = [((far / 32) % 1 + 1) % 1, ((turn % 1) + 1) % 1]
    const joint = Math.min(inRow, 1 - inRow) * 32 * size < 0.8 || Math.min(inTurn, 1 - inTurn) * ((far * TAU) / Math.max(6, row * 5)) * size < 0.8
    const tone = 0.46 + (noise(row * 7.3, Math.floor(turn) * 3.1, 8) - 0.5) * 0.24 + (fbm(across / 15, deep / 15, 12) - 0.5) * 0.3 - (y - STANDS) / 560
    if (wetness > -0.022) return pick(stone, tone - 0.24)
    return pick(stone, joint ? tone - 0.2 : tone + (inRow > 0.86 ? 0.07 : 0))
  })
  // Edges of the stone catch some light over the water
  const edges: [number, number][] = []
  layer.each((_c, x, y) => { if (y > HORIZON + 10 && !layer.has(x, y + 1) && y < H - 1 && noise(x / 9, y / 5, 7) > 0.42) edges.push([x, y]); return undefined })
  for (const [x, y] of edges) layer.set(x, y, mix(layer.color(x, y), hex(shine), 0.36))
  glints(layer, HORIZON + 9, H - 1, hex(shine), { seed: 14, share: 0.05, amount: 0.4 })
  sink(layer, floor)
  return layer
}

// One stone for each hour, all around it
const HOURS = 12
function hourStones(ramp: Ramp, light: string, back: boolean) {
  const layer = new Layer(W, H)
  const stones = Array.from({ length: HOURS }, (_, i) => ((i + 0.5) / HOURS) * TAU).map((angle) => above(Math.cos(angle) * 520, Math.sin(angle) * 250 + 130))
    .filter(({ size, y }) => size > 0 && (y < STANDS - 14) === back).sort((a, b) => a.y - b.y)
  stones.forEach(({ x, y, size }, i) => {
    const [wide, tall] = [17 * size, 92 * size]
    const lean = (noise(i, 4, 2) - 0.5) * 0.3
    const shape: Point[] = [[x - wide, y], [x - wide * 0.9 + lean * tall, y - tall * 0.86], [x - wide * 0.2 + lean * tall, y - tall], [x + wide * 0.8 + lean * tall, y - tall * 0.92], [x + wide, y]]
    rock(layer, shape, ramp, { seed: 5 + i, grain: 5, tall: 1.4, cap: 0.12 })
  })
  layer.rim(hex(light), INK, 0.45)
  return layer
}

// Halden's jetty. His lamp still burns
function jetty(layer: Layer, dim: number) {
  const wood = spread(6, '#121638', '#2a2c52', '#4d4a6e', '#807a92')
  const y = HORIZON + 3
  for (let x = 6; x < 62; x += 12) post(layer, x, y - 7, y + 5, wood, 2)
  layer.rect(0, y - 8, 66, 2, wood[4]!)
  layer.rect(0, y - 6, 66, 1, wood[1]!)
  lamp(layer, 60, y - 8, 17, { iron: wood[1]!, glass: hex('#ffc861'), core: hex('#fff6d8') })
  glow(layer, 60, y - 24, 22, hex('#ffb450'), { strength: 0.5 * dim, rings: 4 })
  boat(layer, { x: 84, y: y + 3, length: 24, turn: -4, hull: spread(5, '#171b40', '#4e5690'), trim: hex('#8a8fbc'), inside: hex('#0f1230') })
}
function distance({ ramp, light, mist, veil, lampLight }: { ramp: string[]; light: string; mist: string; veil: number; lampLight: number }) {
  const layer = hourStones(spread(6, ...ramp), light, true)
  haze(hex(mist), veil)(layer)
  jetty(layer, lampLight)
  return layer
}
// Far away and flat, as if it had never meant it
function calmBand() {
  const layer = distance({ ramp: ['#23284e', '#3a4268', '#565f80', '#7d879a'], light: '#c6cfd2', mist: '#7f8aa0', veil: 0.24, lampLight: 0.4 })
  const back = new Layer(W, H)
  back.fill(0, HORIZON - 16, W - 1, HORIZON, (x, y) => {
    const top = HORIZON - 7 - Math.sin((x / W) * Math.PI) * 6 + (noise(x / 13, 1, 4) - 0.5) * 2
    if (y < top) return undefined
    return y - top < 1.5 ? hex('#a9bfc4') : bayer(x, y) < 0.3 ? hex('#4a6480') : hex('#3d5674')
  })
  back.stamp(layer)
  return back
}

const [NEAR_W, NEAR_H] = [150, 288]
const IRON = ['#07071a', '#12122e', '#1f1f44', '#33335e', '#4f4f80']
function cog(layer: Layer, x: number, y: number, r: number, teeth: number, ramp: Ramp, turn = 0) {
  const tooth = (angle: number) => Math.abs((((angle / TAU) * teeth + turn) % 1 + 1) % 1 - 0.5) < 0.25
  layer.ellipse(x, y, r * 1.14, r * 1.14, (px, py) => {
    const [dx, dy] = [px - x, py - y]
    const [far, angle] = [Math.hypot(dx, dy) / r, Math.atan2(dy, dx)]
    if (far > 1 && !tooth(angle)) return undefined
    const spoke = Math.abs((((angle / TAU) * 5 + turn) % 1 + 1) % 1 - 0.5) * far
    if (far < 0.74 && far > 0.26 && spoke > 0.1) return undefined
    return pick(ramp, 0.42 - (dx * 0.5 + dy * 0.7) / r * 0.34 + (noise(px / 4, py / 4, 6) - 0.5) * 0.24)
  })
}
function weight(layer: Layer, x: number, bottom: number, tall: number, ramp: Ramp) {
  for (let y = 0; y < bottom - tall; y += 6) layer.line([[x, y], [x + (y % 12 ? 1.6 : -1.6), y + 3], [x, y + 6]], ramp[3]!, 1.6)
  layer.fill(x - 9, bottom - tall, x + 9, bottom, (px, py) => pick(ramp, 0.66 - Math.abs(px - x + 3) / 14 + (Math.abs(((py - bottom) % 13) + 6) < 1 ? -0.3 : 0)))
  layer.ellipse(x, bottom - tall, 9, 3, ramp[4]!)
}
// Works that belonged to somebody larger
function nearSide(left: boolean, late: boolean) {
  const layer = new Layer(NEAR_W, NEAR_H)
  const ramp = spread(6, ...IRON)
  const at = (x: number) => (left ? x : NEAR_W - 1 - x)
  const lit = hex(late ? '#ffb45a' : '#5d7ab0')
  // Short on the side of the dial
  weight(layer, at(16), left ? 132 : 78, left ? 54 : 44, ramp)
  weight(layer, at(41), left ? 74 : 46, left ? 40 : 34, ramp)
  // Low on the side of the team
  cog(layer, at(4), left ? 272 : 242, left ? 30 : 42, left ? 11 : 13, ramp, 0.2)
  cog(layer, at(left ? 42 : 54), left ? 286 : 276, left ? 18 : 25, 9, ramp, 0.1)
  layer.rim(lit, ramp[0]!, 0.5)
  const line = rope(layer, [at(-2), 20], [at(66), -4], 26, ramp[3]!, 1)
  for (const i of [7, 12, 17]) {
    const [x, y] = line[Math.min(i, line.length - 1)]!
    layer.line(curve([[x, y], [x - 2, y + 9], [x + 1, y + 19]], 6), hex('#1d4a52'), 2)
  }
  const stones = new Layer(NEAR_W, NEAR_H)
  lumps(stones, [{ x: at(10), y: 290, r: 15 }, { x: at(34), y: 294, r: 12 }, { x: at(74), y: 292, r: 8 }], ramp, { seed: left ? 3 : 8 })
  stones.rim(lit, ramp[0]!, 0.4)
  layer.stamp(stones)
  tuft(layer, at(28), 284, 20, spread(5, '#0c1e30', '#17413f', '#2d6b58'), 'weed', left ? 4 : -4)
  return layer
}

// Hanging in the air since that evening
function drops() {
  const layer = new Layer(W, 190)
  const next = random('drops')
  const [edge, body, shine] = [hex('#2f7fa0'), hex('#8fd6e0'), hex('#ffffff')]
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [next() * W, 8 + next() * 176, 0.9 + next() ** 3 * 2.6]
    layer.ellipse(x, y, r, r * 1.25, edge)
    layer.ellipse(x, y, r * 0.66, r * 0.9, body)
    if (r > 1.6) layer.line([[x, y - r * 1.2], [x, y - r * 2]], edge, 1)
    layer.dot(x - r * 0.4, y - r * 0.4, shine)
  }
  return layer
}

// Where the water breaks on it
function lap(inks: string[]) {
  const layer = new Layer(320, 40)
  for (const [i, [y, long]] of ([[14, 112], [16, 128], [20, 142], [25, 124]] as const).entries())
    layer.fill(160 - long, y - 6, 160 + long, y + 4, (x, py) => {
      const bow = y + ((x - 160) / long) ** 2 * -5
      return Math.abs(py - bow) < 1 && noise(x / 8, y, 5) < 0.56 - i * 0.05 ? hex(inks[i]!) : undefined
    })
  return layer
}

const NIGHT = { ramp: ['#141b45', '#212c60', '#36427a', '#5a6594'], light: '#a9c4e8', mist: '#46608c', veil: 0.2, lampLight: 1 }
const LATE = { ramp: ['#070d28', '#0f1c40', '#1b3356', '#2f5a6e'], light: '#7fd0c4', mist: '#2f6a74', veil: 0.14, lampLight: 1.3 }
export const ARENA_PICTURES: Record<string, () => Layer> = {
  ...SKIES, held: heldWave, loose: looseWave, drops, hour, bits, front,
  halo: () => halo(SPANS.halo), 'halo-wide': () => halo(SPANS['halo-wide']), hand: () => hand(HANDS.hand), 'hand-wide': () => hand(HANDS['hand-wide']),
  far1: () => distance(NIGHT), far2: calmBand, far3: () => distance(LATE),
  ground1: () => terrace(STONES[1], FLOOR[1]), ground2: () => terrace(STONES[2], FLOOR[2]), ground3: () => terrace(STONES[3], FLOOR[3]),
  'near-left': () => nearSide(true, false), 'near-right': () => nearSide(false, false), 'near-left-late': () => nearSide(true, true), 'near-right-late': () => nearSide(false, true),
  bank1: () => lap(['#e6f4ff', '#a9cdec', '#6a96c8', '#456ba4']), bank2: () => lap(['#fffaea', '#d9e2dc', '#a8b8bc', '#7c90a0']), bank3: () => lap(['#eafff4', '#a8ecd9', '#58c2bb', '#3aa3a8']),
}
