import { clamp, during, glide, type Ctx, type Spot } from '../../../../stage/canvas'
import { iceBlock } from '../../../../stage/looks/frost'
import { chance, dot } from '../../../../stage/strokes'
import type { SoundName } from '../../../../audio/AudioManager'
import type { Cue } from '../../show/cues'
import { gradeOf } from '../../show/script'
import type { Arrival, Comer } from '../arrivals'
import type { Body, Trace } from '../ways'
import { UNDER } from './door'
import { drawOval, drawPool, FLAT } from './ripples'

// Out of the water in a way of its own. The stone comes up below it
export interface Rising extends Arrival {
  alone: true
  // Shares of the way in which the stone rises
  stone: readonly [number, number]
  cues: (length: number) => Cue[]
}

const { sin, cos, PI, round, floor, abs, max, min } = Math
const INKS = ['#ffffff', '#bff0f2', '#6fc0cc', '#2f7f98'] as const
// Above the water, until the stone is there
const standsAt = ([x, y]: Spot, more: Partial<Body> = {}): Partial<Body> => ({ x, y, afloat: true, ...more })
const hidden: Partial<Body> = { show: false }
const heard = (length: number, cues: readonly [share: number, sound: SoundName, pitch?: number, level?: number][]): Cue[] => cues.map(([share, sound, pitch, level]) => ({ at: share * length, sound, pitch, level }))

// Water thrown up in a ring, share runs from the blow to the last drop
function crown(ctx: Ctx, x: number, y: number, reach: number, high: number, share: number, salt = 0) {
  if (share <= 0 || share >= 1) return
  const count = round(reach * 0.9)
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * PI * 2
    const own = 0.6 + chance(i, salt) * 0.6
    const far = reach * (0.35 + share * 0.65) * own
    const up = sin(min(1, share * 1.15) * PI) * high * own
    dot(ctx, x + cos(angle) * far, y + sin(angle) * far * FLAT - up, share < 0.6 && i % 3 === 0 ? 2 : 1, INKS[i % 3]!)
  }
}
// Water that runs off whoever has just come out of it
function runs(ctx: Ctx, x: number, y: number, half: number, tall: number, share: number, time: number) {
  if (share <= 0 || share >= 1) return
  for (let i = 0; i < 26; i++) {
    const fall = (time * 1.9 + chance(i, 7)) % 1
    const px = x + (chance(i, 8) - 0.5) * half * 2
    ctx.globalAlpha = 1 - share
    ctx.fillStyle = INKS[i % 3]!
    ctx.fillRect(round(px), round(y - tall * (1 - fall) * (0.4 + chance(i, 9) * 0.6)), 1, 2 + (i % 3))
  }
  ctx.globalAlpha = 1
}
// The surface bulges, lit from inside
function bulge(ctx: Ctx, x: number, y: number, wide: number, high: number) {
  if (high < 1) return
  for (let row = 0; row <= high; row++) {
    const half = round(wide * Math.sqrt(1 - (row / (high + 0.5)) ** 2))
    ctx.fillStyle = row > high - 2 ? '#d8f8f4' : row > high * 0.66 ? '#4d9fb0' : row > high * 0.3 ? '#236a86' : '#164a68'
    ctx.fillRect(round(x) - half, round(y) - row, half * 2, 1)
    ctx.fillStyle = '#86c4bd'
    ctx.fillRect(round(x) - half, round(y) - row, 2, 1)
  }
}

// ---- The small ones ----

const plop: Rising = {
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
const jumpAt = (way: number, seat: Spot, narrow: boolean) => {
  const fly = during(way, 0.2, 0.92)
  const from = narrow ? FROM.narrow : FROM.wide
  return { fly, x: seat[0] + from * (1 - fly), y: seat[1] + 10 * (1 - fly), lift: sin(fly * PI) * (narrow ? 62 : 74) }
}
const leap: Rising = {
  alone: true, stone: [0.3, 0.7],
  body(way, seat, narrow) {
    if (way < 0.2) return hidden
    const { fly, x, y, lift } = jumpAt(way, seat, narrow)
    return { x, y, lift, afloat: fly < 0.6, sink: (1 - during(way, 0.2, 0.36)) * UNDER, lean: cos(fly * PI) * 0.34, frame: fly < 0.9 ? 9 : 0, flip: true }
  },
  behind({ ctx, x, y, way, seat, narrow }) {
    const from = narrow ? FROM.narrow : FROM.wide
    // Rings run ahead of it
    for (let i = 0; i < 3; i++) {
      const share = during(way, i * 0.05, 0.3 + i * 0.05)
      if (share > 0 && share < 1) drawOval(ctx, x + seat[0] + from, y + seat[1] + 10, share * 40, share * 40 * FLAT, INKS[1], 1 - share)
    }
  },
  before({ ctx, x, y, way, seat, half, tall, narrow }) {
    const from = narrow ? FROM.narrow : FROM.wide
    crown(ctx, x + seat[0] + from, y + seat[1] + 10, 36, 38, during(way, 0.18, 0.66), 3)
    // A ribbon of water hangs in the air behind it
    if (way > 0.24) for (let i = 0; i < 46; i++) {
      const then = way - (i / 46) * 0.26
      if (then < 0.22) break
      const { x: px, y: py, lift } = jumpAt(then, seat, narrow)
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
const peek: Rising = {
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
const bubble: Rising = {
  alone: true, stone: [0.56, 0.84],
  body(way, seat) {
    const up = glide(during(way, 0.06, 0.5))
    const down = glide(during(way, 0.66, 1))
    return standsAt(seat, { sink: (1 - up) * UNDER, lift: up * 34 * (1 - down) + (way < 0.66 ? sin(way * 19) * 2 : 0), lean: sin(way * 11) * 0.05 * (1 - down), lit: { ink: '#8fe0e8', share: 0.42 * (1 - during(way, 0.62, 0.76)) } })
  },
  before({ ctx, x, y, way, half, tall, seat, time }) {
    const up = glide(during(way, 0.06, 0.5))
    const reach = round(max(half, tall / 2) + 13)
    const [cx, cy] = [round(x + seat[0]), round(y + seat[1] - tall / 2 - up * 34 + (1 - up) * reach * 2.1)]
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
const heave: Rising = {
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
const floe: Rising = {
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

// ---- The rare ----

// A pillar of lit water, up to the vault
const column: Rising = {
  alone: true, stone: [0.6, 0.86],
  body(way, seat) {
    const up = glide(during(way, 0.2, 0.56))
    const down = glide(during(way, 0.7, 1))
    return standsAt(seat, { sink: (1 - up) * UNDER, lift: up * 46 * (1 - down), lit: { ink: '#e6fffb', share: 1 - during(way, 0.6, 0.94) }, frame: way < 0.94 ? 10 : 0 })
  },
  behind({ ctx, x, y, way, half, seat, time }) {
    const open = glide(during(way, 0, 0.22)) * (1 - glide(during(way, 0.72, 0.98)))
    if (open <= 0) return
    const wide = round((half + 20) * open)
    const [cx, base] = [round(x + seat[0]), round(y + seat[1] + 6)]
    drawPool(ctx, cx, base, wide * 2.4, wide * 0.8, [30, 74, 80], open)
    ctx.globalCompositeOperation = 'lighter'
    for (const [share, ink] of [[1, 'rgb(6 22 32)'], [0.8, 'rgb(8 26 36)'], [0.56, 'rgb(12 34 42)'], [0.26, 'rgb(22 46 50)']] as const) {
      ctx.fillStyle = ink
      const part = round(wide * share)
      ctx.fillRect(cx - part, 0, part * 2, base)
    }
    ctx.globalCompositeOperation = 'source-over'
    // Its walls run upwards
    for (let i = 0; i < 64; i++) {
      // Closer together towards the sides, as around a glass
      const side = sin((chance(i, 1) - 0.5) * PI)
      const rise = (time * (0.7 + chance(i, 2)) + chance(i, 3)) % 1
      ctx.globalAlpha = open * (0.16 + abs(side) ** 3 * 0.7)
      ctx.fillStyle = INKS[floor(chance(i, 4) * 3)]!
      ctx.fillRect(round(cx + side * wide), round(base * (1 - rise)), 1, 7 + (i % 4) * 6)
    }
    for (const side of [-1, 1]) {
      ctx.globalAlpha = open * 0.85
      ctx.fillStyle = '#d8f8f4'
      ctx.fillRect(cx + side * wide, 0, 1, base)
    }
    ctx.globalAlpha = 1
  },
  before({ ctx, x, y, way, half, seat, tall, time }) {
    for (let i = 0; i < 3; i++) {
      const share = during(way, 0.02 + i * 0.12, 0.5 + i * 0.12)
      if (share > 0 && share < 1) drawOval(ctx, x + seat[0], y + seat[1] + 6, 30 + share * 170, (30 + share * 170) * FLAT, i ? INKS[1] : INKS[0], (1 - share) * 1.5)
    }
    // The pillar falls around it as a curtain
    crown(ctx, x + seat[0], y + seat[1] + 4, half + 62, 58, during(way, 0.74, 1), 8)
    runs(ctx, x + seat[0], y + seat[1], half, tall, during(way, 0.7, 1) || 1, time)
  },
  cues: (length) => heard(length, [[0, 'castTide', 0.7], [0.1, 'joinRise', 0.8, 0.8], [0.5, 'airStep', 1.4], [0.72, 'wave', 0.75], [1, 'quake', 1, 0.6], [1, 'splash', 0.7]]),
}

// The stair goes on above the water, made of light, and it walks down
const HELIX = { steps: 12, turns: 1.55, high: 88, wide: 104, narrow: 58 }
const treadAt = (step: number, narrow: boolean) => {
  const share = step / HELIX.steps
  const angle = PI * 0.5 + (1 - share) * HELIX.turns * PI * 2
  const reach = (narrow ? HELIX.narrow : HELIX.wide) * (1 - share ** 3)
  return { x: cos(angle) * reach, y: sin(angle) * reach * FLAT, lift: HELIX.high * (1 - share) ** 1.1, front: sin(angle) }
}
const WALKS = [0.2, 0.98] as const
const helix: Rising = {
  alone: true, stone: [0.66, 0.84],
  body(way, seat, narrow) {
    const walked = during(way, ...WALKS) * HELIX.steps
    const step = min(HELIX.steps - 1, floor(walked))
    const move = glide(during(walked - step, 0.24, 1))
    const [a, b] = [treadAt(step, narrow), treadAt(step + 1, narrow)]
    const mix = (from: number, to: number) => from + (to - from) * move
    const size = 0.86 + (mix(a.front, b.front) + 1) * 0.07
    return {
      x: seat[0] + mix(a.x, b.x), y: seat[1] + mix(a.y, b.y), lift: mix(a.lift, b.lift) + sin(move * PI) * 5, flip: b.x > a.x, wide: size, tall: size,
      show: way > 0.08, lit: { ink: '#e6fffb', share: 1 - during(way, 0.08, 0.34) }, lean: (b.x > a.x ? -1 : 1) * sin(move * PI) * 0.05,
    }
  },
  behind: (trace) => treads(trace, false),
  before(trace) {
    treads(trace, true)
    const { ctx, x, y, way, seat, narrow } = trace
    const walked = during(way, ...WALKS) * HELIX.steps
    for (let i = 0; i <= HELIX.steps; i++) {
      const since = walked - i
      if (since < 0 || since > 1.6) continue
      const { x: tx, y: ty, lift } = treadAt(i, narrow)
      drawOval(ctx, x + seat[0] + tx, y + seat[1] + ty - lift, 10 + since * 16, 3 + since * 5, INKS[0], 1 - since / 1.6)
    }
  },
  cues: (length) => [
    { at: 0, sound: 'castTide', pitch: 0.6 }, { at: 0.04 * length, sound: 'tideReturn', level: 0.6, long: true },
    ...Array.from({ length: HELIX.steps }, (_, i): Cue => ({ at: (WALKS[0] + ((WALKS[1] - WALKS[0]) * i) / HELIX.steps) * length, sound: 'airStep', pitch: 1.6 - i * 0.055 })),
    { at: length, sound: 'quake', level: 0.6 }, { at: length, sound: 'splash', pitch: 0.7, level: 0.6 },
  ],
}
// Rows of one step, from its lit top to its dark foot
const SLAB = [[-2, 4, '#d8fff8'], [-1, 1, '#ffffff'], [0, 0, '#c8fff6'], [1, 0, '#a8f0e8'], [2, 0, '#5fc0c8'], [3, 1, '#2f7f98'], [4, 2, '#205d7b'], [5, 5, '#164565']] as const
// Slabs of still water. Those that were walked on fall down as rain
function treads({ ctx, x, y, way, seat, narrow, time }: Trace, front: boolean) {
  const built = during(way, 0, 0.2) * HELIX.steps
  const walked = during(way, ...WALKS) * HELIX.steps
  // The last step is the stone itself
  for (let i = 0; i < HELIX.steps; i++) {
    const { x: tx, y: ty, lift, front: near } = treadAt(i, narrow)
    if (near > 0 !== front || HELIX.steps - i > built) continue
    const gone = clamp((walked - i - 1.4) / 2.2)
    const wide = round((10 + (near + 1) * 4) * (1 - gone * 0.4))
    const [px, py] = [round(x + seat[0] + tx), round(y + seat[1] + ty - lift + gone * gone * 70)]
    ctx.globalAlpha = (1 - gone) * (0.8 + sin(time * 5 + i) * 0.14)
    drawPool(ctx, px, py + 1, wide * 1.9, 9, [36, 92, 96], (1 - gone) * 0.8)
    ctx.globalAlpha = 1 - gone
    for (const [down, inset, ink] of SLAB) {
      ctx.fillStyle = ink
      ctx.fillRect(px - wide + inset, py + down, wide * 2 - inset * 2, 1)
    }
    if (gone > 0) for (let k = 0; k < 5; k++) dot(ctx, px + (chance(k, i) - 0.5) * wide * 2, py + chance(k, i + 9) * 22 * gone, 1, INKS[k % 3]!)
  }
  ctx.globalAlpha = 1
}

// Pulled up out of its own reflection
const unfold: Rising = {
  alone: true, stone: [0.7, 0.92],
  body(way, seat) {
    const up = glide(during(way, 0.02, 0.7))
    const settle = sin(during(way, 0.7, 1) * PI * 2) * (1 - during(way, 0.7, 1)) * 0.06
    return standsAt(seat, { tall: 0.04 + up * 0.96 + settle, wide: 1.6 - up * 0.6 - settle, show: way > 0.02, frame: 0, lit: { ink: '#d8fff8', share: 1 - during(way, 0.42, 0.86) } })
  },
  before({ ctx, x, y, way, half, tall, seat, time }) {
    const open = during(way, 0, 0.16) * (1 - during(way, 0.76, 1))
    drawPool(ctx, x + seat[0], y + seat[1], (half + 34) * open, 14, [70, 140, 140], open)
    drawOval(ctx, x + seat[0], y + seat[1], (half + 14) * open, (half + 14) * open * FLAT, INKS[0], open)
    for (let i = 0; i < 3; i++) {
      const share = during(way, i * 0.16, 0.5 + i * 0.16)
      if (share > 0 && share < 1) drawOval(ctx, x + seat[0], y + seat[1], half + share * 130, (half + share * 130) * FLAT, INKS[1], 1 - share)
    }
    // Light falls off it upwards, into the vault
    for (let i = 0; i < 28; i++) {
      const age = (time * 0.7 + chance(i, 2)) % 1
      if (way > 0.1) dot(ctx, x + seat[0] + (chance(i, 3) - 0.5) * half * 2.4, y + seat[1] - age * (tall + 46), i % 4 ? 1 : 2, INKS[i % 3]!)
    }
  },
  cues: (length) => heard(length, [[0, 'castLumen', 0.8, 0.8], [0.04, 'splash', 0.6, 0.6], [0.7, 'joinBurst', 0.9, 0.7], [1, 'quake', 1.1, 0.5]]),
}

const RISINGS = { plop, leap, peek, bubble, heave, floe, column, helix, unfold }
export type RisingName = keyof typeof RISINGS

const SHY: readonly Comer['nature'][] = ['shy', 'curious', 'mischievous']
// Who comes how: the great first, then what somebody is made of, then who somebody is
export function risingNameOf({ tier, elements, role, nature, grown }: Comer): RisingName {
  const grade = gradeOf(tier)
  if (grown) return 'unfold'
  if (grade >= 5) return grade === 6 ? 'helix' : 'column'
  if (grade === 1) return nature === 'playful' || role === 'Combat' ? 'leap' : 'plop'
  if (role === 'Tanker') return 'heave'
  if (elements[0] === 'frost') return 'floe'
  if (SHY.includes(nature)) return 'peek'
  return role === 'Combat' || nature === 'playful' ? 'leap' : 'bubble'
}
export const risingOf = (guest: Comer): Rising => RISINGS[risingNameOf(guest)]
export const RISING_NAMES = Object.keys(RISINGS) as RisingName[]
export const risingNamed = (name: RisingName): Rising => RISINGS[name]
