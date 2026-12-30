import { during, glide, type Spot } from '../../../stage/canvas'
import { drawGlow, drawRing } from '../../../stage/glow'
import { jag } from '../../../stage/looks/spark'
import { chance, dot } from '../../../stage/strokes'
import type { Cue } from '../show/cues'
import { HOLLOW, type Trace, type Way } from './ways'

// The five great guests come in their own way
export interface Solo extends Way {
  cues: (length: number) => Cue[]
  // Comes from anywhere but the hollow
  elsewhere?: boolean
}

const { sin, cos, PI, round, min, floor } = Math
const mix = (from: number, to: number, share: number) => from + (to - from) * share

// It dives in the hollow, the ripples run out to where it surfaces
const RIPPLES = [0.02, 0.12, 0.21, 0.29, 0.36] as const
const run = (way: number) => during(way, 0.4, 0.86)
const strandelope: Solo = {
  body(way, [sx, sy]) {
    if (way < 0.4) return { x: HOLLOW[0], y: HOLLOW[1], dark: 1, wide: 0.94, tall: 0.94, sink: glide(during(way, 0, 0.14)) * 90, show: way < 0.14 }
    const share = run(way)
    const bound = Math.abs(sin(share * PI * 3)) * 15 * (1 - share * 0.4)
    const rear = during(way, 0.86, 1)
    return { x: mix(sx - 250, sx, 1 - (1 - share) ** 1.6), y: sy + 1, lift: rear > 0 ? sin(rear * PI) * 8 : bound, lean: rear > 0 ? -sin(rear * PI) * 0.12 : 0.1, frame: share < 1 ? (sin(share * PI * 6) > 0 ? 9 : 0) : 7, lit: { ink: '#7cd4ee', share: 1 - during(way, 0.62, 0.9) }, flip: true }
  },
  behind({ ctx, x, y, way, seat }) {
    RIPPLES.forEach((from, i) => {
      const share = during(way, from, from + 0.24)
      if (share > 0 && share < 1) for (const lag of [0, 0.16, 0.32]) drawRing(ctx, x + seat[0] - 4 - i * 47, y + seat[1] + 6, (share - lag) * 96, (share - lag) * 22, lag ? '#9ce6f2' : '#ffffff', (1 - share) * 2.2)
    })
    // A low wave runs after it
    const share = run(way)
    if (share <= 0 || way >= 1) return
    const head = mix(-250, 0, 1 - (1 - share) ** 1.6) - 18
    for (let i = 0; i < 130; i++) {
      const high = round(20 * sin(min(1, i / 26) * PI * 0.5) * (1 - i / 130) + sin(i * 0.4 + way * 40) * 1.5)
      const px = round(x + seat[0] + head - i)
      for (const [ink, from, rows] of [['#1d5c9c', 0, high], ['#3796d6', 0, high * 0.62], ['#9ce6f2', high - 3, 2], ['#ffffff', high - 1, 1]] as const) {
        ctx.fillStyle = ink
        ctx.fillRect(px, round(y + seat[1] + 5 - from - rows), 1, Math.max(1, round(rows)))
      }
    }
  },
  before({ ctx, x, y, way, seat }) {
    const share = run(way)
    if (share > 0 && share < 1) for (let i = 0; i < 30; i++) {
      const [px, py] = [mix(-250, 0, 1 - (1 - share) ** 1.6) - chance(i, 2) * 70, chance(i, 3) * 34 * sin(way * 30 + i)]
      dot(ctx, x + seat[0] + px, y + seat[1] - Math.abs(py), 1 + (i % 3), i % 2 ? '#dffcff' : '#58b8e6')
    }
  },
  cues: (length) => [
    ...RIPPLES.map((from, i): Cue => ({ at: from * length, sound: 'drop', pitch: 1.7 - i * 0.12, long: true })),
    { at: 0.4 * length, sound: 'castTide', level: 0.7 }, { at: 0.8 * length, sound: 'wave', pitch: 1.2 }, { at: length, sound: 'step', pitch: 1.1 }, { at: length, sound: 'quake', pitch: 1.05, level: 0.8 },
  ],
}

// A statue that moves over to make room for you
const amethowl: Solo = {
  body(way, [sx, sy]) {
    const slide = glide(during(way, 0.04, 0.4))
    const turn = during(way, 0.56, 0.72)
    const wake = during(way, 0.74, 0.96)
    return {
      x: mix(HOLLOW[0], sx, slide), y: mix(HOLLOW[1], sy, slide), lift: 0, frame: way > 0.92 ? 10 : 0,
      back: turn > 0.25 && turn < 0.75, flip: turn >= 0.5 && turn < 1, lit: { ink: '#77738c', share: 0.72 * (1 - wake) }, tall: slide < 1 ? 0.97 : 1,
    }
  },
  behind({ ctx, x, y, seat, way, tall }) {
    drawGlow(ctx, x + seat[0], y + seat[1] - tall * 0.5, 66, [96, 58, 140], during(way, 0.66, 0.96))
  },
  before({ ctx, x, y, way, half, tall, seat }) {
    const slide = glide(during(way, 0.04, 0.4))
    const [px, py] = [x + mix(HOLLOW[0], seat[0], slide), y + mix(HOLLOW[1], seat[1], slide)]
    // Stone grinds, then the crystals wake one by one
    if (slide > 0 && slide < 1) for (let i = 0; i < 10; i++) dot(ctx, px + (chance(i, floor(way * 40)) - 0.5) * half * 2, py - chance(i, floor(way * 40) + 9) * 5, 2, i % 2 ? '#a7a2ba' : '#5c5870')
    for (let i = 0; i < 6; i++) {
      const lit = during(way, 0.42 + i * 0.05, 0.52 + i * 0.05)
      if (lit <= 0 || way > 0.95) continue
      const [cx, cy] = [px + (chance(i, 4) - 0.5) * half * 0.9, py - tall * (0.28 + chance(i, 5) * 0.34)]
      const long = round(sin(min(1, lit) * PI) * 7) + 1
      dot(ctx, cx, cy, 3, '#d9b8ff')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(round(cx - long), round(cy), long * 2 + 1, 1)
      ctx.fillRect(round(cx), round(cy - long), 1, long * 2 + 1)
    }
  },
  cues: (length) => [
    { at: 0.04 * length, sound: 'castStone', pitch: 0.6 },
    ...Array.from({ length: 6 }, (_, i): Cue => ({ at: (0.42 + i * 0.05) * length, sound: 'climb', pitch: [1, 1.26, 1.5, 1.68, 2, 2.24][i]! })),
    { at: 0.6 * length, sound: 'page', pitch: 0.6 }, { at: 0.78 * length, sound: 'castLumen' }, { at: length, sound: 'step', pitch: 0.7 }, { at: length, sound: 'quake', pitch: 0.9 },
  ],
}

const STEPS = [0.2, 0.52, 0.86] as const
const coilossus: Solo = {
  body(way, [sx, sy]) {
    const done = STEPS.filter((step) => step <= way).length
    const [from, to] = [done ? STEPS[done - 1]! : 0, STEPS[done] ?? 1]
    const swing = done < 3 ? during(way, from + 0.08, to) : 0
    const share = (done + glide(swing)) / 3
    const slam = done ? Math.max(0, 1 - (way - STEPS[done - 1]!) / 0.07) : 0
    return { x: mix(HOLLOW[0], sx, share), y: mix(HOLLOW[1], sy, share), lift: sin(swing * PI) * 9, lean: (done % 2 ? -1 : 1) * sin(swing * PI) * 0.09, tall: 1 - slam * 0.08, wide: 1 + slam * 0.05, dark: 1 - during(way, 0.52, 0.9), frame: done === 3 ? 7 : 0 }
  },
  before({ ctx, x, y, way, half, tall, seat, time }) {
    STEPS.forEach((step, i) => {
      const since = way - step
      if (since < 0 || since > 0.24) return
      const share = (i + 1) / 3
      const [px, py] = [x + mix(HOLLOW[0], seat[0], share), y + mix(HOLLOW[1], seat[1], share)]
      drawRing(ctx, px, py + 2, 20 + since * 420, 5 + since * 100, '#fff0cf', 1 - since / 0.24)
      for (let k = 0; k < 14; k++) dot(ctx, px + (chance(k, i) - 0.5) * (half * 2 + since * 260), py - sin((since / 0.24) * PI) * (6 + chance(k, 7) * 20), 2 + (k % 2), k % 2 ? '#b98a68' : '#ecc99a')
    })
    // The copper finds something to say
    if (way > 0.52) for (const side of [-1, 1]) {
      const [px, py] = [x + seat[0] + side * half * 0.8, y + seat[1] - tall * 0.28]
      if (sin(time * 5 + side) > -0.2) jag(ctx, [px, py], [px + side * 20, py + 18 * sin(time * 3)], floor(time * 2.4) * 3 + side + 5, 9, 1)
    }
  },
  cues: (length) => [
    ...STEPS.map((step, i): Cue => ({ at: step * length, sound: 'quake', pitch: 1 - i * 0.06 })),
    { at: 0.56 * length, sound: 'castSpark', pitch: 0.8 }, { at: length, sound: 'roar', pitch: 0.7 },
  ],
}

// Down from the sky, across the empty air, at a walk
const PAWS: readonly Spot[] = [[118, -142], [66, -120], [16, -100], [-38, -76], [-62, -50], [-30, -24], [0, 0]]
const AIR = { from: 0.4, to: 0.92 }
const stroll = (way: number) => during(way, AIR.from, AIR.to) * (PAWS.length - 1)
const borealynx: Solo = {
  elsewhere: true,
  body(way, [sx, sy]) {
    const along = stroll(way)
    const last = min(PAWS.length - 2, floor(along))
    const share = glide(along - last)
    const [[ax, ay], [bx, by]] = [PAWS[last]!, PAWS[last + 1]!]
    return {
      x: sx + mix(ax, bx, share), y: sy, lift: -mix(ay, by, share) + sin(share * PI) * 5, show: way > AIR.from,
      flip: bx > ax, frame: way < AIR.to ? floor(along * 3) % 6 : 0, lit: { ink: '#9ff5dc', share: 1 - during(way, AIR.from, 0.72) },
    }
  },
  // The green light opens its eyes
  behind({ ctx, x, y, way, seat, narrow }) {
    const open = during(way, 0.1, 0.22) * (1 - during(way, 0.35, 0.4))
    const blink = way > 0.27 && way < 0.295 ? 0.1 : 1
    if (open > 0) for (const side of [-1, 1]) {
      const [ex, ey] = [x + (narrow ? 24 : 92) + side * 23, y - 172]
      const high = Math.max(1, round(9 * glide(open) * blink))
      for (let row = -high; row <= high; row++) {
        const wide = round(15 * Math.sqrt(1 - (row / (high + 0.5)) ** 2))
        ctx.fillStyle = Math.abs(row) > high * 0.6 ? '#7ff0c8' : '#eafff4'
        ctx.fillRect(round(ex) - wide, round(ey) + row, wide * 2, 1)
      }
      ctx.fillStyle = '#123a4a'
      ctx.fillRect(round(ex) - 2, round(ey) - high, 4, high * 2)
    }
    const along = stroll(way)
    PAWS.forEach(([px, py], i) => {
      const since = along - i
      if (since < -0.05 || since > 2.2 || way < AIR.from) return
      const fade = 1 - Math.max(0, since) / 2.2
      drawGlow(ctx, x + seat[0] + px, y + seat[1] + py + 2, 24, [40, 120, 96], fade)
      drawRing(ctx, x + seat[0] + px, y + seat[1] + py + 2, 12 + since * 12, 3 + since * 3, since < 0.5 ? '#ffffff' : '#9ff5dc', fade)
    })
  },
  cues: (length) => [
    { at: 0.08 * length, sound: 'castFrost', pitch: 0.7 },
    ...PAWS.map((_, i): Cue => ({ at: (AIR.from + ((AIR.to - AIR.from) * i) / (PAWS.length - 1)) * length, sound: 'airStep', pitch: 1.5 - i * 0.09 })),
    { at: length, sound: 'quake', level: 0.5 }, { at: length, sound: 'shatter', pitch: 0.9, level: 0.5 },
  ],
}

// When the light returns there is one tree too many
const WALK: readonly Spot[] = [[-168, -20], [-112, -14], [-56, -7], [0, 0]]
const SHORT_WALK: readonly Spot[] = [[-48, -20], [-34, -14], [-18, -7], [0, 0]]
const TREADS = [0.52, 0.72, 0.92] as const
const LAMP: Spot = [-30, -44]
const mangrave: Solo = {
  elsewhere: true,
  body(way, [sx, sy], narrow) {
    const walk = narrow ? SHORT_WALK : WALK
    const done = TREADS.filter((tread) => tread <= way).length
    const from = done ? TREADS[done - 1]! : 0.4
    const swing = done < 3 ? during(way, from + 0.05, TREADS[done]!) : 0
    const [[ax, ay], [bx, by]] = [walk[done]!, walk[min(3, done + 1)]!]
    const slam = done ? Math.max(0, 1 - (way - TREADS[done - 1]!) / 0.05) : 0
    return { x: sx + mix(ax, bx, glide(swing)), y: sy + mix(ay, by, glide(swing)), lift: sin(swing * PI) * 5, lean: (done % 2 ? 1 : -1) * sin(swing * PI) * 0.07, tall: 1 - slam * 0.04, dark: 1 - during(way, 0.3, 0.86) * 0.999, frame: way < 0.3 ? 6 : 0 }
  },
  behind({ ctx, x, y, way, seat, tall, time, narrow, room }) {
    const lamp = during(way, 0.08, 0.16)
    if (lamp <= 0) return
    const { x: bx = 0, y: by = 0 } = this.body(way, seat, narrow, tall, room)
    drawGlow(ctx, x + bx + LAMP[0], y + by + LAMP[1], 72, [150, 100, 36], lamp * (0.8 + sin(time * 4) * 0.12))
  },
  before({ ctx, x, y, way, half, tall, seat, time, narrow, room }) {
    const { x: bx = 0, y: by = 0 } = this.body(way, seat, narrow, tall, room)
    const lamp = during(way, 0.08, 0.16)
    drawGlow(ctx, x + bx + LAMP[0], y + by + LAMP[1], 20, [220, 160, 70], lamp)
    TREADS.forEach((tread, i) => {
      const since = way - tread
      if (since < 0 || since > 0.2) return
      const [px, py] = (narrow ? SHORT_WALK : WALK)[i + 1]!
      for (const lag of [0, 0.05]) drawRing(ctx, x + seat[0] + px, y + seat[1] + py + 3, (since - lag) * 900, (since - lag) * 210, '#d8f0c0', 1 - since / 0.2)
    })
    // Leaves come down, and the fireflies move in
    if (way > 0.4) for (let i = 0; i < 24; i++) {
      const age = (time * 0.34 + chance(i, 2)) % 1
      const [px, py] = [bx + (chance(i, 3) - 0.5) * half * 3 + sin(age * 9 + i) * 6, by - 78 + age * 80]
      if (i % 2) dot(ctx, x + px, y + py, 2, i % 4 === 1 ? '#5aaa4c' : '#a6dc6a')
      else if (sin(time * 3 + i) > 0) dot(ctx, x + bx + cos(i * 2 + time * 0.4) * half * 1.2, y + by - 56 + sin(i * 3 + time * 0.5) * 26, 1, '#ffe9a0')
    }
  },
  cues: (length) => [
    { at: 0.08 * length, sound: 'bell', pitch: 0.6, long: true },
    ...TREADS.map((tread, i): Cue => ({ at: tread * length, sound: 'quake', pitch: 0.86 - i * 0.05 })),
    { at: 0.62 * length, sound: 'castBloom', pitch: 0.7 }, { at: length, sound: 'quake', pitch: 0.7 },
  ],
}

const SOLOS: Record<string, Solo> = { strandelope, amethowl, coilossus, borealynx, mangrave }
export const soloOf = (sprite: string): Solo | undefined => SOLOS[sprite]
export type { Trace }
