import { during, glide, type Spot } from '../../../../stage/canvas'
import { iceBlock } from '../../../../stage/looks/frost'
import { chance, dot } from '../../../../stage/strokes'
import type { Body } from '../ways'
import { UNDER } from './door'
import { drawOval, drawPool, FLAT } from './ripples'
import { bulge, crown, heard, INKS, standsAt, upTo, type Rising } from './spray'

const { sin, cos, PI, round, max, min } = Math
const hidden: Partial<Body> = { show: false }

export const plop: Rising = {
  alone: true, stone: [0.2, 0.62],
  body(way, seat) {
    if (way < 0.16) return hidden
    const hop = during(way, 0.16, 1)
    return standsAt(seat, { x: seat[0] + (1 - glide(hop)) * 10, sink: (1 - during(way, 0.16, 0.42)) * UNDER, lift: sin(hop * PI) * 22, lean: (1 - hop) * 0.1 })
  },
  before: ({ ctx, x, y, way, seat }) => crown(ctx, x + seat[0] + 6, y + seat[1], 26, 24, during(way, 0.1, 0.9)),
  cues: (length) => heard(length, [[0.1, 'splash', 1.35, 0.8], [1, 'stepHop', 1.1]]),
}

// A long jump out of the water beside the stone, with everything it drags along
const FROM = { wide: -112, narrow: -66 }
const jumpAt = (way: number, seat: Spot, narrow: boolean, tall: number, room?: number) => {
  const fly = during(way, 0.2, 0.92)
  const from = narrow ? FROM.narrow : FROM.wide
  return { fly, x: seat[0] + from * (1 - fly), y: seat[1] + 10 * (1 - fly), lift: sin(fly * PI) * upTo(narrow ? 62 : 74, tall, room) }
}
export const leap: Rising = {
  alone: true, stone: [0.3, 0.7],
  body(way, seat, narrow, tall, room) {
    if (way < 0.2) return hidden
    const { fly, x, y, lift } = jumpAt(way, seat, narrow, tall, room)
    return { x, y, lift, afloat: fly < 0.6, sink: (1 - during(way, 0.2, 0.36)) * UNDER, lean: cos(fly * PI) * 0.34 * (1 - during(way, 0.92, 1)), frame: fly < 0.9 ? 9 : 0, flip: true }
  },
  behind({ ctx, x, y, way, seat, narrow }) {
    const from = narrow ? FROM.narrow : FROM.wide
    // Rings run ahead of it
    for (let i = 0; i < 3; i++) {
      const share = during(way, i * 0.05, 0.3 + i * 0.05)
      if (share > 0 && share < 1) drawOval(ctx, x + seat[0] + from, y + seat[1] + 10, share * 40, share * 40 * FLAT, INKS[1], 1 - share)
    }
  },
  before({ ctx, x, y, way, seat, half, tall, narrow, room }) {
    const from = narrow ? FROM.narrow : FROM.wide
    crown(ctx, x + seat[0] + from, y + seat[1] + 10, 36, 38, during(way, 0.18, 0.66), 3)
    // A ribbon of water hangs in the air behind it
    if (way > 0.24) for (let i = 0; i < 46; i++) {
      const then = way - (i / 46) * 0.26
      if (then < 0.22) break
      const { x: px, y: py, lift } = jumpAt(then, seat, narrow, tall, room)
      const fall = ((way - then) * 7) ** 2 * 4
      for (const side of [0, 1]) dot(ctx, x + px + (chance(i, 4 + side) - 0.5) * half * 1.3, y + py - lift - tall * (0.15 + chance(i, 6 + side) * 0.5) + fall, i < 12 ? 2 : 1, INKS[(i + side) % 4]!)
    }
  },
  cues: (length) => heard(length, [[0, 'drop', 1.3], [0.18, 'splash', 0.9], [0.3, 'castTide', 1.2, 0.5], [1, 'stepTrot', 0.9]]),
}

// Two eyes over the water, gone again, and each time a little closer
const PEEKS: readonly { from: number; to: number; at: Spot; near: Spot }[] = [{ from: 0, to: 0.27, at: [-98, -16], near: [-58, -20] }, { from: 0.3, to: 0.56, at: [84, 18], near: [54, 26] }]
// Share of a body that stays under while it looks
const HIDES = 0.46
export const peek: Rising = {
  alone: true, stone: [0.62, 0.86],
  body(way, seat, narrow, tall) {
    const now = PEEKS.find(({ from, to }) => way >= from && way < to)
    if (now) {
      const [px, py] = narrow ? now.near : now.at
      const up = during(way, now.from, now.from + 0.08) * (1 - during(way, now.to - 0.07, now.to))
      return { x: seat[0] + px, y: seat[1] + py, sink: UNDER - glide(up) * (UNDER - tall * HIDES), flip: px < 0 }
    }
    if (way < 0.62) return hidden
    const hop = during(way, 0.62, 1)
    return standsAt(seat, { sink: (1 - during(way, 0.62, 0.76)) * UNDER, lift: sin(hop * PI) * 26 })
  },
  before({ ctx, x, y, way, seat, narrow }) {
    for (const { from, to, at, near } of PEEKS) for (const moment of [from, to - 0.05]) {
      const share = during(way, moment, moment + 0.16)
      const [px, py] = narrow ? near : at
      if (share > 0 && share < 1) for (const lag of [0, 0.3]) drawOval(ctx, x + seat[0] + px, y + seat[1] + py, max(0, share - lag) * 44, max(0, share - lag) * 44 * FLAT, INKS[1], (1 - share) * 1.2)
    }
    crown(ctx, x + seat[0], y + seat[1], 34, 32, during(way, 0.6, 0.94), 5)
  },
  cues: (length) => heard(length, [[0.02, 'drop', 1.6], [0.21, 'splash', 1.5, 0.4], [0.31, 'drop', 1.45], [0.5, 'splash', 1.4, 0.45], [0.62, 'splash', 1.1], [1, 'stepHop']]),
}

// Up as if somebody had woken it, inside a drop as large as itself
const FLOATS = 34
export const bubble: Rising = {
  alone: true, stone: [0.56, 0.84],
  body(way, seat, _, tall, room) {
    const up = glide(during(way, 0.06, 0.5))
    const down = glide(during(way, 0.66, 1))
    return standsAt(seat, { sink: (1 - up) * UNDER, lift: up * upTo(FLOATS, tall, room) * (1 - down) + (way < 0.66 ? sin(way * 19) * 2 : 0), lean: sin(way * 11) * 0.05 * (1 - down), lit: { ink: '#8fe0e8', share: 0.42 * (1 - during(way, 0.62, 0.76)) } })
  },
  before({ ctx, x, y, way, half, tall, seat, time, room }) {
    const up = glide(during(way, 0.06, 0.5))
    const reach = round(max(half, tall / 2) + 13)
    const [cx, cy] = [round(x + seat[0]), round(y + seat[1] - tall / 2 - up * upTo(FLOATS, tall, room) + (1 - up) * reach * 2.1)]
    const line = y + seat[1]
    if (way < 0.66) {
      const sway = 1 + sin(time * 7) * 0.03
      for (let i = 0; i < 150; i++) {
        const angle = (i / 150) * PI * 2
        const py = cy + sin(angle) * reach * (2 - sway)
        if (py > line) continue
        const shine = angle > 3.5 && angle < 4.5
        dot(ctx, cx + cos(angle) * reach * sway, py, shine ? 3 : 1, shine ? '#ffffff' : i % 5 ? '#a8e4e4' : '#4d9fb0')
      }
      ctx.globalAlpha = 0.13
      ctx.fillStyle = '#8fe0e8'
      for (let row = -reach; row <= reach; row++) if (cy + row < line) {
        const wide = round(Math.sqrt(reach * reach - row * row))
        ctx.fillRect(cx - wide, cy + row, wide * 2, 1)
      }
      ctx.globalAlpha = 1
      for (let i = 0; i < 8; i++) if (up < 1) dot(ctx, cx + (chance(i, 2) - 0.5) * reach * 1.6, line + 3 - ((time * 1.2 + chance(i, 3)) % 1) * 12, 2, INKS[1])
      return
    }
    // It bursts, and rains
    const burst = during(way, 0.66, 1)
    for (let i = 0; i < 54; i++) {
      const angle = (i / 54) * PI * 2
      const far = reach * (1 + burst * (0.25 + chance(i, 5) * 0.5))
      const py = cy + sin(angle) * far + burst * burst * 90 * (0.5 + chance(i, 6))
      if (py < line + 6) dot(ctx, cx + cos(angle) * far, py, i % 3 ? 1 : 2, INKS[i % 4]!)
    }
  },
  cues: (length) => heard(length, [[0.04, 'joinRise', 1.5, 0.5], [0.12, 'splash', 0.8, 0.6], [0.66, 'joinSmall', 1.2, 0.6], [0.68, 'splash', 1.5, 0.5], [1, 'stepGlide']]),
}

// The water has to make room first
export const heave: Rising = {
  alone: true, stone: [0.3, 0.9],
  body(way, seat) {
    const up = glide(during(way, 0.28, 0.86))
    return standsAt(seat, { sink: (1 - up) * UNDER, x: seat[0] + (way > 0.28 && way < 0.86 ? (round(way * 46) % 2) * 2 - 1 : 0), tall: 1 - during(way, 0.9, 0.96) * 0.05 + during(way, 0.96, 1) * 0.05 })
  },
  behind({ ctx, x, y, way, half, seat }) {
    const swell = glide(during(way, 0, 0.3)) * (1 - during(way, 0.34, 0.6))
    drawPool(ctx, x + seat[0], y + seat[1], (half + 40) * during(way, 0, 0.2), 22, [30, 96, 116], 1 - during(way, 0.7, 1))
    bulge(ctx, x + seat[0], y + seat[1] + 4, half + 26, swell * 30)
  },
  before({ ctx, x, y, way, half, tall, seat, time }) {
    const swell = glide(during(way, 0.12, 0.34)) * (1 - during(way, 0.4, 0.7))
    bulge(ctx, x + seat[0], y + seat[1] + 9, half + 32, swell * 15)
    // Sheets of water pour from its shoulders
    const pour = during(way, 0.34, 1)
    if (pour > 0) for (let i = 0; i < 40; i++) {
      const side = i % 2 ? 1 : -1
      const fall = (time * 1.6 + chance(i, 3)) % 1
      const px = x + seat[0] + side * (half * (0.7 + chance(i, 4) * 0.5) + fall * 14)
      ctx.globalAlpha = 1 - pour * 0.7
      ctx.fillStyle = INKS[i % 4]!
      ctx.fillRect(round(px), round(y + seat[1] - tall * 0.7 * glide(during(way, 0.28, 0.86)) * (1 - fall * fall)), 2, 3 + (i % 4))
    }
    ctx.globalAlpha = 1
    for (let i = 0; i < 3; i++) {
      const share = during(way, 0.28 + i * 0.16, 0.68 + i * 0.16)
      if (share > 0 && share < 1) drawOval(ctx, x + seat[0], y + seat[1] + 6, 40 + share * 120, (40 + share * 120) * FLAT, INKS[1], (1 - share) * 1.4)
    }
  },
  cues: (length) => heard(length, [[0, 'riser', 1.3, 0.5], [0.24, 'wave', 0.8], [0.34, 'quake', 0.8, 0.5], [0.6, 'splash', 0.7, 0.7], [1, 'step', 0.55]]),
}

// Ice runs over the water in a spiral, and holds
const FLOE = { arms: 3, pieces: 15, reach: 88 }
export const floe: Rising = {
  alone: true, stone: [0.62, 0.88],
  body(way, seat) {
    const up = glide(during(way, 0.3, 0.66))
    return standsAt(seat, { sink: (1 - up) * UNDER, frame: 0, lit: { ink: '#8cc4ec', share: 0.66 * (1 - during(way, 0.82, 0.9)) } })
  },
  behind({ ctx, x, y, way, seat }) {
    const grown = during(way, 0, 0.42)
    const melts = during(way, 0.84, 1)
    for (let arm = 0; arm < FLOE.arms; arm++) for (let i = 0; i < FLOE.pieces; i++) {
      const own = i / FLOE.pieces
      if (own > grown) break
      const angle = (arm / FLOE.arms) * PI * 2 + own * 3.6
      const far = 12 + own * FLOE.reach + melts * 14 * chance(i, arm)
      const [px, py] = [x + seat[0] + cos(angle) * far, y + seat[1] + 2 + sin(angle) * far * FLAT]
      const wide = round((11 - own * 6 + chance(i, arm + 4) * 5) * (1 - melts) * min(1, (grown - own) * 9))
      if (wide < 1) continue
      ctx.fillStyle = '#3f7fae'
      ctx.fillRect(round(px) - wide, round(py) + 1, wide * 2, 2)
      ctx.fillStyle = i % 3 ? '#c4ecf8' : '#ffffff'
      ctx.fillRect(round(px) - wide, round(py) - 1, wide * 2, 2)
    }
  },
  before(trace) {
    const { ctx, way, seat, half, tall } = trace
    const up = glide(during(way, 0.3, 0.66))
    if (up > 0.94 && way < 0.86) iceBlock({ ...trace, x: trace.x + seat[0], y: trace.y + seat[1] }, during(way, 0.62, 0.74))
    // It breaks out of it
    const burst = during(way, 0.86, 1)
    if (burst > 0) for (let i = 0; i < 34; i++) {
      const angle = PI * (1 + (i + 0.5) / 34)
      const far = (half + 12) * (0.6 + burst * (0.5 + chance(i, 2)))
      dot(ctx, trace.x + seat[0] + cos(angle) * far, trace.y + seat[1] - tall * 0.3 + sin(angle) * far * 0.9 + burst * burst * 60, 2 + (i % 3), i % 2 ? '#dff6ff' : '#8cc4ec')
    }
  },
  cues: (length) => heard(length, [[0, 'castFrost', 1.15, 0.7], [0.3, 'splash', 0.9, 0.5], [0.86, 'shatter', 1.2]]),
}
