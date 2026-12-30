import type { Element } from '@hollowtide/contracts'
import { during, glide, type Ctx, type Spot } from '../../../stage/canvas'
import type { Look } from '../../../stage/creature'
import { drawGlow } from '../../../stage/glow'
import { iceBlock } from '../../../stage/looks/frost'
import { jag } from '../../../stage/looks/spark'
import { chance, dot, hoop } from '../../../stage/strokes'

export interface Body extends Look {
  x: number; y: number; lift: number; show: boolean
  // Nothing below it could catch its shadow
  afloat?: boolean
}
export interface Trace { ctx: Ctx; x: number; y: number; half: number; tall: number; way: number; time: number; seat: Spot; narrow: boolean
  // Dots between the seat and the upper edge of the view
  room: number
}

// How an element comes out of the hollow, way runs from 0 to 1
export interface Way {
  body: (way: number, seat: Spot, narrow: boolean, tall: number, room?: number) => Partial<Body>
  behind?: (trace: Trace) => void
  before?: (trace: Trace) => void
}

export const HOLLOW: Spot = [0, -13]
// Without a frame it moves as it likes
export const STILL: Body = { x: 0, y: 0, lift: 0, show: true }
const SMALL = 0.94
const { sin, PI, max, min, round } = Math

const between = ([ax, ay]: Spot, [bx, by]: Spot, share: number) => ({ x: ax + (bx - ax) * share, y: ay + (by - ay) * share })
// Out of the hollow in one leap
const leap = (way: number, seat: Spot, from: number, to: number, high: number) => {
  const share = during(way, from, to)
  return { ...between(HOLLOW, seat, share), lift: sin(share * PI) * high }
}
const inside = (more: Partial<Body> = {}): Partial<Body> => ({ x: HOLLOW[0], y: HOLLOW[1], dark: 1, wide: SMALL, tall: SMALL, ...more })
const at = ([x, y]: Spot, more: Partial<Body> = {}): Partial<Body> => ({ x, y, ...more })
const place = ({ x, y }: Trace, [sx, sy]: Spot): Spot => [x + sx, y + sy]

function puddle(ctx: Ctx, [x, y]: Spot, reach: number, inks: readonly [string, string, string], time: number) {
  if (reach < 3) return
  for (let row = -7; row <= 7; row++) {
    const wide = round(Math.sqrt(1 - (row / 7.6) ** 2) * reach + sin(row * 1.7 + time * 5) * 1.5)
    ctx.fillStyle = row === -4 || row === 3 ? inks[0] : row < 0 ? inks[1] : inks[2]
    ctx.fillRect(round(x) - wide, round(y) + row, wide * 2, 1)
  }
}
const WATER = ['#8fe2ee', '#2874b4', '#3390cd'] as const
const SLIME = ['#c4f07c', '#3f7f3c', '#4f9a44'] as const

const tide: Way = {
  body(way, seat) {
    if (way < 0.3) return inside({ tall: SMALL * (1 - glide(way / 0.3) * 0.9), wide: SMALL + way * 1.4, lit: { ink: '#2f86c8', share: during(way, 0, 0.2) } })
    const up = glide(during(way, 0.42, 0.96))
    return at(seat, { sink: (1 - up) * 92, show: way > 0.42, lit: { ink: '#7cd4ee', share: 1 - during(way, 0.62, 0.98) }, x: seat[0] + sin(way * 26) * 1.6 * (1 - up) })
  },
  behind: (trace) => puddle(trace.ctx, place(trace, trace.seat), (trace.half + 14) * during(trace.way, 0.16, 0.45), WATER, trace.time),
  before({ ctx, x, y, half, way, time, seat }) {
    for (let i = 0; i < 12; i++) {
      const age = (time * 1.5 + chance(i, 3)) % 1
      if (way > 0.4) dot(ctx, x + seat[0] + (chance(i, 4) - 0.5) * half * 2, y + seat[1] - age * 46, i % 3 ? 1 : 2, i % 2 ? '#9ce6f2' : '#ffffff')
    }
  },
}

const HEAT = ['#ffffff', '#ffe08a', '#ff9a3c', '#e8472c'] as const
const ember: Way = {
  body(way, seat) {
    if (way < 0.22) return inside({ tall: SMALL - glide(way / 0.22) * 0.16, wide: SMALL + glide(way / 0.22) * 0.1, lit: { ink: '#ff9a3c', share: way / 0.22 } })
    return { ...leap(way, seat, 0.22, 1, 58), lit: { ink: way < 0.72 ? '#ffd36a' : '#ff9a3c', share: 1 - during(way, 0.66, 0.98) }, tall: 1.06 }
  },
  behind({ ctx, x, y, tall, way, seat }) {
    for (let i = 0; i < 26; i++) {
      const then = way - i * 0.018
      if (then < 0.24) break
      const { x: dx, y: dy, lift } = leap(then, seat, 0.22, 1, 58)
      for (const side of [0, 1]) dot(ctx, x + dx + (chance(i, 5 + side) - 0.5) * 30, y + dy - lift - tall * (0.2 + chance(i, 8 + side) * 0.6) + i * 0.7, max(1, 4 - i / 7), HEAT[min(3, Math.floor(i / 6))]!)
    }
  },
}

const PETALS = ['#fff0f2', '#ffb2c6', '#e8749a', '#a6dc6a'] as const
const bloom: Way = {
  body(way, seat) {
    if (way < 0.26) return inside({ tall: SMALL - glide(way / 0.26) * 0.8, wide: SMALL - glide(way / 0.26) * 0.8, lit: { ink: '#a6dc6a', share: way / 0.26 } })
    if (way < 0.5) return { ...leap(way, seat, 0.26, 0.5, 30), tall: 0.14, wide: 0.14, lit: { ink: '#a6dc6a', share: 1 } }
    const open = during(way, 0.5, 0.96)
    const size = 0.14 + glide(open) * 0.86 + sin(open * PI) * 0.12
    return at(seat, { tall: size, wide: size * (0.8 + open * 0.2), lit: { ink: '#cdf09a', share: 1 - during(way, 0.62, 0.94) } })
  },
  before({ ctx, x, y, half, tall, way, seat }) {
    const open = during(way, 0.46, 1)
    if (open <= 0) return
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * PI * 2 + open * 2.4
      const reach = (half + 20) * glide(open) * (0.7 + chance(i, 2) * 0.5)
      const [px, py] = [x + seat[0] + Math.cos(angle) * reach, y + seat[1] - tall * 0.42 + sin(angle) * reach * 0.8]
      ctx.fillStyle = PETALS[i % 4]!
      ctx.fillRect(round(px), round(py), sin(angle * 2) > 0 ? 3 : 2, sin(angle * 2) > 0 ? 2 : 3)
    }
  },
}

// Down from the crown, as a leaf falls
const drift = (way: number, seat: Spot) => {
  const fall = during(way, 0.16, 1)
  const swing = sin(fall * PI * 2.5) * 40 * (1 - fall) ** 0.8
  return { x: seat[0] + swing, y: seat[1], lift: (1 - glide(fall)) * 132, lean: Math.cos(fall * PI * 2.5) * 0.24 * (1 - fall) }
}
const gale: Way = {
  body: (way, seat) => (way < 0.16 ? inside({ lift: glide(way / 0.16) * 60, tall: SMALL + way * 2, show: way < 0.12 }) : { ...drift(way, seat), dark: 1 - during(way, 0.2, 0.5) }),
  before({ ctx, x, y, half, tall, way, seat }) {
    const { x: dx, lift } = drift(way, seat)
    for (let line = 0; line < 3; line++) for (let i = 0; i < 34; i++) {
      const angle = way * 11 - i * 0.075 + line * 2.1
      if (sin(angle) < 0) continue
      ctx.globalAlpha = (1 - i / 34) * 0.9
      dot(ctx, x + dx + Math.cos(angle) * (half + 13 - line * 3), y + seat[1] - lift - tall * (0.16 + line * 0.3) + sin(angle) * 7, i < 9 ? 2 : 1, i < 12 ? '#ffffff' : '#bfeee0')
    }
    ctx.globalAlpha = 1
  },
}

const CLODS = ['#ecc99a', '#b98a68', '#805a56', '#4c3547'] as const
const stone: Way = {
  body(way, seat) {
    if (way < 0.24) return inside({ sink: glide(way / 0.24) * 80, x: HOLLOW[0] + (round(way * 60) % 2) })
    const up = during(way, 0.56, 0.8) ** 0.6
    const fall = during(way, 0.86, 1)
    return at(seat, { x: seat[0] + (up < 1 ? (round(way * 70) % 2) * 2 - 1 : 0), show: way > 0.54, sink: (1 - up) * 94, lift: up < 1 ? 0 : (1 - fall ** 2) * 9, dark: 1 - during(way, 0.6, 0.8) })
  },
  before({ ctx, x, y, half, way, seat }) {
    // Something travels under the grass
    const head = during(way, 0.1, 0.54)
    for (let i = 0; i < 20; i++) {
      const own = i / 20
      const since = (head - own) * 3.4
      if (since <= 0 || since > 1) continue
      const high = sin(since * PI) * (9 + chance(i, 4) * 7)
      const { x: px, y: py } = between(HOLLOW, [seat[0], seat[1] + 5], own)
      for (const side of [-1, 1]) dot(ctx, x + px + side * (6 + chance(i, 5) * 18), y + py - high, 3, CLODS[i % 4]!)
    }
    const out = during(way, 0.54, 0.94)
    if (out > 0 && out < 1) for (let i = 0; i < 26; i++) {
      const angle = PI * (1 + (i + 0.5) / 26)
      const far = (half + 26) * (1 - (1 - out) ** 2) * (0.6 + chance(i, 6) * 0.6)
      dot(ctx, x + seat[0] + Math.cos(angle) * far, y + seat[1] + sin(angle) * far * 0.9 + out * out * 58, 2 + (i % 3), CLODS[i % 4]!)
    }
  },
}

const JUMPS: readonly Spot[] = [[-64, -34], [58, -52]]
const spark: Way = {
  body(way, seat) {
    if (way < 0.2) return inside({ lit: { ink: '#ffd84a', share: during(way, 0.08, 0.2) } })
    const hop = Math.floor(during(way, 0.2, 0.8) * 3)
    const since = during(way, 0.2, 0.8) * 3 - hop
    const [jx, jy] = hop < 2 ? JUMPS[hop]! : [0, 0]
    return { x: seat[0] + jx, y: seat[1], lift: -jy, frame: hop < 2 ? 9 : 0, flip: hop === 0, lit: { ink: '#fffef0', share: hop < 2 ? 1 - since * 0.55 : 1 - during(way, 0.62, 0.96) } }
  },
  before({ ctx, x, y, tall, way, seat }) {
    const stops: Spot[] = [[HOLLOW[0], HOLLOW[1] - tall / 2], ...JUMPS.map(([jx, jy]): Spot => [seat[0] + jx, seat[1] + jy - tall / 2]), [seat[0], seat[1] - tall / 2]]
    for (let i = 0; i < 3; i++) {
      const since = way - (0.2 + i * 0.2)
      if (since < 0 || since > 0.16) continue
      const [from, to] = [stops[i]!, stops[i + 1]!]
      jag(ctx, [x + from[0], y + from[1]], [x + to[0], y + to[1]], 5 + i * 3, 16, since < 0.07 ? 3 : 1)
    }
  },
}

const frost: Way = {
  body: (way, seat) => (way < 0.14 ? inside({ lit: { ink: '#2c5f9c', share: way / 0.14 * 0.7 } }) : { ...between(HOLLOW, seat, glide(during(way, 0.14, 0.8))), lift: 0, frame: 0, lit: { ink: '#6aa8de', share: 0.62 } }),
  before(trace) {
    const { ctx, way, seat, half } = trace
    const { x, y } = between(HOLLOW, seat, glide(during(way, 0.14, 0.8)))
    iceBlock({ ...trace, x: trace.x + round(x), y: trace.y + round(y) }, during(way, 0, 0.16))
    // It leaves a cold track, and cracks before it bursts
    for (let i = 0; i < 16; i++) {
      const own = i / 16
      if (own > during(way, 0.14, 0.8)) break
      const spot = between(HOLLOW, [seat[0], seat[1] + 7], own)
      dot(ctx, trace.x + spot.x + (chance(i, 3) - 0.5) * half * 1.8, trace.y + spot.y, 2, i % 2 ? '#e8fbff' : '#a4d8f4')
    }
    const crack = during(way, 0.82, 1)
    if (crack > 0) for (let i = 0; i < 5; i++) if (crack > i / 5) {
      const top = trace.y + seat[1] - 20 - i * 13
      crackLine(ctx, trace.x + seat[0] - 14 + (i % 2) * 24, top, i)
    }
  },
}
function crackLine(ctx: Ctx, x: number, y: number, salt: number) {
  for (let i = 0; i < 10; i++) dot(ctx, x + i * (salt % 2 ? -1 : 1), y + round((chance(i, salt) - 0.4) * 5) + i * 0.6, 1, '#ffffff')
}

// Flat on the ground, then up with a wobble
const venom: Way = {
  body(way, seat) {
    const melt = glide(during(way, 0, 0.24))
    const up = during(way, 0.62, 1)
    const wobble = sin(up * PI * 3) * (1 - up) * 0.24
    const tall = up > 0 ? 0.12 + glide(min(1, up * 1.5)) * 0.88 + wobble : SMALL - melt * 0.82
    return { ...between(HOLLOW, seat, glide(during(way, 0.2, 0.62))), lift: 0, tall, wide: up > 0 ? 1 + (1 - glide(min(1, up * 1.5))) * 0.6 - wobble : SMALL + melt * 0.6, dark: up > 0 ? 0 : 1 - melt, lit: { ink: '#7ccc4c', share: way < 0.62 ? melt : 1 - during(way, 0.72, 0.98) } }
  },
  behind: ({ ctx, x, y, half, way, time, seat }) => {
    const { x: px, y: py } = between(HOLLOW, seat, glide(during(way, 0.2, 0.62)))
    puddle(ctx, [x + px, y + py + 1], (half + 10) * during(way, 0.08, 0.3), SLIME, time)
  },
  before({ ctx, x, y, half, way, time, seat }) {
    if (way > 0.3) for (let i = 0; i < 9; i++) {
      const age = (time * 0.9 + chance(i, 2)) % 1
      const [px, py] = [x + seat[0] + (chance(i, 3) - 0.5) * half * 2.4, y + seat[1] - age * 50]
      hoop({ ctx }, px, py, 2 + (i % 3), '#d8ff9a', { flat: 1, alpha: 1 - age })
    }
  },
}

// A shadow without a body, until it stands up
const gloom: Way = {
  body(way, seat) {
    const fall = glide(during(way, 0, 0.22))
    const up = glide(during(way, 0.54, 0.88))
    const spot = between(HOLLOW, [seat[0], seat[1] + 2 * (1 - up)], glide(during(way, 0.16, 0.56)))
    const flat = 0.09
    return { ...spot, lift: 0, dark: 1 - during(way, 0.86, 1), tall: up > 0 ? flat + up * (1 - flat) : SMALL - fall * (SMALL - flat), wide: up > 0 ? 1.18 - up * 0.18 : SMALL + fall * 0.24, frame: up > 0 && up < 1 ? 7 : 0 }
  },
  before({ ctx, x, y, half, way, seat, time }) {
    const up = during(way, 0.5, 1)
    if (up > 0) for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * PI * 2 + time * 0.9
      const reach = (half + 34) * (1 - up * 0.55)
      dot(ctx, x + seat[0] + Math.cos(angle) * reach, y + seat[1] - up * 30 * chance(i, 3) + sin(angle) * reach * 0.27, 1 + (i % 2), i % 3 ? '#8c90e4' : '#ffffff')
    }
  },
}

const lumen: Way = {
  body(way, seat) {
    if (way < 0.22) return inside({ lit: { ink: '#fff6cc', share: way / 0.22 }, show: way < 0.2 })
    const down = glide(during(way, 0.26, 0.98))
    return at(seat, { lift: (1 - down) * 116, show: way > 0.26, lit: { ink: '#fffbe6', share: 1 - during(way, 0.58, 0.96) }, frame: 10 })
  },
  behind({ ctx, x, y, half, way, seat, time }) {
    const open = during(way, 0.12, 0.34)
    if (open <= 0) return
    const wide = round((half + 9) * glide(open))
    ctx.globalCompositeOperation = 'lighter'
    for (const [share, ink] of [[1, 'rgb(58 46 20)'], [0.72, 'rgb(64 52 26)'], [0.38, 'rgb(74 62 34)']] as const) {
      ctx.fillStyle = ink
      const part = round(wide * share)
      ctx.fillRect(x + seat[0] - part, 0, part * 2, y + seat[1] + 2)
    }
    ctx.globalCompositeOperation = 'source-over'
    drawGlow(ctx, x + seat[0], y + seat[1], 48, [120, 96, 44], open * (0.8 + sin(time * 5) * 0.1))
    for (let i = 0; i < 16; i++) {
      const age = (time * 0.45 + chance(i, 5)) % 1
      dot(ctx, x + seat[0] + (chance(i, 6) - 0.5) * wide * 1.9, (y + seat[1]) * age, i % 4 ? 1 : 2, '#fff2b8')
    }
  },
}

export const WAYS: Record<Element, Way> = { tide, ember, bloom, gale, stone, spark, frost, venom, gloom, lumen }
