import type { Element } from '@hollowtide/contracts'
import type { SoundName } from '../../../../audio/AudioManager'
import { F } from '../../../../life/frames'
import { clamp, during, glide, type Ctx, type RGB, type Spot } from '../../../../stage/canvas'
import { drawGlow } from '../../../../stage/glow'
import { chance, dot, hoop, TURN } from '../../../../stage/strokes'
import type { Cue } from '../../show/cues'
import { gradeOf } from '../../show/script'
import type { Arrival, Comer } from '../arrivals'
import type { Body, Trace } from '../ways'
import { bolt } from './bolt'
import { LEANS, MIDDLE } from './space'

// Down the light of the lens, each in a way of its own
export interface Falling extends Arrival {
  alone: true
  cues: (length: number) => Cue[]
}

const { sin, cos, PI, round, floor, abs, max, min, hypot } = Math
const hidden: Partial<Body> = { show: false }
const heard = (length: number, cues: readonly [share: number, sound: SoundName, pitch?: number, level?: number][]): Cue[] => cues.map(([share, sound, pitch, level]) => ({ at: share * length, sound, pitch, level }))

// The lens hangs as high as the page allows
const RAIL = 176
const FEET = 8
const topOf = ({ y }: Pick<Trace, 'y'>) => min(y - FEET - 4, RAIL) - MIDDLE
// Out of sight on every page
const HIGH = 176

interface Hue { ink: string; pale: string; glow: RGB }
const HUES: Partial<Record<Element, Hue>> = {
  gale: { ink: '#7fe8c4', pale: '#effff6', glow: [40, 104, 84] }, spark: { ink: '#b9a2ff', pale: '#ffffff', glow: [74, 54, 140] }, lumen: { ink: '#ffd878', pale: '#fffbe6', glow: [124, 92, 36] },
}
const PLAIN: Hue = { ink: '#c4c0f0', pale: '#ffffff', glow: [70, 64, 120] }
const hueOf = (element: Element) => HUES[element] ?? PLAIN

// ---- What they share ----

const RAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
// A star with four rays, turning a little
export function drawStar(ctx: Ctx, x: number, y: number, size: number, { ink, pale, glow }: Hue, time: number) {
  if (size < 0.5) return
  drawGlow(ctx, x, y, round(10 + size * 5), glow, 0.9)
  const reach = round(size * (1.7 + sin(time * 9) * 0.3))
  for (const [dx, dy] of RAYS) for (let i = 0; i <= reach; i++) {
    ctx.fillStyle = i < reach * 0.5 ? pale : ink
    ctx.fillRect(round(x) + dx * i, round(y) + dy * i, 1, 1)
  }
  const core = max(1, round(size * 0.7))
  dot(ctx, x, y, core + 2, ink)
  dot(ctx, x, y, core, pale)
}
// Light it leaves behind, along the way it came
function trail(ctx: Ctx, at: (back: number) => Spot | null, count: number, { ink, pale }: Hue, wide = 3) {
  for (let i = 0; i < count; i++) {
    const spot = at(i / count)
    if (!spot) return
    const share = i / count
    ctx.globalAlpha = 1 - share
    dot(ctx, spot[0] + (chance(i, 3) - 0.5) * wide * 2 * share, spot[1] + (chance(i, 4) - 0.5) * wide * share, share < 0.2 ? 3 : share < 0.55 ? 2 : 1, i % 3 ? ink : pale)
  }
  ctx.globalAlpha = 1
}
function shed(ctx: Ctx, x: number, y: number, reach: number, share: number, { ink, pale }: Hue, salt = 0) {
  if (share <= 0 || share >= 1) return
  const count = round(reach * 0.7)
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TURN
    const far = reach * (1 - (1 - share) ** 2) * (0.6 + chance(i, salt) * 0.6)
    ctx.globalAlpha = 1 - share
    dot(ctx, x + cos(angle) * far, y + sin(angle) * far * LEANS - sin(share * PI) * 14 * chance(i, salt + 1), share < 0.4 && i % 3 === 0 ? 2 : 1, i % 2 ? ink : pale)
  }
  ctx.globalAlpha = 1
}
// The way of the element, for everybody who only falls
const lightOf = (ink: string, share: number) => ({ ink, share: clamp(share) })

// ---- The small ones ----

// A star that falls, bounces twice, and is somebody
const BOUNCES = [[0, 0.44, HIGH], [0.44, 0.74, 30], [0.74, 1, 13]] as const
function ballAt(way: number): Spot {
  const [from, to, high] = BOUNCES.find(([, until]) => way < until) ?? BOUNCES[2]
  const share = during(way, from, to)
  const lift = from ? 4 * high * share * (1 - share) : (1 - share * share) * high
  return [-34 * (1 - way) ** 1.3, lift]
}
const tumble = (element: Element): Falling => {
  const hue = hueOf(element)
  return {
    alone: true,
    body(way, seat) {
      if (way < 0.44) return hidden
      const [x, lift] = ballAt(way)
      const size = 0.34 + glide(during(way, 0.44, 0.86)) * 0.66
      return { x: seat[0] + x, y: seat[1], lift, tall: size, wide: size, lit: lightOf(hue.pale, 1 - during(way, 0.62, 0.95)), lean: sin(way * 16) * (1 - way) * 0.4 }
    },
    before({ ctx, x, y, way, seat, time }) {
      const at = (then: number): Spot => { const [px, lift] = ballAt(then); return [x + seat[0] + px, y + seat[1] - lift - 6] }
      if (way < 0.5) {
        trail(ctx, (back) => (way - back * 0.3 > 0 ? at(way - back * 0.3) : null), 26, hue)
        drawStar(ctx, ...at(way), 5, hue, time)
      }
      for (const [k, [, to]] of BOUNCES.slice(0, 2).entries()) {
        const [px] = ballAt(to)
        shed(ctx, x + seat[0] + px, y + seat[1], 26 - k * 8, during(way, to, to + 0.3), hue, k)
      }
    },
    cues: (length) => heard(length, [[0, 'starFall', 1.1], [0.44, 'stepHop', 1.4], [0.74, 'stepHop', 1.6, 0.7], [1, 'stepHop', 1.1]]),
  }
}

// ---- Gale ----

const WIND: Hue = hueOf('gale')
// Round and round, like a leaf that has found a tower
const whirlAt = (way: number) => {
  const p = glide(way)
  const angle = 2.2 + p * TURN * 2.1
  const reach = 52 * (1 - p) ** 0.8
  return { x: cos(angle) * reach, z: sin(angle) * reach * LEANS, lift: (1 - p) * HIGH * 0.92, turning: -sin(angle) }
}
const whirl: Falling = {
  alone: true,
  body(way, seat) {
    const { x, z, lift, turning } = whirlAt(way)
    return { x: seat[0] + x, y: seat[1] + z, lift, lean: turning * 0.22 * (1 - way), flip: turning > 0.1 && way < 0.86, afloat: way < 0.8 }
  },
  behind: (trace) => ribbons(trace, false),
  before: (trace) => ribbons(trace, true),
  cues: (length) => heard(length, [[0, 'castGale', 1.15, 0.8], [0.4, 'wind', 1.3, 0.5], [1, 'stepGlide']]),
}
function ribbons({ ctx, x, y, way, half, tall, seat }: Trace, front: boolean) {
  const { x: dx, lift } = whirlAt(way)
  for (let line = 0; line < 3; line++) for (let i = 0; i < 46; i++) {
    const angle = way * 17 - i * 0.07 + line * 2.1
    if (sin(angle) >= 0 !== front) continue
    const reach = half + 12 + i * 0.35
    ctx.globalAlpha = (1 - i / 46) * 0.9 * (1 - during(way, 0.88, 1))
    dot(ctx, x + seat[0] + dx + cos(angle) * reach, y + seat[1] - lift - tall * (0.1 + line * 0.34) - i * 0.5 + sin(angle) * reach * 0.24, i < 8 ? 2 : 1, i < 14 ? WIND.pale : WIND.ink)
  }
  ctx.globalAlpha = 1
}

// Once through the rings for the fun of it, then down
const swoopAt = (way: number, narrow: boolean) => {
  const wide = narrow ? 74 : 128
  if (way < 0.56) {
    const angle = -PI * 0.5 - during(way, 0, 0.56) * TURN * 0.94
    const enters = 1 - during(way, 0, 0.16)
    return { x: cos(angle) * wide * 0.66 + enters * wide * 1.4, lift: 84 - sin(angle) * 44 + enters * 34, lean: cos(angle) * 0.26, flip: sin(angle) < 0 }
  }
  const p = during(way, 0.56, 1)
  const angle = -PI * 0.5 - TURN * 0.94
  const [fx, fy] = [cos(angle) * wide * 0.66, 84 - sin(angle) * 44]
  return { x: fx * (1 - glide(p)), lift: fy * (1 - p * p) - sin(p * PI) * 10, lean: (1 - p) * 0.2, flip: false }
}
const swoop = (element: Element): Falling => {
  const hue = hueOf(element)
  return {
    alone: true, elsewhere: true,
    body(way, seat, narrow) {
      const { x, lift, lean, flip } = swoopAt(way, narrow)
      return { x: seat[0] + x, y: seat[1], lift, lean, flip, afloat: way < 0.8, frame: way < 0.9 ? F.moveHigh : 0 }
    },
    behind({ ctx, x, y, way, seat, tall, narrow }) {
      for (const side of [-0.2, 0.24]) trail(ctx, (back) => {
        const then = way - back * 0.34
        if (then <= 0) return null
        const { x: px, lift } = swoopAt(then, narrow)
        return [x + seat[0] + px, y + seat[1] - lift - tall * (0.45 + side)]
      }, 64, hue, 2)
    },
    cues: (length) => heard(length, [[0, 'castGale', 1.3, 0.8], [0.3, 'airStep', 1.3], [0.56, 'airStep', 1.1], [1, 'stepGlide', 0.9]]),
  }
}

// On a cloud of its own, in no hurry at all
const cradle: Falling = {
  alone: true,
  body(way, seat) {
    const down = glide(during(way, 0, 0.9))
    return { x: seat[0] + sin(way * 7) * 16 * (1 - way), y: seat[1], lift: (1 - down) * HIGH * 0.9 + (1 - during(way, 0.9, 1)) * 9, afloat: way < 0.7, lean: cos(way * 7) * 0.06 * (1 - way) }
  },
  before(trace) {
    const { way, seat, half } = trace
    const down = glide(during(way, 0, 0.9))
    const at: Spot = [seat[0] + sin(way * 7) * 16 * (1 - way), seat[1] - (1 - down) * HIGH * 0.9]
    puffs(trace, at, half + 8, during(way, 0.88, 1))
  },
  cues: (length) => heard(length, [[0, 'wind', 1.4, 0.5], [0.5, 'castGale', 1.5, 0.4], [1, 'stepGlide', 1.1]]),
}
const VAPOUR = ['#7263a8', '#9b8cc4', '#c6b9dc', '#f0e8f6'] as const
// A small cloud, that goes apart from 0 to 1
export function puffs({ ctx, x, y, time }: Pick<Trace, 'ctx' | 'x' | 'y' | 'time'>, [px, py]: Spot, reach: number, gone: number) {
  if (gone >= 1) return
  const count = 13
  ctx.globalAlpha = 1 - gone
  for (const [layer, ink] of VAPOUR.entries()) for (let i = 0; i < count; i++) {
    const share = (i + 0.5) / count * 2 - 1
    const r = (4 + chance(i, 2) * 5) * (1 - abs(share) * 0.5) - layer * 1.5
    if (r < 1) continue
    const cx = x + px + share * reach * (1 + gone * 0.9) + sin(time * 1.6 + i) - layer * 0.5
    const cy = y + py + (chance(i, 4) - 0.4) * 5 - layer * 1.1 - gone * 8 * chance(i, 5)
    ctx.fillStyle = ink
    for (let row = -floor(r); row <= r; row++) {
      const half = round(Math.sqrt(r * r - row * row))
      ctx.fillRect(round(cx) - half, round(cy) + row, half * 2 + 1, 1)
    }
  }
  ctx.globalAlpha = 1
}

// ---- Spark ----

const VOLT: Hue = hueOf('spark')
// The lightning stays, and somebody slides down it
const slide: Falling = {
  alone: true,
  body(way, seat) {
    if (way < 0.22) return hidden
    const down = during(way, 0.22, 0.9) ** 1.6
    return { x: seat[0] + sin(way * 34) * 3 * (1 - way), y: seat[1], lift: (1 - down) * HIGH * 0.86, afloat: way < 0.7, lit: lightOf('#ffffff', 1 - during(way, 0.5, 0.92)), frame: way < 0.86 ? F.cast : 0 }
  },
  behind(trace) {
    const { ctx, x, y, way, seat, time } = trace
    const from: Spot = [x + seat[0], y + seat[1] - topOf(trace) - FEET]
    const to: Spot = [x + seat[0], y + seat[1]]
    const goes = during(way, 0.86, 1)
    if (goes >= 1) return
    drawGlow(ctx, ...to, 40, VOLT.glow, 1 - goes)
    // Twelve times a second it finds another way
    ctx.globalAlpha = 1 - goes * 0.7
    bolt(ctx, from, to, floor(time * 12) * 3, 24 * (1 - goes * 0.5), way < 0.3 ? 4 : goes > 0 ? 1 : 2)
    ctx.globalAlpha = 1
  },
  before({ ctx, x, y, way, seat, time }) {
    for (let i = 0; i < 18; i++) {
      const age = (time * 2.4 + chance(i, 3)) % 1
      const angle = PI * (1 + chance(i, 4))
      const far = age * (24 + chance(i, 5) * 26)
      ctx.globalAlpha = (1 - age) * (1 - during(way, 0.9, 1))
      dot(ctx, x + seat[0] + cos(angle) * far, y + seat[1] + sin(angle) * far * 0.6 + age * age * 18, age < 0.4 ? 2 : 1, i % 3 ? VOLT.ink : '#ffe27a')
    }
    ctx.globalAlpha = 1
  },
  cues: (length) => heard(length, [[0, 'castSpark', 0.9], [0.24, 'castSpark', 1.4, 0.4], [1, 'crit', 1.1, 0.5], [1, 'stepTrot']]),
}

// From one ring to the next, gone in between
const STOPS: readonly Spot[] = [[-70, 104], [58, 78], [-44, 46], [34, 22], [0, 0]]
const NEARER = 0.72
const hopsAt = (way: number, narrow: boolean) => {
  const run = min(STOPS.length - 0.001, way * STOPS.length)
  const [px, lift] = STOPS[floor(run)]!
  return { index: floor(run), since: run - floor(run), x: px * (narrow ? NEARER : 1), lift }
}
const hops: Falling = {
  alone: true,
  body(way, seat, narrow) {
    const { index, since, x, lift } = hopsAt(way, narrow)
    const isLast = index === STOPS.length - 1
    return { x: seat[0] + x, y: seat[1], lift: lift + sin(since * PI) * 6, flip: x < 0, frame: isLast ? 0 : F.follow, afloat: !isLast, lit: lightOf('#ffffff', isLast ? 1 - since * 1.4 : 0.9 - since * 0.7), show: isLast || since < 0.86 }
  },
  before({ ctx, x, y, way, seat, tall, narrow }) {
    const { index, since } = hopsAt(way, narrow)
    const place = ([px, lift]: Spot): Spot => [x + seat[0] + px * (narrow ? NEARER : 1), y + seat[1] - lift - tall * 0.45]
    const from = index ? STOPS[index - 1]! : ([-20, HIGH] as const)
    if (since < 0.5) {
      ctx.globalAlpha = 1 - since * 1.4
      bolt(ctx, place(from), place(STOPS[index]!), index * 5 + 2, 20, since < 0.2 ? 2 : 1)
      ctx.globalAlpha = 1
    }
    const [px, py] = place(STOPS[index]!)
    if (since < 0.6) hoop({ ctx }, px, py + tall * 0.45, 10 + since * 34, VOLT.ink, { flat: LEANS, alpha: 1 - since * 1.6 })
  },
  cues: (length) => [...STOPS.map((_, i): Cue => ({ at: (i / STOPS.length) * length, sound: i % 2 ? 'airStep' : 'castSpark', pitch: 1.5 - i * 0.12, level: 0.6 })), { at: length, sound: 'stepHop', pitch: 1.1 }],
}

// ---- Lumen ----

const SUN: Hue = hueOf('lumen')
const PETALS = 8
// A star comes down slowly, and opens
const unfurl: Falling = {
  alone: true,
  body(way, seat) {
    const open = during(way, 0.42, 0.9)
    if (open <= 0) return hidden
    const size = 0.16 + glide(open) * 0.84 + sin(open * PI) * 0.08
    return { x: seat[0], y: seat[1], lift: (1 - glide(during(way, 0.5, 1))) * 26, tall: size, wide: size, afloat: way < 0.8, lit: lightOf(SUN.pale, 1 - during(way, 0.6, 0.96)), frame: way < 0.94 ? F.cast : 0 }
  },
  behind: (trace) => petals(trace, false),
  before(trace) {
    const { ctx, x, y, way, seat, time } = trace
    const lift = (1 - glide(during(way, 0, 0.46))) * HIGH * 0.8 + 46
    if (way < 0.5) {
      trail(ctx, (back) => [x + seat[0] + sin(back * 9 + time * 2) * 5 * back, y + seat[1] - lift - back * 54], 30, SUN)
      drawStar(ctx, x + seat[0], y + seat[1] - lift, 6 + during(way, 0.3, 0.46) * 6, SUN, time)
    }
    petals(trace, true)
  },
  cues: (length) => heard(length, [[0, 'castLumen', 1.2, 0.8], [0.42, 'ringWhole', 1.2, 0.6], [1, 'stepGlide', 1.2]]),
}
function petals({ ctx, x, y, way, seat, tall, time }: Trace, front: boolean) {
  const open = glide(during(way, 0.38, 0.74))
  const goes = during(way, 0.76, 1)
  if (open <= 0 || goes >= 1) return
  const [cx, cy] = [x + seat[0], y + seat[1] - 46 + goes * 20]
  if (!front) drawGlow(ctx, cx, cy, round(tall * 0.8), SUN.glow, open * (1 - goes))
  for (let i = 0; i < PETALS; i++) {
    const angle = (i / PETALS) * TURN + time * 0.4
    if (sin(angle) >= 0 !== front) continue
    const long = (tall * 0.66 + goes * 40) * open
    for (let k = 0; k < long; k += 1) {
      const share = k / long
      const wide = round(sin(share * PI) * 6 * open * (1 - goes))
      ctx.globalAlpha = (1 - goes) * (0.85 - share * 0.35)
      ctx.fillStyle = share < 0.4 ? SUN.pale : share < 0.75 ? '#ffe9a8' : SUN.ink
      ctx.fillRect(round(cx + cos(angle) * (k + goes * 26)) - (wide >> 1), round(cy + sin(angle) * (k + goes * 26) * 0.62 - share * share * 12 * (1 - open)), max(1, wide), 1)
    }
  }
  ctx.globalAlpha = 1
}

// Somebody wants to know first who is down there, and forgets that a lens works both ways
const LOOKS: readonly (readonly [from: number, x: number, y: number])[] = [[0.06, 0, 0.5], [0.16, -0.8, 0.3], [0.27, 0.8, 0.4], [0.38, 0, 0.75]]
const peer = (element: Element): Falling => {
  const hue = hueOf(element)
  return {
    alone: true,
    body(way, seat) {
      if (way < 0.54) return hidden
      const fall = during(way, 0.54, 1)
      return { x: seat[0] + sin(fall * 9) * 7 * (1 - fall), y: seat[1], lift: (1 - glide(fall)) * HIGH, lean: sin(fall * 9) * 0.16 * (1 - fall), afloat: fall < 0.7, lit: lightOf(hue.pale, 0.8 - fall) }
    },
    before(trace) {
      const { ctx, x, y, way, seat } = trace
      if (way > 0.54) return
      const [cx, cy] = [round(x + seat[0]), round(y - FEET - topOf(trace))]
      const open = during(way, 0, 0.08) * (1 - during(way, 0.48, 0.54)) * (abs(way - 0.235) < 0.02 || abs(way - 0.35) < 0.015 ? 0.12 : 1)
      const [, lx, ly] = LOOKS.filter(([from]) => way >= from).at(-1) ?? LOOKS[0]!
      drawEye(ctx, cx, cy, open, [lx, ly], hue)
    },
    cues: (length) => heard(length, [[0.02, 'eyesOpen', 1.3, 0.7], [0.16, 'sniffs', 1.2], [0.27, 'sniffs', 1.35], [0.54, 'airStep', 1.2], [1, 'stepHop', 0.9]]),
  }
}
const EYE = { wide: 23, high: 17 }
function drawEye(ctx: Ctx, cx: number, cy: number, open: number, [lx, ly]: Spot, { ink, glow }: Hue) {
  drawGlow(ctx, cx, cy, 44, glow, 1)
  const high = EYE.high * open
  for (let dy = -EYE.high; dy <= EYE.high; dy++) for (let dx = -EYE.wide; dx <= EYE.wide; dx++) {
    const rim = (dx / EYE.wide) ** 2 + (dy / EYE.high) ** 2
    if (rim > 1) continue
    const lid = abs(dy) > high * Math.sqrt(1 - (dx / EYE.wide) ** 2)
    const far = hypot(dx - lx * 7, dy - ly * 4)
    const shine = hypot(dx - lx * 7 + 4, dy - ly * 4 + 4) < 2.6
    ctx.fillStyle = lid ? '#2a1f64' : shine ? '#ffffff' : far < 5.4 ? '#100a26' : far < 9 ? ink : far < 10.4 ? '#43337f' : rim > 0.86 ? '#b0a7c0' : '#fbf6ff'
    ctx.fillRect(cx + dx, cy + dy, 1, 1)
  }
}

// ---- The great ones ----

const EMBERS = ['#ffffff', '#ffe9a8', '#ffb84e', '#c8641e', '#6a4ee0'] as const
// The floor knows it first: a shadow, and then no time for anything
const meteor = (element: Element): Falling => {
  const hue = hueOf(element)
  const liftAt = (way: number) => (1 - during(way, 0.42, 1) ** 1.7) * (HIGH + 30)
  return {
    alone: true,
    body(way, seat) {
      if (way < 0.42) return hidden
      return { x: seat[0], y: seat[1], lift: liftAt(way), afloat: true, frame: F.hurt, tall: 1.06, lit: lightOf('#ffe9a8', 0.75 - during(way, 0.7, 1) * 0.4) }
    },
    behind({ ctx, x, y, way, seat, half, tall }) {
      const near = during(way, 0, 1)
      ctx.globalAlpha = 0.2 + near * 0.36
      ctx.fillStyle = '#06040f'
      const wide = (half + 12) * (0.3 + near * 0.7)
      for (let row = -7; row <= 7; row++) { const w = round(wide * Math.sqrt(1 - (row / 7.5) ** 2)); ctx.fillRect(round(x + seat[0]) - w, round(y + seat[1]) - 2 + row, w * 2, 1) }
      ctx.globalAlpha = 1
      if (way > 0.42) for (let i = 0; i < 90; i++) {
        const back = i / 90
        const spread = half * (1.15 - back * 0.9)
        ctx.globalAlpha = 1 - back
        dot(ctx, x + seat[0] + (chance(i, 5) - 0.5) * 2 * spread, y + seat[1] - liftAt(way) - tall * (0.1 + back * 2.4) - chance(i, 6) * 12, max(1, round(5 - back * 5)), EMBERS[min(4, floor(back * 5 + chance(i, 7)))]!)
      }
      ctx.globalAlpha = 1
    },
    before({ ctx, x, y, way, seat }) {
      hoop({ ctx }, x + seat[0], y + seat[1], 70 * (1 - during(way, 0, 0.94)) + 20, hue.pale, { flat: LEANS, alpha: during(way, 0, 0.2), size: 2 })
    },
    cues: (length) => heard(length, [[0, 'riser', 1.6, 0.6], [0.42, 'castEmber', 0.7, 0.8], [1, 'quake', 1, 0.9], [1, 'step', 0.55]]),
  }
}

// Out of the clouds beside the dome, as slowly as a ship
const sailAt = (way: number, narrow: boolean) => {
  const p = 1 - (1 - during(way, 0, 0.94)) ** 2.2
  return { x: (narrow ? 130 : 220) * (1 - p), lift: 58 * (1 - p) ** 0.7 + sin(way * 8) * 5 * (1 - way) + 5 * (1 - during(way, 0.94, 1)) }
}
const sail: Falling = {
  alone: true, elsewhere: true,
  body(way, seat, narrow) {
    const { x, lift } = sailAt(way, narrow)
    return { x: seat[0] + x, y: seat[1], lift, afloat: true, lean: cos(way * 8) * 0.05 * (1 - way), frame: 0 }
  },
  behind(trace) {
    const { way, seat, narrow, half } = trace
    for (let i = 1; i < 4; i++) {
      const { x, lift } = sailAt(max(0, way - i * 0.1), narrow)
      puffs(trace, [seat[0] + x + half * 0.7 + i * 12, seat[1] - lift - 14 - i * 9], 30 - i * 4, clamp(0.1 + i * 0.16 + during(way, 0.5, 1)))
    }
  },
  before(trace) {
    const { way, seat, narrow, half } = trace
    const { x, lift } = sailAt(way, narrow)
    puffs(trace, [seat[0] + x, seat[1] - lift + 1], half + 16, during(way, 0.62, 0.98))
  },
  cues: (length) => heard(length, [[0, 'castGale', 0.6], [0.1, 'wave', 0.8, 0.7], [0.55, 'castTide', 0.7, 0.5], [1, 'quake', 0.9, 0.7]]),
}

// Three flashes, and each time it stands closer to the dome
const FLASHES = [{ from: 0.03, x: 112, near: 66, size: 1.7, up: 34 }, { from: 0.2, x: -104, near: -58, size: 2.3, up: 24 }, { from: 0.37, x: 0, near: 0, size: 3, up: 10 }] as const
const SHINES = 0.1
// Soft enough for tired eyes
const GLARE = 0.32
const HITS = 0.62
const flashAt = (way: number) => FLASHES.find(({ from }) => way >= from && way < from + SHINES)
const thunder: Falling = {
  alone: true, elsewhere: true,
  body(way, seat, narrow) {
    const flash = flashAt(way)
    if (flash) return { x: seat[0] + (narrow ? flash.near : flash.x), y: seat[1] - flash.up, tall: flash.size, wide: flash.size * (flash.x < 0 ? -1 : 1), dark: 1, afloat: true, frame: 0 }
    if (way < HITS) return hidden
    const up = during(way, HITS, 0.8)
    return { x: seat[0] + (up < 1 ? (round(way * 160) % 2) * 2 - 1 : 0), y: seat[1], tall: 0.7 + glide(up) * 0.3, wide: 1.12 - glide(up) * 0.12, lit: lightOf('#ffffff', 1 - during(way, 0.72, 0.98)), frame: way < 0.94 ? F.cast : 0 }
  },
  behind(trace) {
    const { ctx, x, y, way, seat } = trace
    const flash = flashAt(way)
    if (flash) {
      ctx.globalAlpha = GLARE * (1 - ((way - flash.from) / SHINES) ** 2)
      ctx.fillStyle = '#8a74e0'
      ctx.fillRect(0, 0, x * 2 + 4, y + 200)
      ctx.globalAlpha = 1
    }
    if (way < HITS || way > 0.92) return
    const [from, to]: [Spot, Spot] = [[x + seat[0], y - FEET - topOf(trace) - 20], [x + seat[0], y + seat[1]]]
    drawGlow(ctx, ...to, 78, [110, 84, 200], 1 - during(way, 0.76, 0.92))
    for (let i = 0; i < 3; i++) bolt(ctx, [from[0] + (i - 1) * 26, from[1]], to, floor(trace.time * 14) * 3 + i, 34, way < 0.68 && i === 1 ? 6 : 2)
  },
  before({ ctx, x, y, way, seat, half, tall, time }) {
    if (way < HITS) return
    // What is left of it runs over its body
    for (let i = 0; i < 5; i++) {
      const salt = floor(time * 10) * 7 + i
      const [a, b] = [chance(salt, 1) * TURN, chance(salt, 2) * TURN]
      const place = (angle: number, far: number): Spot => [x + seat[0] + cos(angle) * half * far, y + seat[1] - tall * 0.5 + sin(angle) * tall * 0.5 * far]
      if (chance(salt, 3) > during(way, 0.7, 1)) bolt(ctx, place(a, 0.9), place(b, 1.7), salt, 14)
    }
  },
  cues: (length) => [
    ...FLASHES.map(({ from }, i): Cue => ({ at: from * length, sound: 'castSpark', pitch: 0.7 - i * 0.08, level: 0.7 + i * 0.1 })),
    ...FLASHES.map(({ from }, i): Cue => ({ at: (from + 0.05) * length, sound: 'quake', pitch: 1.2 - i * 0.14, level: 0.3 + i * 0.15 })),
    { at: HITS * length, sound: 'castSpark', pitch: 0.55 }, { at: HITS * length + 0.04, sound: 'quake', pitch: 0.8 }, { at: length, sound: 'stepHeavy' },
  ],
}

// Twice around the light, behind the rings and before them
const circleAt = (way: number, narrow: boolean) => {
  const p = during(way, 0, 0.92)
  const angle = -PI / 2 + p * TURN * 2
  const reach = (narrow ? 70 : 118) * (1 - p) ** 0.6
  return { x: cos(angle) * reach, near: sin(angle), lift: (1 - glide(p)) * 118 + 6 * (1 - way), ahead: -sin(angle) * reach }
}
const circle = (element: Element): Falling => {
  const hue = hueOf(element)
  return {
    alone: true, elsewhere: true,
    body(way, seat, narrow) {
      const { x, near, lift, ahead } = circleAt(way, narrow)
      const size = 1 - (1 - near) * 0.2 * (1 - during(way, 0.7, 0.92))
      return { x: seat[0] + x, y: seat[1] + near * 8 * (1 - way), lift, tall: size, wide: size, flip: ahead > 1, afloat: way < 0.9, dark: max(0, -near) * 0.4 * (1 - way), lean: (ahead > 0 ? 1 : -1) * 0.1 * (1 - way), frame: way < 0.92 ? F.move : 0 }
    },
    behind: (trace) => threads(trace, false, hue),
    before: (trace) => threads(trace, true, hue),
    cues: (length) => heard(length, [[0, 'castGale', 1.1, 0.8], [0.25, 'airStep', 1], [0.5, 'airStep', 1.2], [0.75, 'airStep', 1.4], [1, 'stepGlide', 0.8], [1, 'quake', 1.2, 0.4]]),
  }
}
function threads({ ctx, x, y, way, seat, tall, narrow }: Trace, front: boolean, { ink, pale }: Hue) {
  for (let line = 0; line < 4; line++) for (let i = 0; i < 90; i++) {
    const then = way - i * 0.0052
    if (then <= 0) break
    const { x: px, near, lift } = circleAt(then, narrow)
    if (near >= 0 !== front) continue
    ctx.globalAlpha = (1 - i / 90) * 0.9
    dot(ctx, x + seat[0] + px, y + seat[1] + near * 8 - lift - tall * (0.24 + line * 0.16) + sin(i * 0.2 + line) * 3, i < 24 ? 2 : 1, [pale, ink, '#fff0c4', hue2][line]!)
  }
  ctx.globalAlpha = 1
}
const hue2 = '#ffb2c6'

// ---- The one that brings it back ----

// Seconds do not matter to a star that was thrown long ago
const RUN = { rolls: 0.38, starts: 0.2, chases: 0.5, returns: 0.58, jumps: 0.8 } as const
const edgeOf = (narrow: boolean) => (narrow ? 150 : 262)
const REBOUNDS = [[0, 0.09, 150], [0.09, 0.15, 46], [0.15, 0.2, 24], [0.2, 0.24, 10], [0.24, RUN.rolls, 3]] as const
const thrownAt = (way: number, narrow: boolean): Spot => {
  const [from, to, high] = REBOUNDS.find(([, until]) => way < until) ?? REBOUNDS[4]
  const share = during(way, from, to)
  const edge = edgeOf(narrow)
  return [-edge * 0.5 + (way / RUN.rolls) * edge * 1.5, from ? 4 * high * share * (1 - share) : (1 - share * share) * high]
}
export const NIGHT_GOLD: Hue = { ink: '#ffd878', pale: '#ffffff', glow: [124, 92, 60] }
// Middle of the gate, and how small somebody is behind it
const [GATE, AFAR] = [74, 0.09]
// First it runs after the star, then it comes back from the other side of the largest ring
const fetchAt = (way: number, narrow: boolean) => {
  const edge = edgeOf(narrow)
  if (way < RUN.returns) {
    const p = during(way, RUN.starts, RUN.chases)
    return { x: -edge + p * edge * 2, lift: abs(sin(p * PI * 5)) * 17, lean: 0.12 + sin(p * PI * 10) * 0.07, flip: true, size: 1, show: way > RUN.starts && way < RUN.chases }
  }
  const run = during(way, RUN.returns, RUN.jumps)
  const jump = during(way, RUN.jumps, 1)
  const size = AFAR + run ** 2 * 0.36 + glide(jump) * (0.64 - AFAR)
  return { x: sin(run * PI * 2) * 26 * (1 - run * 0.6) * (jump > 0 ? 1 - jump : 1), lift: (GATE - 26 * run ** 2 + abs(sin(run * PI * 5)) * 7 * size) * (1 - jump * jump) + sin(jump * PI) * 44, lean: sin(jump * PI) * -0.16, flip: false, size, show: true }
}
// Where the star shines between its teeth
const MOUTH: Spot = [20, 38]
const fetch: Falling = {
  alone: true, elsewhere: true,
  body(way, seat, narrow) {
    const { x, lift, lean, flip, size, show } = fetchAt(way, narrow)
    const stride = F.walk[floor(way * 46) % 4]!
    const isBack = way > RUN.returns
    return { x: seat[0] + x, y: seat[1], lift, lean, flip, show, tall: size, wide: size, afloat: isBack && way < 0.94, frame: way < RUN.jumps ? stride : way < 0.97 ? F.moveHigh : F.joy, lit: isBack ? lightOf('#dfe4ff', 1 - during(way, RUN.returns + 0.08, 0.88)) : undefined }
  },
  behind(trace) {
    const { ctx, x, y, way, seat, tall, narrow, time } = trace
    const now = fetchAt(way, narrow)
    if (!now.show) return
    const from = way < RUN.returns ? RUN.starts : RUN.returns
    for (let i = 0; i < 170; i++) {
      const back = i / 170
      const then = way - back * 0.2
      if (then <= from) break
      const { x: px, lift, flip, size } = fetchAt(then, narrow)
      const spread = (5 + back * 26) * size
      ctx.globalAlpha = (1 - back) * 0.95
      dot(ctx, x + seat[0] + px + (flip ? -22 : 14) * size, y + seat[1] - lift - tall * 0.42 * size + (chance(i, 4) - 0.5) * spread + sin(back * 9 - time * 5) * 4 * back, max(1, round((back < 0.16 ? 4 : back < 0.45 ? 3 : 2) * size)), COMET[min(4, floor(back * 4.2 + chance(i, 5)))]!)
    }
    ctx.globalAlpha = 1
  },
  before(trace) {
    const { ctx, x, y, way, seat, narrow, time } = trace
    if (way < RUN.rolls) {
      const at = (then: number): Spot => { const [px, lift] = thrownAt(then, narrow); return [x + seat[0] + px, y + seat[1] - lift - 5] }
      trail(ctx, (back) => (way - back * 0.07 > 0 ? at(way - back * 0.07) : null), 22, NIGHT_GOLD, 2)
      drawStar(ctx, ...at(way), 5, NIGHT_GOLD, time)
      for (const [k, [, to]] of REBOUNDS.slice(0, 4).entries()) shed(ctx, ...at(to), 30 - k * 6, during(way, to, to + 0.1), NIGHT_GOLD, k)
      return
    }
    if (way < RUN.returns) return
    const { x: px, lift, size } = fetchAt(way, narrow)
    drawStar(ctx, x + seat[0] + px - MOUTH[0] * size, y + seat[1] - lift - MOUTH[1] * size, 2 + size * 3, NIGHT_GOLD, time)
  },
  cues: (length) => [
    ...REBOUNDS.slice(0, 4).map(([, to], i): Cue => ({ at: to * length, sound: 'starSet', pitch: 1 + i * 0.16, level: 1 - i * 0.16 })),
    ...Array.from({ length: 6 }, (_, i): Cue => ({ at: (RUN.starts + i * 0.05) * length, sound: 'stepTrot', pitch: 1 + (i % 2) * 0.1 })),
    ...Array.from({ length: 5 }, (_, i): Cue => ({ at: (RUN.returns + 0.02 + i * 0.044) * length, sound: 'airStep', pitch: 1.7 - i * 0.12, level: 0.3 + i * 0.12 })),
    { at: RUN.jumps * length, sound: 'castLumen', pitch: 0.8 }, { at: length, sound: 'quake', level: 0.7 }, { at: length, sound: 'starSet', pitch: 0.8 },
  ],
}
const COMET = ['#ffffff', '#fff0c4', '#a9b4ff', '#6a6ae0', '#43337f'] as const

// ---- Who comes how ----

export type FallingName = 'tumble' | 'whirl' | 'swoop' | 'cradle' | 'slide' | 'hops' | 'unfurl' | 'peer' | 'meteor' | 'sail' | 'thunder' | 'circle' | 'fetch'
const FALLINGS: Record<FallingName, (element: Element) => Falling> = {
  tumble, whirl: () => whirl, swoop, cradle: () => cradle, slide: () => slide, hops: () => hops, unfurl: () => unfurl, peer, meteor, sail: () => sail, thunder: () => thunder, circle, fetch: () => fetch,
}
export const FALLING_NAMES = Object.keys(FALLINGS) as FallingName[]
export const fallingNamed = (name: FallingName, element: Element): Falling => FALLINGS[name](element)

// The great first, then what somebody is made of, then who somebody is
export function fallingNameOf({ tier, elements, role, nature, grown }: Comer): FallingName {
  const grade = gradeOf(tier)
  const [element] = elements
  if (grade === 6) return 'fetch'
  if (grade === 5) return element === 'spark' ? 'thunder' : element === 'gale' ? 'sail' : 'unfurl'
  if (grade === 1 && tier === 1) return 'tumble'
  if (role === 'Tanker') return element === 'gale' ? 'sail' : 'meteor'
  if (nature === 'sleepy') return 'cradle'
  // Whoever was thrown across the dome has nothing left to hide
  if (!grown && element !== 'spark' && (nature === 'curious' || nature === 'shy')) return 'peer'
  if (element === 'gale') return grade === 4 ? 'circle' : nature === 'playful' || role === 'Combat' ? 'swoop' : 'whirl'
  if (element === 'spark') return nature === 'playful' || nature === 'shy' || role === 'Combat' ? 'hops' : 'slide'
  return element === 'lumen' ? 'unfurl' : 'tumble'
}
export const fallingOf = (guest: Comer): Falling => fallingNamed(fallingNameOf(guest), guest.elements[0]!)
