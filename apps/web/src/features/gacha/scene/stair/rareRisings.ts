import { clamp, during, glide } from '../../../../stage/canvas'
import { chance, dot } from '../../../../stage/strokes'
import type { Cue } from '../../show/cues'
import type { Trace } from '../ways'
import { UNDER } from './door'
import { drawOval, drawPool, FLAT } from './ripples'
import { crown, heard, INKS, runs, standsAt, upTo, type Rising } from './spray'

const { sin, cos, PI, round, floor, abs, max, min } = Math

// A pillar of lit water, up to the vault
export const column: Rising = {
  alone: true, stone: [0.6, 0.86],
  body(way, seat, _, tall, room) {
    const up = glide(during(way, 0.2, 0.56))
    const down = glide(during(way, 0.7, 1))
    return standsAt(seat, { sink: (1 - up) * UNDER, lift: up * upTo(46, tall, room) * (1 - down), lit: { ink: '#e6fffb', share: 1 - during(way, 0.6, 0.94) }, frame: way < 0.94 ? 10 : 0 })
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
const HELIX = { steps: 12, turns: 1.55, high: 88, low: 8, wide: 104, narrow: 58 }
// How much smaller somebody looks on the furthest step
const FAR_SIZE = 0.86
const treadAt = (step: number, narrow: boolean, tall: number, room = Infinity) => {
  const share = step / HELIX.steps
  const angle = PI * 0.5 + (1 - share) * HELIX.turns * PI * 2
  const reach = (narrow ? HELIX.narrow : HELIX.wide) * (1 - share ** 3)
  const behind = (narrow ? HELIX.narrow : HELIX.wide) * FLAT
  return { x: cos(angle) * reach, y: sin(angle) * reach * FLAT, lift: max(HELIX.low, upTo(HELIX.high, tall * FAR_SIZE, room - behind)) * (1 - share) ** 1.1, front: sin(angle) }
}
const WALKS = [0.2, 0.98] as const
export const helix: Rising = {
  alone: true, stone: [0.66, 0.84],
  body(way, seat, narrow, tall, room) {
    const walked = during(way, ...WALKS) * HELIX.steps
    const step = min(HELIX.steps - 1, floor(walked))
    const move = glide(during(walked - step, 0.24, 1))
    const [a, b] = [treadAt(step, narrow, tall, room), treadAt(step + 1, narrow, tall, room)]
    const mix = (from: number, to: number) => from + (to - from) * move
    const size = FAR_SIZE + (mix(a.front, b.front) + 1) * 0.07
    return {
      x: seat[0] + mix(a.x, b.x), y: seat[1] + mix(a.y, b.y), lift: mix(a.lift, b.lift) + sin(move * PI) * 5, flip: b.x > a.x, wide: size, tall: size,
      show: way > 0.08, lit: { ink: '#e6fffb', share: 1 - during(way, 0.08, 0.34) }, lean: (b.x > a.x ? -1 : 1) * sin(move * PI) * 0.05,
    }
  },
  behind: (trace) => treads(trace, false),
  before(trace) {
    treads(trace, true)
    const { ctx, x, y, way, seat, narrow, tall, room } = trace
    const walked = during(way, ...WALKS) * HELIX.steps
    for (let i = 0; i <= HELIX.steps; i++) {
      const since = walked - i
      if (since < 0 || since > 1.6) continue
      const { x: tx, y: ty, lift } = treadAt(i, narrow, tall, room)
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
function treads({ ctx, x, y, way, seat, narrow, tall, room, time }: Trace, front: boolean) {
  const built = during(way, 0, 0.2) * HELIX.steps
  const walked = during(way, ...WALKS) * HELIX.steps
  // The last step is the stone itself
  for (let i = 0; i < HELIX.steps; i++) {
    const { x: tx, y: ty, lift, front: near } = treadAt(i, narrow, tall, room)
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
export const unfold: Rising = {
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
