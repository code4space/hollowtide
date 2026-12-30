import { BOARD, luckOf, toward, type PixelBody, type Put } from './pixels'
import type { DefeatStyle } from './styles'

type Color = readonly [number, number, number]
// Draws the body at a moment from 0 to 1. At 1 it shows what is left behind
type Fall = (body: PixelBody, t: number, put: Put) => void

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from))
const slowIn = (t: number) => t * t
const slowOut = (t: number) => 1 - (1 - t) ** 2
const smooth = (t: number) => t * t * (3 - 2 * t)
// Drops, then hops twice
const bounce = (t: number) => (t < 0.62 ? slowIn(t / 0.62) : t < 0.84 ? 1 - 0.14 * Math.sin(((t - 0.62) / 0.22) * Math.PI) : 1 - 0.05 * Math.sin(((t - 0.84) / 0.16) * Math.PI))

const WHITE: Color = [255, 255, 255]
const WATER: Color = [63, 155, 232]
const FOAM: Color = [205, 236, 255]
const ASH: Color = [84, 76, 92]
const COAL: Color = [44, 36, 50]
const FIRE: Color = [255, 122, 42]
const SPARK: Color = [255, 226, 122]
const STRAW: Color = [140, 104, 62]
const SPROUT: Color = [126, 214, 104]
const SHADE: Color = [33, 28, 58]
const DUSK: Color = [138, 120, 200]
const ICE: Color = [190, 230, 250]
const SOOT: Color = [30, 26, 38]
const DULL: Color = [96, 92, 120]
const LAMP: Color = [255, 240, 178]

const middle = ({ left, right }: PixelBody) => (left + right + 1) / 2
const wide = ({ left, right }: PixelBody) => right - left + 1
const tall = ({ ground, top }: PixelBody) => ground - top
const height = (body: PixelBody, i: number) => (body.ground - body.y[i]!) / tall(body)
const across = (body: PixelBody, i: number) => (body.x[i]! - body.left) / wide(body)
const dot = (put: Put, x: number, y: number, [r, g, b]: Color, size = 1) => {
  for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) put(x + dx, y + dy, r, g, b)
}
// A flat heap, denser in the middle
const heap = (body: PixelBody, i: number, reach: number, rise: number): [number, number] => {
  const side = luckOf(i, 7) + luckOf(i, 13) - 1
  const at = middle(body) + side * wide(body) * reach
  return [at, body.ground - 1 - luckOf(i, 3) * rise * (1 - Math.abs(side))]
}

// Loses its shape, then runs out over the ground
const dissolve: Fall = (body, t, put) => {
  const wobble = Math.sin(clamp(t / 0.3) * Math.PI) * 3
  const sink = slowIn(part(t, 0.16, 0.8))
  const spread = slowOut(part(t, 0.4, 1))
  for (let i = 0; i < body.count; i++) {
    const v = height(body, i)
    if (body.luck[i]! < sink * 0.82) continue
    const x = body.x[i]! + Math.sin(body.y[i]! * 0.42 + t * 22) * wobble * (1 - sink)
    const reach = (x - middle(body)) / wide(body)
    const flat = (luckOf(i, 17) * 9 - 6) * spread * Math.max(0, 1 - Math.abs(reach) * 1.6)
    const [px, py] = [middle(body) + (x - middle(body)) * (1 + spread * 0.7), body.ground - 1 - v * tall(body) * (1 - sink) + flat]
    const color = body.luck[i]! > 0.94 ? FOAM : WATER
    // Two wide, so the water stays whole
    for (const k of [0, 1]) toward(put, px + k, py, body.rgb, i, color, clamp(t * 2.4) * 0.82)
  }
  // Drops leap where it lands
  for (let i = 0; i < 22 && t > 0.42 && t < 0.98; i++) {
    const at = part(t, 0.42 + luckOf(i, 1) * 0.2, 0.98)
    if (at > 0 && at < 1) dot(put, middle(body) + (i - 11) * 4.6 * at * 1.4, body.ground - Math.sin(at * Math.PI) * (12 + luckOf(i, 2) * 20), i % 3 ? WATER : FOAM, i % 4 ? 1 : 2)
  }
}

// A glowing line eats its way up, ash stays
const burnOut: Fall = (body, t, put) => {
  const line = t * 1.45 - 0.2
  for (let i = 0; i < body.count; i++) {
    const edge = height(body, i) * 0.86 + body.luck[i]! * 0.2 - line
    if (edge > 0.09) toward(put, body.x[i]!, body.y[i]!, body.rgb, i, COAL, clamp(t * 1.6) * 0.45)
    else if (edge > 0.035) dot(put, body.x[i]!, body.y[i]!, FIRE)
    else if (edge > 0) dot(put, body.x[i]!, body.y[i]!, SPARK)
    else if (i % 5 === 0) {
      const age = clamp(-edge * 1.5 + part(t, 0.86, 1))
      if (i % 10 === 0) {
        const [x, y] = heap(body, i, 0.42, 9)
        const down = slowIn(clamp(age * 2.4))
        dot(put, body.x[i]! + (x - body.x[i]!) * down, body.y[i]! + (y - body.y[i]!) * down, luckOf(i, 5) > 0.95 ? FIRE : i % 20 ? ASH : COAL)
      } else if (age < 0.55) dot(put, body.x[i]! + Math.sin(age * 9 + i) * 5, body.y[i]! - age * 62, age < 0.25 ? SPARK : FIRE)
    }
  }
}

// Bows its head, dries up, and leaves a sprout
const wilt: Fall = (body, t, put) => {
  const bow = smooth(part(t, 0, 0.7))
  const sink = slowIn(part(t, 0.38, 0.95))
  for (let i = 0; i < body.count; i++) {
    const v = height(body, i)
    if (body.luck[i]! < part(t, 0.55, 1) * 0.86) continue
    const x = body.x[i]! + v * v * bow * 30
    const y = body.ground - 1 - v * tall(body) * (1 - bow * v * 0.42) * (1 - sink * 0.93)
    toward(put, x, y, body.rgb, i, STRAW, bow * 0.78)
  }
  for (let i = 0; i < 12; i++) {
    const at = part(t, 0.1 + i * 0.045, 0.62 + i * 0.03)
    if (at > 0) dot(put, middle(body) + (luckOf(i, 4) - 0.5) * wide(body) + Math.sin(at * 7 + i) * 6, body.top + (body.ground - body.top - 2) * at, i % 2 ? [255, 158, 196] : SPROUT, 2)
  }
  const grown = Math.round(part(t, 0.86, 1) * 7)
  for (let i = 0; i < grown; i++) dot(put, middle(body), body.ground - 1 - i, SPROUT)
  if (grown > 5) for (const side of [-1, 1]) dot(put, middle(body) + side * 2, body.ground - grown, SPROUT, 2)
}

// The wind takes it, grain by grain
const blowAway: Fall = (body, t, put) => {
  for (let i = 0; i < body.count; i++) {
    const start = (1 - across(body, i)) * 0.42 + body.luck[i]! * 0.16 + (1 - height(body, i)) * 0.1
    const away = part(t, start, start + 0.36)
    if (away >= 1 || (away > 0.3 && body.luck[i]! < away * 0.8)) continue
    const gust = slowIn(away)
    const [x, y] = [body.x[i]! + gust * 118, body.y[i]! - gust * 34 + Math.sin(away * 8 + body.y[i]! * 0.2) * 9 * away]
    for (let k = away > 0.05 && i % 3 === 0 ? 2 : 0; k >= 0; k--) toward(put, x + k, y, body.rgb, i, WHITE, away * 0.35)
  }
  // One light thing sinks down slowly
  const last = part(t, 0.5, 1)
  if (last > 0) {
    const at = [middle(body) + Math.sin(last * 9) * 10 * (1 - last), body.top + (body.ground - body.top - 3) * last] as const
    for (let k = -3; k <= 3; k++) dot(put, at[0] + k, at[1] - Math.round((k * k) / 5), Math.abs(k) > 2 ? DULL : [226, 232, 240])
  }
}

const BLOCK = 7
// Comes down stone by stone
const crumble: Fall = (body, t, put) => {
  const shiver = t < 0.2 ? Math.sin(t * 160) * 1.5 : 0
  for (let i = 0; i < body.count; i++) {
    const [bx, by] = [Math.floor(body.x[i]! / BLOCK), Math.floor(body.y[i]! / BLOCK)]
    const luck = luckOf(bx, by)
    const v = height(body, i)
    const fall = part(t, 0.16 + (1 - v) * 0.16 + luck * 0.1, 0.78 + luck * 0.16)
    const out = (bx * BLOCK - middle(body)) * fall * (0.18 + luck * 0.5)
    // Stones on stones, lower towards the edge
    const rest = body.ground - BLOCK - Math.floor(v * 2.6 * (1 - Math.abs(across(body, i) - 0.5) * 1.6)) * (BLOCK - 1)
    const y = by * BLOCK + (rest - by * BLOCK) * bounce(fall)
    if (v > 0.55 && luck < 0.4 && fall > 0.7) continue
    toward(put, body.x[i]! + out + shiver, Math.min(body.ground - 1, y + (body.y[i]! % BLOCK)), body.rgb, i, SOOT, fall * 0.34)
  }
  dust(body, part(t, 0.5, 1), put)
}
function dust(body: PixelBody, t: number, put: Put) {
  if (t <= 0 || t >= 1) return
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1
    if (luckOf(i, 9) < t) continue
    dot(put, middle(body) + side * (wide(body) * 0.3 + luckOf(i, 6) * 34 * slowOut(t)), body.ground - 2 - luckOf(i, 8) * 14 * slowOut(t), i % 3 ? [178, 166, 150] : [214, 204, 186], i % 4 ? 2 : 3)
  }
}

// Rows slip, then the picture goes out
const shortOut: Fall = (body, t, put) => {
  const beat = Math.floor(t * 26)
  const out = part(t, 0.55, 0.8)
  const core = body.top + tall(body) * 0.45
  for (let i = 0; i < body.count && out < 1; i++) {
    const row = Math.floor(body.y[i]! / 4)
    const slip = luckOf(row, beat) > 0.62 ? (luckOf(row, beat + 9) - 0.5) * 30 * clamp(t * 3) : 0
    const lit = beat % 4 === 1
    const [x, y] = [middle(body) + (body.x[i]! + slip - middle(body)) * (1 + slowIn(out) * 0.5) * (1 - part(t, 0.7, 0.8)), core + (body.y[i]! - core) * (1 - slowOut(out))]
    toward(put, x, y, body.rgb, i, out > 0.4 || lit ? SPARK : SOOT, out > 0.4 ? 1 : lit ? 0.75 : 0.5)
  }
  if (t > 0.78) {
    for (let i = 0; i < 120; i++) dot(put, ...heap(body, i, 0.34, 2), i % 6 ? SOOT : ASH)
    const jump = Math.floor(t * 18)
    if (t < 1) for (let i = 0; i < 6; i++) dot(put, middle(body) + (luckOf(i, jump) - 0.5) * 34, body.ground - 3 - luckOf(jump, i) * 18, SPARK, 2)
  }
}

const SHARD = 15
// Freezes through, holds its breath, and breaks
const shatter: Fall = (body, t, put) => {
  const frozen = part(t, 0, 0.24)
  const burst = part(t, 0.3, 1)
  for (let i = 0; i < body.count; i++) {
    const skew = body.x[i]! + body.y[i]! * 0.5
    const [cx, cy] = [Math.floor(skew / SHARD), Math.floor((body.y[i]! - body.x[i]! * 0.35) / SHARD)]
    const luck = luckOf(cx, cy)
    const seam = Math.abs(skew % SHARD) < 1.4 && t > 0.2
    if (burst > 0.5 && luck < 0.34) continue
    // Each piece moves as one
    const [py, px] = [(cy * SHARD * 1 + 0.35 * cx * SHARD) / 1.175 + 8, (cx * SHARD - 0.5 * cy * SHARD) / 1.175 + 5]
    const land = slowIn(clamp(burst * 1.35))
    const [lx, ly] = [body.x[i]! - px, (body.y[i]! - py) * (1 - land * 0.45)]
    const x = px + ((px - middle(body)) * 0.9 + (luck - 0.5) * 54) * slowOut(burst) + lx
    const y = py + (body.ground - 6 - py) * land - Math.sin(Math.min(1, burst * 1.35) * Math.PI) * (12 + luck * 30) + ly
    toward(put, x, Math.min(body.ground - 1, y), body.rgb, i, seam ? WHITE : ICE, seam ? 1 : clamp(frozen * 0.78 + (luck > 0.8 && burst > 0 ? 0.2 : 0)))
  }
}

// Every column runs down at its own pace
const melt: Fall = (body, t, put) => {
  for (let i = 0; i < body.count; i++) {
    const column = luckOf(Math.floor(body.x[i]! / 3), 5)
    const run = slowIn(part(t, column * 0.26, 0.66 + column * 0.26))
    const v = height(body, i)
    if (body.luck[i]! < run * 0.8) continue
    const spread = slowOut(part(t, 0.45, 1))
    const y = body.ground - 1 - v * tall(body) * (1 - run) - (body.luck[i]! - 0.4) * 5 * spread * (1 - Math.abs(across(body, i) - 0.5) * 2)
    toward(put, middle(body) + (body.x[i]! - middle(body)) * (1 + spread * 0.5) + Math.sin(body.y[i]! * 0.25 + t * 6) * (1 - run) * run * 5, y, body.rgb, i, SOOT, run * 0.18)
  }
  for (let i = 0; i < 6; i++) {
    const pop = part(t, 0.5 + i * 0.07, 0.68 + i * 0.07)
    if (pop <= 0 || pop >= 1) continue
    const size = 1 + Math.round(pop * 3)
    const [x, y] = [middle(body) + (luckOf(i, 3) - 0.5) * wide(body), body.ground - 3 - pop * 5]
    for (let k = -size; k <= size; k++) for (const way of [-1, 1]) dot(put, x + k, y + way * Math.round(Math.sqrt(size * size - k * k)), WHITE)
  }
}

// Darkness fills it from the ground, then drifts off
const fade: Fall = (body, t, put) => {
  const fill = t * 2.1
  const off = part(t, 0.42, 1)
  for (let i = 0; i < body.count; i++) {
    const v = height(body, i)
    const dark = clamp((fill - v) * 4)
    const gone = part(off, v * 0.34 + body.luck[i]! * 0.2, v * 0.34 + 0.62)
    if (gone >= 1 || body.luck[i]! < gone * 0.9) continue
    const smoke = slowOut(gone)
    toward(put, body.x[i]! + Math.sin(body.y[i]! * 0.16 + t * 8) * smoke * 12, body.y[i]! - smoke * 30, body.rgb, i, dark > 0 && dark < 0.9 ? DUSK : SHADE, dark * (body.luck[i]! > 0.95 ? 0.7 : 0.96))
  }
  const pool = part(t, 0.1, 0.5) * (1 - part(t, 0.8, 1) * 0.4)
  for (let i = 0; i < 180; i++) {
    const angle = luckOf(i, 1) * Math.PI * 2
    const reach = Math.sqrt(luckOf(i, 2)) * pool
    dot(put, middle(body) + Math.cos(angle) * reach * wide(body) * 0.55, body.ground - 1 + Math.sin(angle) * reach * 4, i % 9 ? SHADE : DUSK)
  }
}

// All its light gathers in one point, flickers, and is out
const lightOut: Fall = (body, t, put) => {
  const core = [middle(body), body.top + tall(body) * 0.5] as const
  const gather = part(t, 0.12, 0.56)
  for (let i = 0; i < body.count && gather < 1; i++) {
    const pull = slowIn(part(gather, body.luck[i]! * 0.3, 0.7 + body.luck[i]! * 0.3))
    if (pull >= 1) continue
    const turn = pull * 2.4
    const [dx, dy] = [body.x[i]! - core[0], body.y[i]! - core[1]]
    toward(put, core[0] + (dx * Math.cos(turn) - dy * Math.sin(turn)) * (1 - pull), core[1] + (dx * Math.sin(turn) + dy * Math.cos(turn)) * (1 - pull), body.rgb, i, LAMP, clamp(t * 3) * 0.55 + pull * 0.45)
  }
  const flame = t < 0.3 ? 0 : t > 0.86 ? 0 : t > 0.62 && t < 0.67 ? 1 : t > 0.74 && t < 0.79 ? 1 : 5
  for (let dy = -flame; dy <= flame; dy++) for (let dx = -flame; dx <= flame; dx++) {
    const reach = Math.hypot(dx, dy)
    if (reach <= flame) dot(put, core[0] + dx, core[1] + dy, reach < flame * 0.55 ? WHITE : LAMP)
  }
  const smoke = part(t, 0.86, 1)
  for (let i = 0; i < 16 && smoke > 0; i++) if (luckOf(i, 4) > smoke * 0.6) dot(put, core[0] + Math.sin(i * 0.7 + smoke * 3) * 4, core[1] - i * smoke * 2, DULL)
  if (t > 0.86) for (let i = 0; i < 60; i++) dot(put, ...heap(body, i, 0.22, 2), i % 5 ? DULL : LAMP)
}

const FLIGHT: readonly (readonly [number, number])[] = [[0, 0], [26, -34], [-34, -46], [38, -22], [-20, -56], [10, -20], [0, 0]]
// Lets go of its air, all over the place
const deflate: Fall = (body, t, put) => {
  const flight = part(t, 0.12, 0.72)
  const at = flight * (FLIGHT.length - 1)
  const leg = Math.min(FLIGHT.length - 2, Math.floor(at))
  const [from, to] = [FLIGHT[leg]!, FLIGHT[leg + 1]!]
  const share = smooth(at - leg)
  const puffed = 1 + Math.sin(part(t, 0, 0.12) * Math.PI) * 0.12
  const size = puffed * (1 - flight * 0.55)
  const flat = part(t, 0.72, 0.9)
  const [ox, oy] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]
  const way = flight > 0 && flat === 0 && to[0] < from[0] ? -1 : 1
  for (let i = 0; i < body.count; i++) {
    if (flight > 0.2 && body.luck[i]! < flight * 0.6) continue
    const v = height(body, i)
    const x = middle(body) + ox + (body.x[i]! - middle(body)) * size * way * (1 + flat * 0.5)
    toward(put, x, body.ground - 1 + oy - v * tall(body) * size * (1 - flat * 0.8), body.rgb, i, DULL, flat * 0.4)
  }
  for (let i = 0; i < 9 && flight > 0 && flight < 1; i++) dot(put, middle(body) + ox - (to[0] - from[0]) * 0.1 * i, body.ground + oy - 14 + (luckOf(i, leg) - 0.5) * 12, i % 2 ? WHITE : FOAM, i < 4 ? 2 : 1)
}

// Heavy things fall like trees
const topple: Fall = (body, t, put) => {
  const angle = bounce(part(t, 0.12, 0.92)) * 1.5
  const totter = Math.sin(part(t, 0, 0.12) * Math.PI) * -0.09
  const [cos, sin] = [Math.cos(angle + totter), Math.sin(angle + totter)]
  const foot = middle(body) + wide(body) * 0.3
  for (let i = 0; i < body.count; i++) {
    const [dx, dy] = [body.x[i]! - foot, body.y[i]! - body.ground]
    const [x, y] = [dx * cos - dy * sin, dx * sin + dy * cos]
    // No holes where pixels turn
    toward(put, foot + x - angle * 21, Math.min(body.ground - 1, body.ground + y), body.rgb, i, DULL, part(t, 0.7, 1) * 0.55)
    if (angle > 0.1 && angle < 1.45) toward(put, foot + x - angle * 21 + 0.7, Math.min(body.ground - 1, body.ground + y), body.rgb, i, DULL, part(t, 0.7, 1) * 0.55)
  }
  dust(body, part(t, 0.6, 1), put)
}

// Pulls everything in, rocks, and is still
const curlUp: Fall = (body, t, put) => {
  const pull = smooth(part(t, 0, 0.36))
  const rocking = part(t, 0.36, 1)
  const rock = Math.sin(rocking * Math.PI * 5) * (1 - rocking) * 0.3
  const [sx, sy] = [1 - pull * 0.2, 1 - pull * 0.46]
  for (let i = 0; i < body.count; i++) {
    const v = height(body, i)
    // Corners go first, so it ends round
    const round = 1 - pull * 0.32 * (Math.abs(across(body, i) - 0.5) * 2) ** 2
    const [dx, dy] = [(body.x[i]! - middle(body)) * sx, -v * tall(body) * sy * round]
    toward(put, middle(body) + dx - dy * rock, Math.min(body.ground - 1, body.ground - 1 + dy + Math.abs(dx) * Math.abs(rock) * -0.3), body.rgb, i, DULL, rocking * 0.5)
  }
}

// Somebody pulls the thread
const unravel: Fall = (body, t, put) => {
  const pulled = part(t, 0.04, 0.92)
  let last = -1
  for (let i = 0; i < body.count; i++) {
    const row = body.y[i]! - body.top
    const along = row % 2 ? 1 - across(body, i) : across(body, i)
    const order = (row + along) / tall(body)
    if (order > pulled) {
      const sag = clamp(1 - (order - pulled) * 9) * 3
      toward(put, body.x[i]! + Math.sin(body.y[i]! + t * 30) * sag * 0.4, body.y[i]! + sag, body.rgb, i, WHITE, 0)
      continue
    }
    if (last < 0) last = i
    if (i % 6) continue
    // Runs off in a long line, then lies in loops
    const run = clamp((pulled - order) * 3.4)
    if (run < 1) {
      const from = [middle(body), body.top + pulled * tall(body)] as const
      toward(put, from[0] + run * 66, from[1] + (body.ground - 4 - from[1]) * run * run - Math.sin(run * Math.PI) * 16, body.rgb, i, WHITE, 0.2)
    } else {
      const loop = i * 0.21
      toward(put, middle(body) + 48 + Math.cos(loop) * (8 + (i % 7)), body.ground - 4 + Math.sin(loop) * 3.4, body.rgb, i, WHITE, 0.12)
    }
  }
}

export const FALLS: Record<DefeatStyle, Fall> = { dissolve, burnOut, wilt, blowAway, crumble, shortOut, shatter, melt, fade, lightOut, deflate, topple, curlUp, unravel }

export function drawFall(style: DefeatStyle, body: PixelBody, t: number, put: Put) {
  FALLS[style](body, clamp(t), put)
}
export const emptyBoard = () => new Uint8ClampedArray(BOARD.width * BOARD.height * 4)
