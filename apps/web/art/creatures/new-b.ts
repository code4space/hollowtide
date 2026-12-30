import { posture } from '../kit/living.ts'
import { mix, type V2, type V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const toward = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
// Slides a chain of points from one pose to the next
const reshape = (path: V3[], ...goals: [V3[], number][]) => goals.reduce((now, [goal, t]) => (t ? now.map((point, i) => toward(point, goal[i]!, t)) : now), path)

// Turns a flat part to the viewer
const facing = (p: Pose) => (p.view === 'front' ? 34 : 214)

const INK = '#1d1428'
const brass = paint('#e6ac45', { gloss: 0.5, contrast: 1.25, shade: '#5c1f45' })
const brassDark = paint('#9a6430', { gloss: 0.35 })
const ember = paint('#ff9a2e', { glow: true })
const spark = paint('#ffd966', { glow: true })
const smoke = paint('#b4abc9', { shade: '#3b2f6a', contrast: 1.1 })

const soot = '#55486b'
const char = paint('#2c2338')
const fur = paint(soot)
const wax = paint('#f5e4bb', { gloss: 0.2 })
// Runs down in three slow drops
const drips = (x: number) => Math.cos(x * 8.5) * 0.2 + Math.cos(x * 4 + 1) * 0.1
const bib = paint(soot, {}, ([x, y, z]) => (z > -0.1 && y > -0.3 - drips(x) && Math.abs(x) < 0.86 ? wax : null))
const foxFace = paint(soot, {}, ([x, y, z]) => (z > -0.1 && y < -0.04 + Math.abs(x) * 0.36 - Math.max(0, 0.3 - Math.abs(x)) * 0.7 ? wax : null))
const wickEar = paint(soot, {}, ([x, y, z]) => (y > 0.36 ? char : y > 0.28 ? ember : z > 0 && Math.abs(x) < 0.13 - y * 0.2 && y > 0.02 ? wax : null))
const sock = paint(soot, {}, ([, y]) => (y > 0.35 ? char : null))

// Puffs climb, swell and thin out, one loop at a time
function smokeCurl(k: Rig, p: Pose, [x, y, z]: V3, tall: number, size: number, look: Material = smoke) {
  k.soft(0.09, () => {
    for (let i = 0; i < 6; i++) {
      const t = (i / 6 + p.t / 2) % 1
      const r = size * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12))
      if (r > 0.015) k.ball([x + Math.sin(t * 7) * tall * 0.13, y + t * tall, z - Math.cos(t * 6) * tall * 0.08], r, look)
    }
  })
}

// Hangs from its top, mouth down
function snuffer(k: Rig, p: Pose, lit: number) {
  if (k.skin) return tailCandle(k, p, lit)
  k.ring([0, 0, 0], 0.06, 0.03, brassDark, [90, 0, 0])
  k.soft(0.1, () => {
    for (const t of steps(9)) k.ball([0, -0.1 - t * 0.46, 0], [0.07 + t * 0.2, 0.07, 0.07 + t * 0.2], brass)
  })
  k.ring([0, -0.57, 0], 0.26, 0.04, brassDark)
  k.ball([0, -0.6, 0], [0.2, 0.06 + lit * 0.03, 0.2], ember)
}

function candleFlame(k: Rig, p: Pose, [x, y, z]: V3, size: number) {
  k.soft(0.05 * size, () => {
    k.ball([x, y, z], [0.1 * size, 0.12 * size, 0.1 * size], spark)
    k.limb([x, y + 0.06 * size, z], [x + wave(p, 0.05, y) * size, y + 0.34 * size, z], 0.08 * size, 0.015, ember)
  })
}
// The Soulbound look brings a light instead of taking one
function tailCandle(k: Rig, p: Pose, lit: number) {
  const tall = p.sleep ? -0.5 : -0.32
  k.at({ rot: [0, facing(p), 0] }, () => k.ring([0, -0.33, 0], 0.33, 0.035, brassDark, [90, 0, 0]))
  k.ball([0, -0.62, 0], [0.24, 0.05, 0.24], brass)
  k.limb([0, -0.6, 0], [0, tall, 0], 0.13, 0.12, wax)
  k.limb([0.1, tall - 0.14, 0.06], [0.11, tall, 0.05], 0.05, 0.035, wax)
  candleFlame(k, p, [0, tall + 0.15, 0], p.sleep || p.sad ? 0.7 : 0.9 + lit * 0.2)
}
const drip = (k: Rig, [x, y, z]: V3, long: number) => k.limb([x, y, z], [x, y - long, z], 0.05, 0.065, wax)

const TAIL: V3[] = [[0, 0.8, -0.46], [0.02, 0.86, -0.84], [0.05, 1.14, -1.1], [0.07, 1.5, -1.12], [0.12, 1.84, -1.24], [0.2, 1.94, -1.62]]
const TAIL_WIND: V3[] = [[0, 0.8, -0.46], [0, 0.96, -0.8], [0, 1.3, -1.02], [0, 1.6, -1.24], [0, 1.72, -1.52], [0, 1.56, -1.76]]
const TAIL_STRIKE: V3[] = [[0, 0.86, -0.46], [0, 1.3, -0.72], [0, 1.84, -0.5], [0, 2.14, 0.06], [0, 2.06, 0.62], [0, 1.74, 1.04]]
const TAIL_CAST: V3[] = [[0, 0.82, -0.46], [0, 0.94, -0.82], [0, 1.28, -1.04], [0, 1.64, -0.96], [0, 1.92, -0.8], [0, 2.02, -0.52]]
const TAIL_SAD: V3[] = [[0, 0.78, -0.46], [0.05, 0.62, -0.78], [0.1, 0.4, -1.0], [0.12, 0.38, -1.16], [0.16, 0.66, -1.26], [0.24, 0.84, -1.38]]
const TAIL_EAT: V3[] = [[0, 0.8, -0.46], [0, 0.84, -0.86], [0.04, 0.98, -1.2], [0.08, 1.24, -1.42], [0.12, 1.5, -1.44], [0.2, 1.6, -1.72]]
const TAIL_SLEEP: V3[] = [[0, 0.42, -0.5], [0.42, 0.3, -0.72], [0.74, 0.26, -0.42], [0.82, 0.3, 0.1], [0.72, 0.46, 0.6], [0.36, 0.82, 0.92]]
const TAIL_REST: V3[] = [[0, 0.3, -0.5], [0.36, 0.22, -0.66], [0.66, 0.24, -0.34], [0.7, 0.4, 0.08], [0.64, 0.66, 0.34], [0.6, 0.76, 0.6]]
const TAIL_SNUFF: V3[] = [[0, 0.82, -0.46], [0.1, 1.2, -0.8], [0.2, 1.76, -0.66], [0.24, 2.12, -0.1], [0.2, 2.06, 0.56], [0.1, 1.62, 1.12]]

function candle(k: Rig, p: Pose, flame: number) {
  k.ball([0, 0.04, 0], [0.24, 0.045, 0.24], brass)
  k.limb([0, 0.06, 0], [0, 0.34, 0], 0.115, 0.105, wax)
  k.limb([0.08, 0.2, 0.06], [0.09, 0.32, 0.06], 0.045, 0.035, wax)
  k.limb([0, 0.4, 0], [0.01, 0.52, 0], 0.022, 0.02, char)
  if (flame || k.skin) candleFlame(k, p, [0, 0.6, 0], 0.9)
}

// The smoke remembers the evening
function smokeMoon(k: Rig, grown: number) {
  const look = k.skin ? spark : smoke
  k.tube([[0, 0.55, 1.0], [0.1, 0.8, 1.04], [-0.07, 1.08, 1.06], [0.08, 1.38, 1.02], [0.04, 1.72, 0.9]], 0.03, 0.08, look)
  k.at({ pos: [0.04, 2.2, 0.72], rot: [0, 34, -24], scale: grown }, () => {
    k.soft(0.12, () => steps(9).forEach((t) => {
      const turn = (t - 0.5) * 4.1 + Math.PI
      const fat = 0.05 + Math.sin(t * Math.PI) * 0.12
      k.ball([Math.cos(turn) * (0.4 - fat * 0.5), Math.sin(turn) * (0.4 - fat * 0.5), 0], [fat, fat, 0.1], look)
    }))
    for (const [x, y, r] of [[0.08, 0.04, 0.055], [0.26, 0.2, 0.035], [0.26, -0.16, 0.035]] as V3[]) k.ball([x, y, 0], r, spark)
  })
}

// Small fox with a candle snuffer for a tail tip
const snuffox: Creature = {
  id: 'snuffox', size: 0.84, head: { at: [0, 1.4, 0.46], r: 0.64 },
  build(k, p) {
    const over = 1 - Math.abs(p.special * 2 - 1)
    const done = Math.max(0, p.special * 2 - 1)
    const down = p.sleep * 0.3 + p.rest * 0.05 + p.wind * 0.08 + over * 0.08
    const sit = p.rest * 0.3 + p.sleep * 0.32
    k.soft(0.13, () => {
      k.ball([0, 0.7 - down, 0.2], [0.3, 0.36, 0.34], bib)
      k.ball([0, 0.72 - sit, -0.2], [0.27, 0.27, 0.42], fur)
      k.ball([0, 0.68 - sit, -0.44], [0.3, 0.3, 0.26], fur)
      k.limb([0, 0.86 - down, 0.26], [0, 1.08 - down * 1.4, 0.42], 0.24, 0.22, fur)
    })
    k.both((side) => {
      const lift = side === 1 ? p.wind * 0.18 + p.joy * 0.34 : 0
      const reach = p.strike * 0.2 + p.sleep * 0.36 + lift * 0.6
      k.limb([0.17, 0.62 - down, 0.26], [0.18, 0.12 + lift, 0.32 + reach], 0.12, 0.075, sock)
      k.ball([0.18, 0.07 + lift, 0.37 + reach], [0.095, 0.07, 0.14], char)
      const back = p.strike * -0.14 + sit * 0.7
      k.limb([0.2, 0.62 - sit, -0.44], [0.24, 0.36 - sit * 0.6, -0.36 + back * 0.6], 0.19, 0.11, fur)
      k.limb([0.24, 0.36 - sit * 0.6, -0.36 + back * 0.6], [0.22, 0.12, -0.56 + back], 0.1, 0.07, sock)
      k.ball([0.22, 0.07, -0.5 + back], [0.095, 0.07, 0.14], char)
    })
    const flat = p.hurt * 34 + p.sad * 40 + p.sleep * 18 + p.strike * 20 + over * 14
    k.at({ pos: [0, 1.2 - down * 1.5, 0.46], rot: [p.strike * 10 - p.wind * 4 + wave(p, 1.6) + over * 8 - done * 14, p.view === 'front' ? 8 : -14, 5] }, () => {
      k.soft(0.09, () => {
        k.ball([0, 0.08, 0], [0.43, 0.36, 0.37], foxFace)
        k.limb([0, -0.05, 0.2], [0, -0.13, 0.54], 0.18, 0.075, wax)
      })
      k.ball([0, -0.08, 0.62], [0.07, 0.055, 0.045], char)
      k.both((side) => {
        k.cone([0.32, -0.02, 0.04], [0.6, -0.06, -0.08], 0.16, wax)
        k.cone([0.3, -0.12, 0.04], [0.5, -0.28, -0.04], 0.12, wax)
        k.at({ pos: [0.27, 0.32, -0.04], rot: [-flat * 0.7, 26, -24 - flat + wave(p, 4, 0.15 + side * 0.05)] }, () => {
          k.plate([[-0.22, -0.08], [-0.17, 0.2], [0.0, 0.54], [0.15, 0.22], [0.2, -0.08]], 0.07, wickEar, { round: 0.035 })
          if (k.skin && flat < 30) candleFlame(k, p, [0, 0.62, 0], 0.62)
        })
        k.eye([0.215, 0.12, 0.33], [0.5, 0.05, 1], [0.135, 0.155], { style: 'sly', iris: '#ffb02e', tilt: -12 })
      })
      k.line([[-0.09, -0.16, 0.52], [0, -0.21, 0.54], [0.12, -0.17, 0.48], [0.2, -0.08, 0.42]], INK)
      k.wear([0, 0.1, 0], 0.43)
    })
    const lag = wave(p, 0.05, 0.18)
    const tail = reshape(TAIL.map(([x, y, z], i): V3 => [x + lag * i * 0.35, y, z - wave(p, 0.012, 0.1) * i]), [TAIL_WIND, p.wind], [TAIL_STRIKE, p.strike], [TAIL_CAST, p.cast * (1 - p.joy)], [TAIL_EAT, p.eat], [TAIL_SAD, p.sad], [TAIL_SLEEP, p.sleep], [TAIL_REST, p.rest], [TAIL_SNUFF, over])
    k.soft(0.1, () => {
      k.limb(tail[0]!, tail[1]!, 0.11, 0.17, fur)
      k.limb(tail[1]!, tail[2]!, 0.17, 0.23, fur)
      k.limb(tail[2]!, tail[3]!, 0.23, 0.18, fur)
      k.limb(tail[3]!, tail[4]!, 0.17, 0.07, char)
    })
    const tip = tail[5]!
    k.limb(tail[4]!, tip, 0.05, 0.045, brass)
    k.ball(tail[4]!, 0.09, brassDark)
    const swing = wave(p, 8, 0.3)
    const face = (swing * 0.6 - p.strike * 50 + p.wind * 14 - p.cast * 66 + p.sad * 8 - p.sleep * 16 - p.rest * 12 - over * 4) * (k.skin ? 0.3 : 1)
    k.at({ pos: tip, rot: [face, 0, swing + p.joy * 16], scale: 1.12 }, () => snuffer(k, p, 0.5 + wave(p, 0.4) + p.cast))
    if (k.skin) for (const [i, long] of [[1, 0.2], [2, 0.36], [3, 0.26]] as V2[]) drip(k, [tail[i]![0] + 0.08, tail[i]![1] - 0.06, tail[i]![2]], long * (1 - p.sleep * 0.8 - p.rest * 0.8))
    else if (!p.sad && !p.special) smokeCurl(k, p, p.cast * (1 - p.joy) ? [0, 1.62, 0.04] : [tip[0], tip[1] - 0.56, tip[2] - 0.3], 0.86, 0.09 + p.cast * 0.12)
    if (p.cast && !p.joy) for (const [x, y, z] of [[0.34, 2.2, 0.1], [-0.3, 2.36, 0.2], [0.12, 2.56, 0.3]] as V3[]) k.ball([x, y, z], 0.045, spark)
    if (p.special) k.at({ pos: [0, 0, 1.0] }, () => candle(k, p, over))
    if (done) smokeMoon(k, done)
  },
}

// Three thin tails. Side is -1, 0 or 1, spread to face both views
const spread = (side: number, out: number, y: number, z: number): V3 => [side * out * 0.83, y, z - side * out * 0.56]
const BRANCH = {
  idle: (s: number, mid = 1 - Math.abs(s)): V3[] => [[0, 1.12, -0.7], spread(s, 0.14, 1.1, -1.08), spread(s, 0.5, 1.42, -1.42), spread(s, 0.62, 2.0 + mid * 0.2, -1.5), spread(s || -0.16, 0.56, 2.52 + mid * 0.44 - s * 0.1, -1.46), spread(s || 0.26, 0.92, 2.72 + mid * 0.5 - s * 0.1, -1.46)],
  wind: (s: number): V3[] => [[0, 1.08, -0.7], spread(s, 0.14, 0.98, -1.1), spread(s, 0.42, 1.14, -1.5), spread(s, 0.52, 1.6, -1.76), spread(s, 0.5, 2.08, -1.72), spread(s, 0.6, 2.2, -1.98)],
  strike: (s: number, mid = 1 - Math.abs(s)): V3[] => [[0, 1.16, -0.7], [s * 0.5, 1.6, -0.96], [s * 1.0, 2.06 + mid * 0.6, -0.56], [s * 1.1, 2.34 + mid * 0.5, 0.2], [s * 0.9, 2.2 + mid * 0.44, 0.92], [s * 0.7, 1.94 + mid * 0.24, 1.42]],
  sad: (s: number): V3[] => [[0, 1.04, -0.7], spread(s, 0.2, 0.8, -1.08), spread(s, 0.44, 0.46, -1.28), spread(s, 0.58, 0.36, -1.5), spread(s, 0.62, 0.56, -1.64), spread(s, 0.64, 0.74, -1.84)],
  sleep: (s: number): V3[] => [[0, 0.42, -0.74], [0.4 + s * 0.1, 0.24, -1.04], [0.86 + s * 0.14, 0.2, -0.72 + s * 0.1], [1.0 + s * 0.12, 0.26, -0.06 - s * 0.3], [0.9 + s * 0.12, 0.56, 0.6 - s * 0.6], [0.56 + s * 0.44, 0.84, 1.2 - s * 0.66]],
  rest: (s: number): V3[] => [[0, 0.42, -0.74], [0.34 + s * 0.1, 0.22, -0.96], [0.76 + s * 0.12, 0.24, -0.7 + s * 0.1], [0.98 + s * 0.14, 0.44, -0.2 - s * 0.26], [1.0 + s * 0.16, 0.7, 0.2 - s * 0.5], [0.96 + s * 0.26, 0.8, 0.46 - s * 0.56]],
  fan: (s: number, mid = 1 - Math.abs(s)): V3[] => [[0, 1.12, -0.7], spread(s, 0.3, 1.26, -1.06), spread(s, 0.86, 1.64 + mid * 0.16, -1.2), spread(s, 1.06, 2.26 + mid * 0.2, -1.24), spread(s || -0.1, 0.94, 2.86 + mid * 0.2, -1.24), spread(s || 0.16, 1.24, 3.1 + mid * 0.2, -1.24)],
}

const dusk = paint('#9d92bd', { shade: '#2f2560', contrast: 1.2 })
const duskPale = paint('#cdc5de', { shade: '#4a3d80' })
const plume = paint('#9d92bd', { shade: '#2f2560', contrast: 1.2 }, ([, y]) => (y > 0.5 ? duskPale : null))
const longBib = paint(soot, {}, ([x, y, z]) => (z > -0.1 && y > -0.5 - drips(x * 1.1) * 1.2 && Math.abs(x) < 0.8 ? wax : null))
const greave = paint(soot, {}, ([, y]) => (y > 0.1 ? char : null))
const longEar = paint(soot, {}, ([x, y, z]) => (y > 0.5 ? char : y > 0.42 || (y > 0.32 && y < 0.37) ? ember : z > 0 && Math.abs(x) < 0.12 - y * 0.14 && y > 0.02 ? wax : null))

// Where each wisp starts, how high and how long it trails
const WISPS: [number, number, number][] = [[0.22, 0.38, 0.7], [-0.02, 0.24, 0.9], [-0.26, 0.08, 0.86], [-0.46, -0.04, 0.6]]

// Smoke it kept, worn over the shoulders
function mantle(k: Rig, p: Pose, y: number, open: number) {
  for (const side of [-1, 1]) {
    k.soft(0.1, () => {
      for (const [i, [x, up, z, r]] of ([[0.16, 0.34, 0.5, 0.2], [0.32, 0.2, 0.34, 0.24], [0.34, 0.06, 0.06, 0.24], [0.16, 0.36, 0.14, 0.25], [0.2, 0.24, -0.2, 0.22]] as const).entries()) {
        k.ball([x * side, y + up + wave(p, 0.025, i * 0.13 + side * 0.1), z], r * (1 + open * 0.1 + wave(p, 0.05, i * 0.17)), i % 2 ? dusk : duskPale)
      }
      for (const [i, [z, up, long]] of WISPS.entries()) {
        const flow = wave(p, 0.07, i * 0.2 + side * 0.08)
        const wide = spread(side, 1.56 - i * 0.1, y + 1.5 - i * 0.4 + flow, -0.5 - i * 0.08)
        const root: V3 = [0.24 * side, y + up, z]
        const bend = toward([0.5 * side, y + up + 0.04 + flow * 0.4, z - long * 0.5], spread(side, 0.9, y + 0.8 - i * 0.18, -0.3 - i * 0.08), open)
        const tip = toward([0.44 * side, y + up + 0.42 - p.sleep * 0.34 + flow, z - long * 0.96], wide, open)
        k.limb(root, bend, 0.2, 0.17 + open * 0.13, dusk)
        k.limb(bend, tip, 0.17 + open * 0.13, 0.05 + open * 0.07, plume)
        k.limb(tip, [tip[0] * 0.94, tip[1] + 0.2 - p.sleep * 0.12, tip[2] + 0.12], 0.05 + open * 0.06, 0.015, duskPale)
      }
    })
    for (const [i, [x, up, z]] of ([[0.52, 0.42, 0.1], [0.58, 0.3, -0.3], [0.5, 0.5, -0.66], [0.3, 0.62, 0]] as V3[]).entries()) {
      k.ball([x * side, y + up + wave(p, 0.05, i * 0.25), z], 0.045 + Math.max(0, wave(p, 0.025, i * 0.3 + side * 0.2)), i % 2 ? spark : ember)
    }
    // Sparks on both faces of the open cloak
    if (open > 0.5) for (const face of [-1, 1]) for (const [i, [out, up]] of ([[0.62, 0.5], [0.96, 0.62], [1.2, 1.0], [0.86, 0.9], [1.42, 1.3]] as V2[]).entries()) {
      const [x, high, z] = spread(side, out, y + up, -0.4)
      k.ball([x + face * 0.17, high, z + face * 0.25], i % 2 ? 0.05 : 0.065, i % 2 ? ember : spark)
    }
  }
}

// Grown fox, three snuffers and a cloak of smoke
const vixtinguish: Creature = {
  id: 'vixtinguish', size: 0.96, head: { at: [0, 1.98, 1.02], r: 0.72 },
  build(k, p) {
    const swell = Math.max(0, p.special * 2 - 1)
    const hush = 1 - Math.abs(p.special * 2 - 1)
    const lie = p.sleep
    const low = lie * 0.68 + p.wind * 0.12 + hush * 0.12 - swell * 0.06
    const rump = lie * 0.7 + p.rest * 0.62
    k.soft(0.14, () => {
      k.ball([0, 1.16 - low, 0.32], [0.31, 0.42, 0.38], longBib)
      k.ball([0, 1.16 - mix(low, rump, 0.6), -0.16], [0.24, 0.27, 0.5], fur)
      k.ball([0, 1.1 - rump, -0.56], [0.28, 0.3, 0.32], fur)
      k.limb([0, 1.34 - low, 0.44], [0, 1.68 - low * 1.2 + swell * 0.1, 0.88], 0.24, 0.19, fur)
    })
    k.both((side) => {
      const paw = side === 1 ? 0.1 + p.wind * 0.24 + p.joy * 0.2 + hush * 0.1 - (p.strike + lie + p.rest) * 0.1 : 0
      const go = p.strike * 0.3 + lie * 0.6 + paw * 0.7
      const knee: V3 = [0.2, Math.max(0.16, 0.58 + paw * 0.8 - low), 0.44 + go * 0.8]
      k.soft(0.04, () => {
        k.limb([0.19, 1.04 - low, 0.38], knee, 0.15, 0.09, fur)
        k.limb(knee, [0.2, 0.14 + paw, 0.44 + go], 0.085, 0.06, greave)
      })
      k.ring([0.2, 0.21 + paw, 0.44 + go], 0.08, 0.032, brass)
      k.ball([0.2, 0.07 + paw, 0.5 + go], [0.1, 0.07, 0.15], char)
      const tuck = lie * 0.7 + p.rest * 0.62 - p.strike * 0.18
      const hock: V3 = [0.24, 0.42 - rump * 0.4, -0.8 + tuck * 0.6]
      k.soft(0.05, () => {
        k.limb([0.2, 1.02 - rump, -0.56], [0.26, 0.66 - rump * 0.6, -0.42 + tuck * 0.4], 0.21, 0.11, fur)
        k.limb([0.26, 0.66 - rump * 0.6, -0.42 + tuck * 0.4], hock, 0.1, 0.07, greave)
        k.limb(hock, [0.24, 0.12, -0.72 + tuck], 0.07, 0.06, char)
      })
      k.ball([0.24, 0.07, -0.66 + tuck], [0.1, 0.07, 0.15], char)
    })
    mantle(k, p, 1.24 - mix(low, rump, 0.3), Math.max(p.cast * 0.7 * (1 - p.joy), swell) + p.strike * 0.2)
    const flat = p.hurt * 30 + p.sad * 38 + lie * 16 + p.strike * 22 + hush * 16
    k.at({ pos: [0, 1.8 - low * 1.3 + swell * 0.12, 0.98], rot: [p.strike * 8 - p.wind * 4 + wave(p, 1.4) + hush * 10 - swell * 8, p.view === 'front' ? 8 : -16, 4], scale: 1.16 }, () => {
      k.soft(0.09, () => {
        k.ball([0, 0.08, 0], [0.37, 0.32, 0.34], foxFace)
        k.limb([0, -0.04, 0.2], [0, -0.13, 0.58], 0.16, 0.065, wax)
      })
      k.ball([0, -0.085, 0.65], [0.065, 0.05, 0.045], char)
      k.both((side) => {
        for (const [y, out, drop] of [[0.0, 0.62, -0.02], [-0.12, 0.52, -0.28]] as const) k.cone([0.26, y, 0.02], [out, drop, -0.16], 0.13, wax)
        k.at({ pos: [0.23, 0.29, -0.06], rot: [-26 - flat * 0.6, 26, -26 - flat + wave(p, 3, 0.15 + side * 0.05)] }, () => {
          k.plate([[-0.18, -0.08], [-0.17, 0.24], [0.04, 0.72], [0.14, 0.28], [0.17, -0.08]], 0.06, longEar, { round: 0.035 })
          if (k.skin && flat < 30) candleFlame(k, p, [0.04, 0.8, 0], 0.62)
        })
        k.eye([0.185, 0.1, 0.31], [0.55, 0.05, 1], [0.135, 0.135], { style: 'sly', iris: '#ffb02e', tilt: -6 })
      })
      k.line([[-0.08, -0.17, 0.54], [0, -0.21, 0.56], [0.12, -0.16, 0.46], [0.2, -0.06, 0.38]], INK)
      k.wear([0, 0.1, 0], 0.38)
    })
    for (const side of [-1, 0, 1]) {
      const lag = wave(p, 0.04, 0.2 + side * 0.12)
      const tail = reshape(BRANCH.idle(side).map(([x, y, z], i): V3 => [x + lag * i * 0.3, y + lag * 0.3 * i * Math.abs(side), z]), [BRANCH.wind(side), Math.max(p.wind, hush)], [BRANCH.strike(side), p.strike], [BRANCH.fan(side), Math.max(p.cast * 0.6 * (1 - p.joy), swell)], [BRANCH.sad(side), p.sad], [BRANCH.sleep(side), p.sleep], [BRANCH.rest(side), p.rest])
      k.soft(0.05, () => k.tube(tail.slice(0, 4), 0.12, 0.085, fur))
      k.limb(tail[3]!, tail[4]!, 0.08, 0.05, char)
      k.limb(tail[4]!, tail[5]!, 0.042, 0.042, brass)
      k.ball(tail[4]!, 0.08, brassDark)
      if (k.skin) for (const [i, long] of [[2, 0.22], [3, 0.3]] as V2[]) drip(k, tail[i]!, long * (1 - p.sleep * 0.8 - p.rest * 0.8))
      const swing = wave(p, 8, 0.3 + side * 0.15)
      k.at({ pos: tail[5]!, rot: [(swing * 0.5 - p.strike * 46 + p.wind * 14 - swell * 40) * (k.skin ? 0.3 : 1), 0, swing + side * swell * 20 + p.joy * 14] }, () => snuffer(k, p, 0.4 + wave(p, 0.4, side * 0.2) + swell))
    }
  },
}

const starOf = (count: number, inner: number, long = 1): V2[] => Array.from({ length: count * 2 }, (_, i): V2 => {
  const reach = i % 2 ? inner : i % 4 ? long : 1
  return [Math.sin((i * Math.PI) / count) * reach, Math.cos((i * Math.PI) / count) * reach]
})

const cancelLean = (k: Rig, p: Pose, build: () => void) => {
  const { lean, roll } = posture(p)
  k.at({ rot: [p.wind * 9 + p.hurt * 14 - p.strike * 16 - lean, 0, -roll] }, build)
}

const cold = { shade: '#4468c8', contrast: 1.15 }
const snow = paint('#f1f5fb', cold)
const iceDeep = paint('#3f9fc4', { gloss: 0.4, shade: '#23407e' })
const iceTip = paint('#e2f9ff', { gloss: 0.5 })
const floeIce = paint('#7fd3e6', { gloss: 0.45, shade: '#2f6fb0', contrast: 1.1 }, ([x, y, z]) => (z > 0.03 + Math.sin(x * 7 + y * 5) * 0.03 ? iceDeep : null))
const crystal = paint('#8fdcee', { gloss: 0.55, contrast: 1.15, shade: '#2f6fb0' }, ([, y]) => (y > 0.62 ? iceTip : null))
const FLOE: V2[] = [[-0.52, -0.7], [0.06, -0.92], [0.54, -0.68], [0.68, 0.02], [0.5, 0.72], [-0.06, 0.98], [-0.58, 0.74], [-0.76, 0]]
const sized = (points: V2[], by: number): V2[] => points.map(([x, y]) => [x * by, y * by])

const coral = paint('#ff7f7a', { shade: '#8a2f60', gloss: 0.2 })
const seafoam = paint('#fffaf0', { shade: '#5aa8b8' })
// A shard of ice, or a branch of coral on the Soulbound look
function shard(k: Rig, from: V3, to: V3, radius: number) {
  if (!k.skin) return k.cone(from, to, radius, crystal)
  const tall = to[1] - from[1]
  const fork = toward(from, to, 0.45)
  const twigs: [V3, V3][] = [[fork, to], [fork, [fork[0] + tall * 0.26, fork[1] + tall * 0.3, fork[2] + tall * 0.12]], [toward(from, to, 0.68), [fork[0] - tall * 0.24, fork[1] + tall * 0.42, fork[2] - tall * 0.08]]]
  k.soft(0.05, () => {
    k.limb(from, fork, radius * 0.62, radius * 0.5, coral)
    for (const [start, end] of twigs) k.limb(start, end, radius * 0.48, radius * 0.38, coral)
  })
  for (const [, end] of twigs) k.ball([end[0], end[1] + radius * 0.2, end[2]], radius * 0.34, seafoam)
}
const starfish = paint('#a86ae0', { shade: '#4a2a80' }, ([x, y]) => (Math.hypot(x, y) < 0.05 ? seafoam : null))
const STARFISH = sized(starOf(5, 0.46), 0.17)
function shore(k: Rig, p: Pose, outline: V2[]) {
  for (const [i, [x, z]] of outline.entries()) k.ball([x * 0.95, 0.12 + wave(p, 0.02, i * 0.15), z * 0.9], [0.13, 0.07, 0.1], seafoam)
  const [[ax, az], [bx, bz]] = [outline[4]!, outline[5]!]
  k.at({ pos: [(ax + bx) / 2, 0.23, (az + bz) / 2], rot: [0, (Math.atan2(bz - az, ax - bx) * 180) / Math.PI, 0] }, () => k.plate(STARFISH, 0.07, starfish, { pos: [0, 0, 0.02], round: 0.03 }))
}

// Its top is at height 0.34
function floe(k: Rig, outline: V2[]) {
  k.plate(sized(outline, 0.84), 0.06, iceDeep, { pos: [0, 0.06, 0], rot: [90, 0, 0], round: 0.05 })
  k.plate(outline, 0.14, floeIce, { pos: [0, 0.18, 0], rot: [90, 0, 0], round: 0.05 })
  k.plate(sized(outline, 0.9), 0.03, snow, { pos: [0, 0.3, 0], rot: [90, 0, 0], round: 0.04 })
}

const downGrey = '#b3a8ba'
const navy = '#2c2d55'
const fluffy = { shade: '#4b3d8c', contrast: 1.05 }
const persimmon = paint('#f77f3c', { gloss: 0.25 })
const beakDark = paint('#3a3558', { gloss: 0.35 })
const face = paint('#fdf9f0', { shade: '#7f7fc0' })
const downPale = paint('#f3ede8', { shade: '#7a6cb8' })
const downFlat = paint(downGrey, fluffy)
const chickCap = paint(navy, { gloss: 0.15 })
const chickDown = paint(downGrey, fluffy, ([x, y, z]) => (z > 0.1 && Math.hypot(x / 0.7, (y + 0.1) / 0.84) < 1 + Math.sin(Math.atan2(x, y) * 11) * 0.07 ? downPale : null))
const chickHead = paint(navy, { gloss: 0.15 }, ([x, y, z]) => (z > 0 && Math.hypot((Math.abs(x) - 0.4) / 0.48, (y + 0.08) / 0.6) < 1 ? face : null))
const flipper = paint('#85799a', { shade: '#2f2768' }, ([, y]) => (y < -0.42 ? chickCap : null))
const blushPink = paint('#f59d92')
const PADDLE: V2[] = [[-0.12, 0.06], [-0.19, -0.18], [-0.15, -0.46], [0, -0.6], [0.13, -0.44], [0.17, -0.16], [0.1, 0.06]]

interface Perch { flap: number; bow: number; sink: number; hold?: number }
// Pear of down with a face. Stands on 0
function chick(k: Rig, p: Pose, { flap, bow, sink, hold = 0 }: Perch, wear: boolean) {
  k.soft(0.1, () => {
    k.ball([0, 0.46 - sink * 0.12, 0], [0.52 + sink * 0.05, 0.44 - sink * 0.08, 0.48 + sink * 0.05], chickDown)
    k.ball([0, 0.8 - sink * 0.28, 0.02], [0.3, 0.24, 0.29], downFlat)
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.5) / 11) * TAU
      k.cone([Math.sin(a) * 0.36, 0.3, Math.cos(a) * 0.34], [Math.sin(a) * (0.56 + sink * 0.06), 0.06, Math.cos(a) * (0.52 + sink * 0.06)], 0.17, downFlat)
    }
  })
  k.cone([0, 0.24, -0.4], [0, 0.2, -0.74], 0.16, downFlat)
  k.both((side) => {
    const out = 26 + flap + wave(p, 5, side * 0.1)
    if (side === -1 && hold) k.plate(PADDLE, 0.09, flipper, { pos: [0.32, 0.8 - sink * 0.26, 0.12], rot: [-58 * hold + wave(p, 2), 24, 20], round: 0.045 })
    else k.plate(PADDLE, 0.09, flipper, { pos: [0.31, 0.82 - sink * 0.26, 0.02], rot: [0, 74, out], round: 0.045 })
  })
  k.at({ pos: [0, 0.98 - sink * 0.36, 0.06], rot: [bow, p.view === 'front' ? 6 : -12, wave(p, 2, 0.2)] }, () => {
    k.ball([0, 0.17, 0], [0.47, 0.42, 0.43], chickHead)
    k.soft(0.03, () => {
      k.cone([0, 0.1, 0.36], [0, 0.03, 0.62], 0.09, beakDark)
      k.cone([0, 0.04, 0.36], [0, -0.03, 0.55], 0.07, persimmon)
    })
    k.both(() => {
      k.eye([0.2, 0.18, 0.375], [0.45, 0.05, 1], [0.105, 0.13], { style: 'dot', dark: '#231c42' })
      k.ball([0.33, 0.04, 0.25], [0.07, 0.04, 0.05], blushPink, [0, 40, 0])
      if (!p.blink) k.line([[0.08, 0.35 + p.sad * 0.05, 0.4], [0.17, 0.39, 0.38], [0.29, 0.39 - p.sad * 0.07, 0.3]], INK, [0.5, 0.2, 1])
    })
    k.soft(0.03, () => { for (const [x, tall] of [[-0.05, 0.12], [0.04, 0.18]] as V2[]) k.cone([x, 0.53, -0.04], [x * 2.4 + wave(p, 0.02, 0.2), 0.57 + tall, -0.13], 0.06, chickCap) })
    if (wear) k.wear([0, 0.18, 0], [0.47, 0.46, 0.43])
  })
}

function webbed(k: Rig, [x, y, z]: V3, toe = 0) {
  k.at({ pos: [x, y, z], rot: [toe, 0, 0] }, () => { for (const turn of [-26, 0, 26]) k.limb([0, 0.04, 0], [Math.sin(turn / 57.3) * 0.2, 0.03, Math.cos(turn / 57.3) * 0.2], 0.065, 0.045, persimmon) })
}

// Penguin chick that will not leave its ice
const floeling: Creature = {
  id: 'floeling', size: 0.84, gait: 'drift', head: { at: [0.1, 1.48, 0.12], r: 0.64 },
  build(k, p) {
    const push = 1 - Math.abs(p.special * 2 - 1)
    const ride = Math.max(0, p.special * 2 - 1)
    const seat = Math.min(1, p.sleep + p.rest)
    const sink = Math.min(1, seat + p.sad * 0.4 + p.wind * 0.35)
    const aboard = Math.min(1, seat + ride + p.joy + p.strike)
    const stride = p.walk * Math.cos(p.t * TAU) * 0.36
    const raised = p.walk * Math.max(0, -Math.sin(p.t * TAU)) * 0.26
    const nose = wave(p, 2) - p.wind * 8 - p.strike * 26 - ride * 16 + push * 4
    cancelLean(k, p, () => k.at({ pos: [0, p.strike * 0.12 + ride * 0.16, p.strike * 0.3 - p.wind * 0.12], rot: [nose, 0, wave(p, 1.6, 0.25)] }, () => {
      floe(k, FLOE)
      if (k.skin) shore(k, p, FLOE)
      const grown = 1 + p.cast * 0.5 - p.sad * 0.4
      shard(k, [-0.32, 0.24, 0.64], [-0.42, 1.04 * grown, 0.8], 0.19)
      shard(k, [-0.14, 0.24, 0.8], [-0.12, 0.66 * grown, 0.92], 0.13)
      shard(k, [-0.54, 0.24, 0.46], [-0.68, 0.6 * grown, 0.5], 0.11)
      if (p.cast * (1 - p.joy) > 0.5) for (const [x, z, tall] of [[0.56, 0.3, 1.0], [0.3, 0.72, 0.8], [0.6, -0.3, 1.1], [0.16, -0.8, 1.05], [-0.36, -0.68, 1.15], [-0.66, -0.1, 1.0]] as V3[]) shard(k, [x, 0.2, z], [x * 1.24, tall, z * 1.24], 0.15)
    }))
    const hop = p.joy * 0.3
    const lie = ride * 66
    k.at({ pos: [0.08, 0.32 + hop + ride * 0.34, -ride * 0.62 - p.strike * 0.1], rot: [push * 14 + lie - p.strike * 6, 0, -wave(p, 1.6, 0.25)] }, () => {
      const flap = p.joy * 96 + p.cast * 40 * (1 - p.joy) + p.hurt * 60 + push * 34 + ride * 58 + p.strike * 50 - p.sad * 10
      chick(k, p, { flap, bow: p.strike * 10 + p.sleep * 14 - lie * 0.86 - push * 10, sink, hold: Math.max(0, 1 - aboard - p.hurt - p.cast - p.sad - p.wind * 0.4) }, true)
      const out = seat * 0.46
      webbed(k, [-0.18, 0.02 + seat * 0.08, 0.2 + out], -seat * 46)
      if (aboard > 0.5) webbed(k, [0.18, 0.02 + seat * 0.08, 0.2 + out], -seat * 46)
    })
    if (aboard < 0.5) {
      const foot: V3 = [0.86, 0.02 + raised, -0.08 + stride - push * 0.66 - p.wind * 0.3]
      const knee: V3 = [0.6, 0.5 + raised * 0.4, foot[2] * 0.4 - 0.02]
      k.limb([0.36, 0.62, -0.04 - push * 0.1], knee, 0.2, 0.13, downFlat)
      k.limb(knee, [0.82, 0.1 + raised, foot[2] - 0.04], 0.075, 0.06, persimmon)
      webbed(k, foot, raised * 90 + push * 26)
    }
    if (ride) k.soft(0.08, () => { for (const [x, y, z, r] of [[-0.34, 0.16, -0.96, 0.24], [0.34, 0.2, -1.0, 0.26], [0, 0.4, -1.2, 0.24], [0.5, 0.56, -1.36, 0.17], [-0.4, 0.62, -1.3, 0.16], [0.1, 0.78, -1.46, 0.14]] as const) k.ball([x, y, z], r, snow) })
    if (ride) for (const [x, y, z, r] of [[0.2, 1.1, -1.5, 0.08], [0.62, 0.92, -1.3, 0.06], [-0.34, 1.04, -1.3, 0.06]] as const) k.ball([x, y, z], r, snow)
  },
}

const navyBack = paint(navy, { gloss: 0.2 }, ([x, y, z]) => (z > 0 && Math.abs(x) < 0.62 ? (y > 0.5 + Math.abs(x) * 0.3 ? sunrise : y > 0.3 ? sunPale : face) : null))
const sunrise = paint('#f7b23c', { gloss: 0.2 })
const sunPale = paint('#fbdf96')
const crowned = paint(navy, { gloss: 0.3 }, ([x, y, z]) => (Math.hypot((z - 0.06) / 0.4, (y + 0.3 + z * 0.3) / 0.44) < 1 && Math.abs(x) > 0.5 ? sunrise : null))
const icicle = paint('#59b4da', { gloss: 0.5, contrast: 1.2, shade: '#2b4a98' }, ([, y]) => (y > 0.76 ? iceTip : null))
const icicleDeep = paint('#4093c6', { gloss: 0.45, contrast: 1.15, shade: '#28408c' }, ([, y]) => (y > 0.8 ? iceTip : null))
const icicleShort = paint('#a5e4f2', { gloss: 0.55, contrast: 1.2, shade: '#2f6fb0' }, ([, y]) => (y > 0.66 ? iceTip : null))
const LONG_FLOE: V2[] = [[-0.5, -1.86], [0.24, -1.96], [0.72, -1.5], [0.94, -0.5], [0.9, 0.42], [0.46, 0.98], [-0.3, 1.06], [-0.84, 0.6], [-0.98, -0.4], [-0.82, -1.32]]
const ringed = (angle: number, out: number, y: number, deep = 0.92): V3 => [Math.sin(angle * TAU / 360) * out, y, Math.cos(angle * TAU / 360) * out * deep]

// Two tiers of icicles that part in front
function cloak(k: Rig, p: Pose, open: number, sink: number) {
  const top = 2.2 - sink * 0.3
  const hem = (i: number) => 0.44 + (i % 3) * 0.13 - sink * 0.06
  for (let i = 0; i < 17; i++) {
    const angle = 68 + (i * 224) / 16
    const flow = wave(p, 1.2, i * 0.12)
    k.limb(ringed(angle, 0.38, top), ringed(angle + flow, 0.96 + sink * 0.08, hem(i)), 0.17, 0.03, i % 2 ? icicle : icicleDeep)
    if (k.skin) k.ball(ringed(angle + flow, 0.97 + sink * 0.08, hem(i)), 0.06, seafoam)
    if (i % 2) k.limb(ringed(angle, 0.46, top - 0.1), ringed(angle - flow, 0.86 + sink * 0.06, 1.12 - sink * 0.16 + (i % 4) * 0.07), 0.17, 0.03, icicleShort)
  }
  k.both((side) => {
    k.limb([0.3, top - 0.14, 0.2], toward([0.42, 1.3 - sink * 0.2, 0.3], [1.24, top + 0.08, 0.4], open), 0.14, 0.07, chickCap)
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      const flow = wave(p, 0.02, i * 0.14 + side * 0.1)
      const arch = Math.sin(t * 2.5) * 0.34
      const from = toward(ringed(62 - t * 36, 0.42, top - t * 0.06), [0.36 + t * 1.0, top + 0.02 + arch, 0.14 + t * 0.1], open)
      const to = toward(ringed(64 - t * 38, 0.96 + sink * 0.08, hem(i + 1)), [0.54 + t * 1.08, 0.72 + t * 0.62 + (i % 2) * 0.16, 0.2 + t * 0.14], open)
      k.limb(from, [to[0] + flow, to[1], to[2]], 0.16 - t * 0.02, 0.03, i % 2 ? icicleDeep : icicle)
      if (i % 2) k.limb([from[0], from[1] - 0.04, from[2] + 0.05], toward(from, [to[0], to[1], to[2] + 0.1], 0.56), 0.15, 0.03, icicleShort)
      if (k.skin) k.ball([to[0] + flow, to[1], to[2]], 0.06, seafoam)
      k.ball([from[0], from[1] + 0.06, from[2]], [0.17, 0.12, 0.17], snow)
    }
  })
  k.soft(0.1, () => {
    for (let i = 0; i < 12; i++) k.ball(ringed(i * 30 + 15, 0.35, top + 0.16 - Math.cos(((i * 30 + 15) * TAU) / 360) * 0.1), [0.18, 0.15, 0.18], snow)
  })
}

const scallop = paint('#ff9a86', { shade: '#a0405a' }, ([x, y]) => (Math.sin(Math.atan2(x, y + 0.14) * 9) > 0.55 ? seafoam : null))
const SHELL: V2[] = [[-0.05, -0.14], [-0.17, 0], [-0.14, 0.12], [0, 0.17], [0.14, 0.12], [0.17, 0], [0.05, -0.14]]

// Stately penguin under a cloak of icicles
const floemperor: Creature = {
  id: 'floemperor', size: 0.95, gait: 'drift', head: { at: [0, 2.72, 0.14], r: 0.66 },
  build(k, p) {
    const open = Math.max(p.cast * 0.9 * (1 - p.joy), p.joy * 0.62, p.strike * 0.55, p.hurt * 0.2, p.special === 1 ? 1 : p.special * 0.72)
    const sink = p.sleep + p.rest * 0.55 + p.sad * 0.3 + p.wind * 0.3
    cancelLean(k, p, () => k.at({ rot: [wave(p, 0.8), 0, wave(p, 0.8, 0.25)] }, () => {
      floe(k, LONG_FLOE)
      if (k.skin) shore(k, p, LONG_FLOE)
      // Room for one more
      k.ring([-0.04, 0.35, -1.4], 0.3, 0.1, snow)
      k.ball([-0.04, 0.33, -1.4], [0.26, 0.03, 0.26], iceTip)
      for (const [x, z, tall] of [[-0.72, 0.52, 0.5], [-0.84, 0.3, 0.38], [0.8, -0.86, 0.36], [0.72, -1.2, 0.56], [-0.7, -1.3, 0.4]] as V3[]) shard(k, [x, 0.24, z], [x * 1.12, 0.3 + tall * (1 + p.cast * 0.8), z * 1.08], 0.13)
    }))
    k.at({ pos: [0, 0.32, 0] }, () => {
      k.both(() => webbed(k, [0.2, 0.0, 0.44]))
      k.at({ pos: [0, -0.32, 0] }, () => {
        k.soft(0.12, () => {
          k.ball([0, 1.22 - sink * 0.14, 0.04], [0.56, 0.88 - sink * 0.12, 0.52], navyBack)
          k.limb([0, 1.9 - sink * 0.3, 0.04], [0, 2.4 - sink * 0.34, 0.08], 0.32, 0.24, chickCap)
        })
        cloak(k, p, open, Math.min(1, sink))
        if (k.skin) k.plate(SHELL, 0.08, scallop, { pos: [0, 2.2 - sink * 0.3, 0.56], rot: [-14, 0, 0], round: 0.03 })
        const small = p.special ? 0.54 + p.special * 0.12 : 0
        if (small) k.at({ pos: [p.special === 1 ? 0.06 : 0, 0.34, p.special === 1 ? 0.66 : 0.52], scale: small }, () => chick(k, p, { flap: p.special === 1 ? 70 : 0, bow: -8, sink: 0 }, false))
      })
    })
    k.at({ pos: [0, 2.6 - sink * 0.36, 0.1], rot: [wave(p, 1.4, 0.1) + p.strike * 10 + (p.special ? 16 : 0), p.view === 'front' ? 8 : -16, 0] }, () => {
      k.ball([0, 0.14, 0], [0.42, 0.4, 0.42], crowned)
      k.soft(0.04, () => {
        k.tube([[0, 0.12, 0.32], [0, 0.11, 0.64], [0, 0.0, 0.84]], 0.105, 0.03, beakDark)
        k.limb([0, 0.03, 0.36], [0, -0.01, 0.74], 0.085, 0.025, persimmon)
      })
      k.both(() => k.eye([0.22, 0.2, 0.335], [0.55, 0.05, 1], [0.115, 0.13], { style: p.special ? 'sleepy' : 'calm', iris: '#4fb8d8', tilt: -8 }))
      if (k.skin) k.plate(STARFISH, 0.08, starfish, { pos: [0.29, 0.37, 0.08], rot: [-42, 60, 10], round: 0.03 })
      k.wear([0, 0.11, 0], [0.42, 0.37, 0.42])
    })
  },
}

// Pushes a spot behind the body
const beyond = (p: Pose, [x, y, z]: V3, far: number): V3 => (p.view === 'front' ? [x - 0.56 * far, y, z - 0.83 * far] : [x + 0.56 * far, y, z + 0.83 * far])
const TWINKLE = starOf(4, 0.26, 0.72)
const flash = paint('#fff3c4', { glow: true })
const flare = paint('#c23238', { glow: true })
function twinkle(k: Rig, p: Pose, pos: V3, size: number, look: Material = spark) {
  k.at({ pos, rot: [0, facing(p), 0] }, () => k.plate(sized(TWINKLE, size), 0.03, look, { round: 0.012 }))
}

const lemon = '#f6c63a'
const hotSkin = { shade: '#8c2a4a', contrast: 1.05 }
const freckle = paint('#ea6a2e', hotSkin)
const cream = paint('#fff0c8', { shade: '#a0588a' })
const freckled = ([x, y, z]: V3) => [[0.1, 0.86, 0.2], [0.52, 0.7, -0.1], [0.34, 0.74, -0.52], [0.8, 0.36, 0.3], [0.82, 0.42, -0.4], [0.1, 0.9, -0.36]].some(([a, b, c]) => Math.hypot(Math.abs(x) - a!, y - b!, z - c!) < 0.17)
const gecko = paint(lemon, hotSkin, (u) => (u[1] < -0.3 ? cream : freckled(u) ? freckle : null))
const geckoFace = paint(lemon, hotSkin, ([x, y, z]) => (y < -0.22 + Math.abs(x) * 0.1 ? cream : z < 0.3 && freckled([x, y, z]) ? freckle : null))
const geckoFlat = paint(lemon, hotSkin)
const cord = paint('#c9a27c', { shade: '#4a2a4a' }, ([, y]) => ((y * 3) % 1 > 0.5 ? cordDark : null))
const cordDark = paint('#7d5560')
const gold = paint('#f2b23a', { gloss: 0.45, shade: '#7a2a4a' })
const label = paint('#fff4d6', { shade: '#8a5a9a' })
const teal = paint('#22a39a', { gloss: 0.15 })
const seal = paint('#22a39a', { gloss: 0.15 }, ([x, y, z]) => (Math.min(Math.hypot(x, y), Math.hypot(y, z)) < 0.42 ? label : null))
const hollow = paint(INK)
// Stripes wind around the tube, with a seal on the side
const wrapped = (color: string, stripe: Material) => paint(color, { gloss: 0.15, shade: '#4a1548' }, ([x, y, z]) => {
  const turn = Math.atan2(x, z) / TAU
  return (((y * 2.2 + turn * 2) % 1) + 1) % 1 < 0.34 ? stripe : null
})
const banger = wrapped('#d8344a', label)
const paperEdge = paint('#d8344a', { shade: '#4a1548' }, ([, y]) => (y > 0.24 ? gold : null))
const PLEAT: V2[] = [[-0.05, 0], [-0.13, 0.26], [-0.06, 0.32], [0, 0.25], [0.06, 0.32], [0.13, 0.26], [0.05, 0]]

// Twisted end of a paper wrapper, opening upwards
function twist(k: Rig, radius: number, flare: number, look: Material = paperEdge) {
  for (let i = 0; i < 8; i++) k.at({ rot: [0, i * 45, 0] }, () => k.plate(PLEAT, 0.035, look, { pos: [0, 0, radius], rot: [flare, 0, 0], round: 0.02 }))
}

function lit(k: Rig, p: Pose, pos: V3, size: number) {
  if (k.skin) for (const t of steps(5).slice(1)) {
    const a = (t + p.t / 5) * TAU
    const [x, y, z] = spread(1, Math.cos(a) * 0.34 * size, Math.sin(a) * 0.34 * size, 0)
    k.ball([pos[0] + x, pos[1] + y, pos[2] + z], 0.035, flash)
  }
  k.ball(pos, 0.07 * size, flash)
  twinkle(k, p, pos, 0.22 * size * (1 + wave(p, 0.18, 0.1) + wave({ ...p, t: p.t * 2 }, 0.14)))
}

const STREAMERS = ['#ff5f9e', '#ffe08a', '#5fe0e8'].map((color) => paint(color, { glow: true }))
function ribbons(k: Rig, p: Pose, from: number) {
  for (const [i, look] of STREAMERS.entries()) {
    k.at({ rot: [0, i * 120 + 30, 0] }, () => k.tube(steps(5).map((t): V3 => [Math.sin(t * 7 - p.t * TAU + i) * 0.08 * t, from + Math.sin(t * 2.8) * 0.16, 0.04 + t * 0.32]), 0.035, 0.022, look))
  }
}

// The tail, standing on its pinched end
function firework(k: Rig, p: Pose, glow: number) {
  k.at({ pos: [0, 0.16, 0], rot: [180, 0, 0] }, () => twist(k, 0.06, 30))
  k.ring([0, 0.16, 0], 0.1, 0.045, gold)
  k.soft(0.05, () => {
    k.limb([0, 0.18, 0], [0, 0.34, 0], 0.09, 0.22, banger)
    k.limb([0, 0.36, 0], [0, 0.86, 0], 0.235, 0.235, banger)
    k.limb([0, 0.88, 0], [0, 1.04, 0], 0.22, 0.09, banger)
  })
  k.both(() => k.ball([0.215, 0.6, 0], [0.05, 0.16, 0.16], seal))
  k.ball([0, 0.6, -0.215], [0.16, 0.16, 0.05], seal)
  k.ring([0, 1.06, 0], 0.1, 0.045, gold)
  k.at({ pos: [0, 1.06, 0] }, () => twist(k, 0.06, 26 + glow * 14 + wave(p, 5, 0.2)))
  if (glow) k.ball([0, 1.12, 0], 0.1 + glow * 0.05, spark)
  if (k.skin) ribbons(k, p, 1.04)
}

// Lizard still in its wrapper, fuse in the wrong place
const fizzard: Creature = {
  id: 'fizzard', size: 0.84, gait: 'hop', head: { at: [0, 1.12, 0.58], r: 0.58 },
  build(k, p) {
    const near = p.special > 0 && p.special < 1 ? 1 : 0
    const nearly = p.special === 1 ? 1 : 0
    const flatOut = Math.min(1, p.sleep + p.rest)
    const down = flatOut * 0.2 + p.wind * 0.12 + near * 0.06
    const puffed = 1 + near * 0.24 + nearly * 0.12
    k.at({ pos: [0, p.joy * 0.2 + nearly * 0.42, p.strike * 0.16] }, () => {
      k.soft(0.14, () => {
        k.ball([0, 0.52 - down, 0.12], [0.34 * puffed, 0.32 * puffed, 0.4], gecko)
        k.ball([0, 0.5 - down, -0.26], [0.32 * puffed, 0.3 * puffed, 0.36], gecko)
        k.limb([0, 0.62 - down, 0.26], [0, 0.82 - down, 0.46], 0.25, 0.24, geckoFlat)
      })
      k.both((side) => {
        for (const [z, reach] of [[0.3, p.strike * 0.34 + flatOut * 0.22 + nearly * 0.2], [-0.4, -p.strike * 0.2 - flatOut * 0.1 - nearly * 0.16]] as V2[]) {
          const wide = 0.52 + flatOut * 0.2 + nearly * 0.2 + near * 0.06
          const dab = (z > 0 && side === 1 ? p.wind * 0.12 : 0) + nearly * 0.12
          const knee: V3 = [wide - 0.06, 0.34 - down * 0.8 + dab, z + reach * 0.5]
          k.soft(0.04, () => {
            k.limb([0.24, 0.48 - down, z], knee, 0.14, 0.1, geckoFlat)
            k.limb(knee, [wide, 0.1 + dab, z + 0.06 + reach], 0.095, 0.075, geckoFlat)
          })
          for (const toe of [-0.13, 0, 0.13]) k.ball([wide + toe, 0.055 + dab, z + 0.18 - Math.abs(toe) * 0.3 + reach], [0.07, 0.055, 0.085], freckle)
        }
      })
      const asleep = p.sleep
      const root = toward([0, 0.62 - down, -0.94], [0.66, 0.24, -0.82], asleep)
      k.soft(0.05, () => k.tube([[0, 0.5 - down, -0.44], toward([0, 0.46 - down, -0.76], [0.26, 0.2, -0.84], asleep), root], 0.2, 0.1, geckoFlat))
      const tilt = mix(-30 + wave(p, 4, 0.15) - p.wind * 24 - p.strike * 62 + p.cast * 26 * (1 - p.joy) - p.sad * 58 - p.rest * 56 - near * 16 + nearly * 24, 88, asleep)
      k.at({ pos: root, rot: [tilt, asleep * 6, wave(p, 7, 0.25) + p.joy * 14], scale: 1 + near * 0.12 + nearly * 0.1 }, () => {
        firework(k, p, p.strike + p.cast * (1 - p.joy) + near * 0.4 + nearly)
        if (p.strike) for (const [x, y, r] of [[0, 1.36, 0.14], [0.1, 1.54, 0.1], [-0.08, 1.62, 0.07]] as V3[]) k.ball([x, y, 0], r, r > 0.12 ? spark : ember)
      })
      k.at({ pos: [0, 0.9 - down * 1.1, 0.5], rot: [p.strike * -4 - p.wind * 6 + wave(p, 1.8, 0.1) - nearly * 10, p.view === 'front' ? 6 : -14, wave(p, 2)] }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0.1, 0], [0.45 * puffed, 0.32, 0.38], geckoFace)
          k.ball([0, 0.0, 0.26], [0.36 * puffed, 0.21, 0.26], geckoFace)
          k.both(() => k.ball([0.27, 0.3, 0.12], 0.18, geckoFlat))
        })
        k.both(() => {
          k.eye([0.31, 0.33, 0.265], [0.5, 0.12, 1], nearly ? [0.17, 0.19] : [0.15, 0.17], { style: nearly ? 'hollow' : 'bold', iris: nearly ? '#fff3c4' : '#1f9c8f', look: p.sad ? [0, -0.4] : [-0.1, 0.3 + near * 0.4] })
          k.ball([0.1, 0.1, 0.5], [0.025, 0.02, 0.02], cordDark)
          k.ball([0.36, 0.0, 0.32], [0.07, 0.04, 0.05], freckle, [0, 40, 0])
        })
        if (nearly) k.ball([0, -0.06, 0.5], [0.1, 0.12, 0.05], hollow)
        else {
          k.line([[-0.32, 0.03 - p.sad * 0.1, 0.36], [-0.16, -0.05, 0.47], [0, -0.07, 0.51], [0.16, -0.05, 0.47], [0.32, 0.03 - p.sad * 0.1, 0.36]], INK)
          k.cone([0.15, -0.03, 0.47], [0.16, -0.15, 0.51], 0.055, label)
        }
        const burnt = 1 - near * 0.62 - nearly * 0.8
        const sway = wave(p, 0.06, 0.2)
        const fuse = [[0, 0.32, 0.16], [0, 0.54, 0.24], [0.05 + sway * 0.4, 0.74, 0.22], [0.02 + sway, 0.9, 0.36], [0.02 + sway * 1.4, 0.88, 0.56]].map(([x, y, z]): V3 => [x!, mix(0.32, y! - p.sad * (z! - 0.16) * 1.9, burnt), mix(0.16, z! + p.sad * (z! - 0.16) * 0.5, burnt)])
        k.tube(fuse, 0.05, 0.038, cord)
        const tip = fuse[4]!
        if (p.sad || p.hurt) smokeCurl(k, p, [tip[0], tip[1] + 0.02, tip[2] + p.sad * 0.1], 0.44 + p.sad * 0.3, 0.055)
        else if (asleep) k.ball(tip, 0.05, ember)
        else lit(k, p, tip, 1 + p.wind * 0.4 + p.joy * 0.7 + p.cast * 0.3 + near * 1.3)
        k.wear([0, 0.12, 0], [0.45, 0.34, 0.4])
      })
    })
    if (p.cast && !p.joy) for (const [x, y, z, size] of [[0, 2.1, -1.0, 0.26], [0.5, 1.9, -1.2, 0.18], [-0.4, 2.3, -0.8, 0.16], [0.2, 2.42, -1.3, 0.14]] as const) twinkle(k, p, [x, y, z], size, x ? ember : spark)
    if (p.joy) for (const [x, y, z, size] of [[0.5, 1.9, 0.5, 0.13], [-0.5, 1.8, 0.7, 0.13], [0.1, 2.12, 0.6, 0.1]] as const) twinkle(k, p, [x, y, z], size)
    if (nearly) for (const [size, look, far] of [[1.4, flash, 1.5], [1.16, ember, 1.44], [0.92, flare, 1.38]] as const) k.at({ pos: beyond(p, [0, 1.06, 0], far), rot: [0, facing(p), 0] }, () => k.plate(sized(starOf(9, 0.66, 0.8), size), 0.02, look))
  },
}

const saffron = '#f0a02c'
const stripedBack = paint(saffron, hotSkin, ([x, y, z]) => (y < -0.36 ? cream : y > -0.1 && Math.sin(z * 9 + Math.abs(x) * 5) > 0.72 ? crimson : null))
const crimson = paint('#c92f45', { shade: '#4a1548' })
const saffronFlat = paint(saffron, hotSkin)
const saffronFace = paint(saffron, hotSkin, ([x, y, z]) => (y < -0.2 + Math.abs(x) * 0.1 ? cream : y > 0.5 && z < 0.4 && Math.abs(x) < 0.2 ? crimson : null))
const matchTail = paint(saffron, hotSkin, ([, y]) => (y > 0.55 ? cordDark : y > 0.45 ? gold : null))

const ruff = paint('#d8344a', { shade: '#4a1548' }, ([, y]) => (y > 0.29 ? gold : null))

interface Rocket { lean: number; size: number; body: Material; nose: Material; bang: Material }
const violet = paint('#7a4fc0', { gloss: 0.15 })
const ROCKETS: Rocket[] = [
  { lean: -15, size: 0.96, body: wrapped('#22a39a', label), nose: crimson, bang: paint('#4fe0c4', { glow: true }) },
  { lean: 7, size: 1.14, body: wrapped('#7a4fc0', gold), nose: gold, bang: paint('#b88aff', { glow: true }) },
  { lean: 30, size: 1.44, body: wrapped('#f2b23a', label), nose: crimson, bang: spark },
  { lean: 55, size: 1.1, body: wrapped('#22a39a', gold), nose: violet, bang: paint('#ff8a4a', { glow: true }) },
  { lean: 78, size: 0.9, body: wrapped('#d8344a', label), nose: teal, bang: paint('#4fe0c4', { glow: true }) },
]

// Stick, wrapper and nose, pointing up
function rocket(k: Rig, { size, body, nose }: Rocket, glow: number) {
  k.limb([0, 0, 0], [0, 0.9, 0], 0.03, 0.03, label)
  k.at({ pos: [0, 0.6 - size * 0.14, 0], scale: size }, () => {
    k.limb([0, 0.16, 0], [0, 0.52, 0], 0.13, 0.13, body)
    k.ring([0, 0.07, 0], 0.1, 0.035, gold)
    if (k.skin) k.plate(sized(starOf(5, 0.44), 0.27), 0.08, nose, { pos: [0, 0.82, 0], round: 0.03 })
    else k.cone([0, 0.62, 0], [0, 0.94, 0], 0.165, nose)
    if (glow) k.cone([0, 0.04, 0], [0, -0.1 - glow * 0.3, 0], 0.1, glow > 0.6 ? spark : ember)
  })
}
function bang(k: Rig, p: Pose, pos: V3, size: number, look: Material) {
  for (const [r, far, color] of [[size, 0, look], [size * 0.56, -0.06, flash]] as const) k.at({ pos: beyond(p, pos, far), rot: [0, facing(p), 0] }, () => k.plate(sized(starOf(7, 0.5, 0.78), r), 0.02, color, { round: 0.012 }))
}

// Showman with a fan of rockets, the best one last
const finalizard: Creature = {
  id: 'finalizard', size: 0.97, head: { at: [0, 1.92, 1.0], r: 0.52 },
  build(k, p) {
    const aim = p.special > 0 && p.special < 1 ? 1 : 0
    const fired = p.special === 1 ? 1 : 0
    const lie = p.sleep
    const low = lie * 0.62 + p.wind * 0.12 + aim * 0.34 + fired * 0.2
    const rump = lie * 0.62 + p.rest * 0.46 + fired * 0.1
    k.soft(0.16, () => {
      k.ball([0, 1.0 - low, 0.34], [0.34, 0.37, 0.44], stripedBack)
      k.ball([0, 0.94 - mix(low, rump, 0.5), -0.2], [0.3, 0.31, 0.56], stripedBack)
      k.ball([0, 0.9 - rump, -0.74], [0.31, 0.3, 0.38], stripedBack)
      k.limb([0, 1.16 - low, 0.54], [0, 1.6 - low * 1.1, 0.86], 0.24, 0.19, saffronFlat)
    })
    k.both((side) => {
      const paw = side === 1 ? p.wind * 0.26 + p.joy * 0.3 : 0
      for (const [z, drop, reach] of [[0.42, low, p.strike * 0.3 + lie * 0.42 + paw * 0.6], [-0.66, rump, -p.strike * 0.2 + rump * 0.5]] as V3[]) {
        const lift = z > 0 ? paw : 0
        const wide = 0.56 + drop * 0.3
        const knee: V3 = [wide, Math.max(0.24, 0.62 - drop * 0.6) + lift, z + (z > 0 ? 0.06 : 0.14) + reach * 0.5]
        k.soft(0.06, () => {
          k.limb([0.24, 0.9 - drop, z], knee, 0.19, 0.12, saffronFlat)
          k.limb(knee, [wide, 0.12 + lift, z + reach], 0.115, 0.08, saffronFlat)
        })
        k.at({ pos: [wide, 0.34 + lift - Math.min(0.12, drop * 0.2), z + reach + 0.02], rot: [180, 0, 0], scale: [1, 0.62, 1] }, () => twist(k, 0.08, 20))
        for (const toe of [-0.14, 0, 0.14]) k.ball([wide + toe, 0.065 + lift, z + 0.17 - Math.abs(toe) * 0.3 + reach], [0.075, 0.065, 0.11], freckle)
      }
    })
    const sway = wave(p, 0.05, 0.2)
    const tail = reshape([[0, 0.92 - rump, -0.88], [0, 0.66 - rump * 0.6, -1.24], [sway * 0.6, 0.6 - rump * 0.4, -1.6], [sway, 0.86 - rump * 0.4, -1.86], [sway * 1.4, 1.2 - rump * 0.4, -1.8]] as V3[],
      [[[0, 0.92, -0.88], [0.42, 0.86, -1.3], [0.86, 1.06, -1.2], [0.92, 1.42, -0.86], [0.62, 1.5, -0.5]], aim],
      [[[0, 0.92, -0.88], [0, 0.72, -1.2], [0, 0.44, -1.5], [0, 0.18, -1.66], [0, 0.12, -1.84]], p.sad],
      [[[0, 0.3, -0.88], [0.44, 0.18, -1.12], [0.84, 0.16, -0.8], [0.96, 0.16, -0.3], [0.9, 0.18, 0.16]], lie])
    k.soft(0.05, () => {
      k.tube(tail.slice(0, 4), 0.26, 0.11, saffronFlat)
      k.limb(tail[3]!, tail[4]!, 0.11, 0.055, matchTail)
    })
    k.ball(tail[4]!, 0.075 + aim * 0.03 + p.joy * 0.02, p.sad ? cordDark : ember)
    if (k.skin) k.at({ pos: [tail[4]![0], tail[4]![1] - 0.96, tail[4]![2]], rot: [0, 0, 0] }, () => ribbons(k, p, 0.96))
    if (!p.sad) twinkle(k, p, tail[4]!, 0.14 + aim * 0.16 + wave(p, 0.03))

    const deck = 1.3 - mix(low, rump, 0.5)
    k.limb(spread(-1, 0.34, deck, -0.3), spread(1, 0.34, deck, -0.3), 0.17, 0.17, banger)
    for (const side of [-1, 1]) k.ring(spread(side, 0.38, deck, -0.3), 0.14, 0.05, gold, [0, 34, 90])
    const burst = p.cast * (1 - p.joy)
    for (const [i, item] of ROCKETS.entries()) {
      const shut = p.sad * 0.5 + lie * 0.45 + p.wind * 0.3
      const lean = mix(item.lean, 34 + (item.lean - 30) * 0.4, shut) + wave(p, 1.6, i * 0.12) - p.strike * 14
      const out = 0.12 + burst * 0.14 + p.strike * 0.16 + Math.abs(Math.sin(i * 2.1)) * 0.06 * aim
      k.at({ pos: spread(1, 0.14, deck, -0.36), rot: [-lie * 40 - p.sad * 20, 34, 0] }, () => k.at({ rot: [0, 0, -lean] }, () => {
        if (!fired) k.at({ pos: [0, out, (i % 2) * 0.1 - 0.05] }, () => rocket(k, item, Math.max(burst, p.strike * 0.8, aim * (0.5 + (i % 2) * 0.4), p.joy * 0.4)))
        else k.cone([0, 1.4, 0], [0, 0.3, 0], 0.1, i % 2 ? ember : spark)
      }))
      if (fired) {
        const turn = (lean * Math.PI) / 180
        const far = i === 2 ? 1.72 : 1.5
        bang(k, p, spread(1, 0.14 + Math.sin(turn) * far, deck + Math.cos(turn) * far, -0.36), i === 2 ? 0.62 : 0.48, item.bang)
      }
    }
    k.at({ pos: [0, 1.7 - low * 1.2, 0.92], rot: [p.strike * 6 - p.wind * 6 + wave(p, 1.5, 0.1) - fired * 12, p.view === 'front' ? 8 : -16, 0] }, () => {
      k.at({ pos: [0, -0.16, -0.12], rot: [-16, 0, 0], scale: [1.2, 1.12, 1.2] }, () => { for (let i = 0; i < 14; i++) k.at({ rot: [0, 0, i * 25.7] }, () => k.plate(PLEAT, 0.03, ruff, { pos: [0, 0.16 + p.joy * 0.03, 0], rot: [wave(p, 6, i / 14) + p.hurt * 30, i % 2 ? 24 : -24, 0], round: 0.018 })) })
      k.soft(0.1, () => {
        k.ball([0, 0.12, 0], [0.37, 0.3, 0.36], saffronFace)
        k.ball([0, 0.03, 0.34], [0.26, 0.17, 0.36], saffronFace)
        k.both(() => k.ball([0.24, 0.29, 0.1], [0.16, 0.16, 0.18], saffronFlat))
      })
      k.both(() => {
        k.eye([0.3, 0.31, 0.225], [0.6, 0.1, 1], [0.14, 0.14], { style: fired ? 'bold' : 'sly', iris: '#1f9c8f', tilt: -8, look: [0, 0.1] })
        k.ball([0.08, 0.13, 0.66], [0.025, 0.02, 0.02], cordDark)
      })
      k.line([[-0.27, 0.08 - p.sad * 0.1, 0.38], [-0.16, -0.02, 0.56], [0, -0.05, 0.64], [0.16, -0.02, 0.56], [0.27, 0.08 - p.sad * 0.1, 0.38]], INK)
      k.cone([0.14, 0.0, 0.56], [0.15, -0.12, 0.6], 0.05, label)
      const lag = wave(p, 0.05, 0.25)
      const fuse: V3[] = [[0, 0.38, 0.1], [0, 0.62, 0.06], [lag * 0.5, 0.78, -0.12], [lag, 0.8 - p.sad * 0.2, -0.36], [lag * 1.5, 0.96 - p.sad * 0.5, -0.5]]
      k.tube(fuse, 0.055, 0.035, cord)
      if (p.sad || p.hurt) smokeCurl(k, p, fuse[4]!, 0.4, 0.06)
      else if (!lie) lit(k, p, fuse[4]!, 0.86 + p.joy * 0.6 + p.wind * 0.4 + fired * 0.4)
      k.wear([0, 0.14, 0], [0.38, 0.34, 0.38])
    })
  },
}

const stoneShade = { shade: '#2a2358', gloss: 0.3, contrast: 1.15 }
const slateEdge = paint('#a9b4cc', { gloss: 0.4 })
const slateOf = (color: string) => paint(color, stoneShade, ([x, y]) => (y < -0.27 - 0.11 * (1 - Math.abs(x) / 0.17) + 0.06 ? slateEdge : null))
const SLATES = ['#6476a0', '#7a89b4', '#7a6a9e', '#566690'].map(slateOf)
const underSlate = paint('#3b3a5e')
const ridge = paint('#cf5f3c', { shade: '#4a1f50', contrast: 1.1 }, ([, y]) => (y > 0.82 ? ridgeLip : null))
const ridgeLip = paint('#eb8a5c', { shade: '#6a2f50' })
const peach = paint('#eeb088', { shade: '#7a3a6a' })
const oat = paint('#fae3c0', { shade: '#8a5a8a' })
const claw = paint('#f6ead6', { gloss: 0.3, shade: '#7a6a9a' })
const TILE: V2[] = [[-0.17, 0.08], [0.17, 0.08], [0.17, -0.2], [0, -0.34], [-0.17, -0.2]]

// Height and depth of the spine, from the crown to the tail tip
const STANDING: V2[] = [[1.8, 0.42], [1.7, 0.16], [1.42, -0.04], [1.08, -0.12], [0.76, -0.22], [0.52, -0.56], [0.36, -0.96], [0.28, -1.34], [0.36, -1.7]]
const GIRTH = [0.24, 0.3, 0.4, 0.46, 0.45, 0.36, 0.28, 0.2, 0.12]
const along = <T extends number | V2>(list: T[], t: number, blend: (a: T, b: T, f: number) => T): T => {
  const at = Math.min(list.length - 1.001, Math.max(0, t * (list.length - 1)))
  return blend(list[Math.floor(at)]!, list[Math.floor(at) + 1]!, at % 1)
}
interface Curl { amount: number; from: number; sweep: number; radius: number; height: number }
const spineAt = (t: number, { amount, from, sweep, radius, height }: Curl, wag: number): V2 => {
  const [y, z] = along<V2>(STANDING, t, (a, b, f) => [mix(a[0], b[0], f), mix(a[1], b[1], f)])
  const turn = ((from + t * sweep) * Math.PI) / 180
  return [mix(y + wag * t * t, height + Math.sin(turn) * radius, amount), mix(z, Math.cos(turn) * radius, amount)]
}
const ROWS = 14

// Stands on the spine at a row, facing out of the back
function onRow(k: Rig, curl: Curl, wag: number, row: number, build: (girth: number, t: number) => void) {
  const t = (row + 0.4) / ROWS
  const [[y, z], [ay, az], [by, bz]] = [spineAt(t, curl, wag), spineAt(t - 0.03, curl, wag), spineAt(t + 0.03, curl, wag)]
  const pitch = (Math.atan2(az - bz, ay - by) * 180) / Math.PI
  k.at({ pos: [0, y, z], rot: [pitch, 0, 0] }, () => k.at({ rot: [0, 180, 0] }, () => build(along(GIRTH, t, mix), t)))
}

// Slates in rows, with a ridge down the middle
function roof(k: Rig, p: Pose, curl: Curl, wag: number, flare: number) {
  k.soft(0.1, () => { for (const t of steps(11)) { const [y, z] = spineAt(t, curl, wag); k.ball([0, y, z], along(GIRTH, t, mix) * 0.94, underSlate) } })
  const [endY, endZ] = spineAt(1, curl, wag)
  k.ball([0, endY, endZ], 0.16, ridge)
  for (let row = 0; row < ROWS; row++) onRow(k, curl, wag, row, (girth, t) => {
    const size = 0.42 + girth * 1.5
    // Covers the joint of a bowed neck
    const bow = (p.eat + p.sad * 0.7) * ({ 2: 0.5, 3: 1 }[row] ?? 0)
    k.both((side) => {
      for (const [i, theta] of (row % 2 ? [38, 74, 108] : [22, 56, 91]).entries()) {
        const lift = flare + wave(p, 1.5, t + i * 0.1 + side * 0.05)
        const slate = SLATES[(row * 5 + i * 3 + (side > 0 ? 1 : 0)) % 4]!
        k.at({ rot: [0, theta, 0], scale: [size, size * (1 + bow * 0.7), size] }, () => k.plate(TILE, 0.05, slate, { pos: [0, 0, girth / size], rot: [-17 - lift + bow * 22, 0, 0], round: 0.016 }))
      }
    })
    k.limb([0, 0.1, girth + 0.02], [0, -0.16 - bow * 0.24, girth + 0.07 + flare * 0.002 - bow * 0.16], 0.075 + girth * 0.1, 0.095 + girth * 0.11, ridge)
  })
}

const moss = paint('#8fc04e', { grain: 0.12, shade: '#1f5a5a' })
const stonecrop = paint('#ffd84a', { shade: '#b0603a' })
const rain = paint('#d8fbff', { gloss: 0.6, shade: '#3a8fb0' })
const puddle = paint('#7fc8d8', { gloss: 0.4, shade: '#2f6f90' }, ([x, , z]) => (Math.abs(Math.hypot(x, z) - 0.62) < 0.06 ? rain : null))
// Where it grows: row, side and size
const GARDEN: V3[] = [[1, 34, 0.9], [3, -40, 1.1], [5, 46, 1.2], [6, -30, 0.9], [8, 40, 1], [9, -46, 1.1], [11, 24, 0.8]]
function cushion(k: Rig, pos: V3, size: number) {
  k.at({ pos, scale: size }, () => {
    k.soft(0.05, () => { for (const [x, y] of [[0, 0], [0.09, -0.03], [-0.08, -0.05]] as V2[]) k.ball([x, y, 0], [0.09, 0.09, 0.07], moss) })
    for (const [x, y] of [[0, 0.03], [0.1, -0.04]] as V2[]) k.ball([x, y, 0.09], 0.045, stonecrop)
  })
}
function garden(k: Rig, p: Pose, curl: Curl, wag: number) {
  for (const [row, theta, size] of GARDEN) onRow(k, curl, wag, row, (girth) => k.at({ rot: [0, theta, 0] }, () => {
    cushion(k, [0, 0, girth + 0.05], size)
    const fall = (p.t + row * 0.17) % 1
    k.ball([-0.06, -0.12 - fall * 0.34, girth + 0.13], [0.035, 0.055, 0.035], rain)
  }))
}

const dust = paint('#d9cbbd', { shade: '#6a5a8a' })

const stubbyLegs = (k: Rig) => k.both(() => {
  k.limb([0.27, 0.46, 0.02], [0.31, 0.16, 0.12], 0.21, 0.15, peach)
  k.ball([0.31, 0.08, 0.18], [0.15, 0.08, 0.2], peach)
  for (const toe of [-0.09, 0, 0.09]) k.cone([0.31 + toe, 0.07, 0.32], [0.31 + toe * 1.2, 0.03, 0.47], 0.05, claw)
})

// Pangolin under a slate roof, happiest downhill
const tumbleslate: Creature = {
  id: 'tumbleslate', size: 0.92, head: { at: [0, 1.84, 0.32], r: 0.54 },
  build(k, p) {
    const rolling = p.special === 1 ? 1 : 0
    const curl: Curl = { amount: 0, from: 74, sweep: 318, radius: 0.6, height: 0.98 }
    if (p.special) Object.assign(curl, { amount: rolling || 0.72 })
    else if (p.sleep) Object.assign(curl, { amount: 1, from: 38, sweep: 296, radius: 0.42, height: 0.7 })
    else if (p.rest) Object.assign(curl, { amount: 0.86, from: 52, sweep: 196, radius: 0.62, height: 0.62 })
    else if (p.strike) Object.assign(curl, { amount: 0.3 + p.strike * 0.4, from: 60, sweep: 270 })
    else curl.amount = p.wind * 0.42 + p.hurt * 0.18
    const wag = wave(p, 0.08, 0.1) + p.joy * 0.4 + p.cast * 0.3 * (1 - p.joy) - p.sad * 0.1
    const tuck = curl.amount
    const roll = rolling ? -24 : 0
    // Skin parts go after these, steps go by part order
    if (tuck < 0.8) stubbyLegs(k)
    k.at({ rot: [0, roll, 0] }, () => {
      roof(k, p, curl, wag, p.cast * 26 * (1 - p.joy) + p.strike * 8 + p.hurt * 14 + rolling * 8)
      if (k.skin) garden(k, p, curl, wag)
      const [hy, hz] = spineAt(0.02, curl, wag)
      if (tuck < 0.8) {
        k.soft(0.14, () => {
          k.ball([0, 0.82, 0.1 + tuck * 0.1], [0.42, 0.46, 0.38], oat)
          k.ball([0, mix(1.32, hy - 0.4, tuck), mix(0.2, hz * 0.7, tuck)], [0.29, 0.3, 0.25], oat)
        })
        k.both((side) => {
          k.at({ pos: [0.27, 0.56, 0.02], rot: [0, 62, 0] }, () => {
            k.plate(TILE, 0.05, SLATES[1]!, { pos: [0, 0, 0.23], rot: [-14, 0, 0], round: 0.016 })
            if (k.skin) cushion(k, [0.02, 0, 0.29], 0.85)
          })
          const cheer = p.joy + p.cast * 0.5 * (1 - p.joy)
          const elbow = toward([0.42, 1.02, 0.32], [0.58, 1.36, 0.28], cheer)
          const hand = toward(toward([0.13, 0.96 + wave(p, 0.025, side * 0.14), 0.54], [0.64, 1.74, 0.38], cheer), [0.34, 0.68, 0.42], p.sad)
          k.soft(0.04, () => {
            k.limb([0.29, 1.26, 0.14], elbow, 0.125, 0.09, peach)
            k.limb(elbow, hand, 0.085, 0.08, peach)
          })
          k.at({ pos: toward([0.33, 1.3, 0.16], elbow, 0.2), rot: [0, 62, 0], scale: 0.9 }, () => {
            k.plate(TILE, 0.05, SLATES[side > 0 ? 0 : 3]!, { pos: [0, 0, 0.15], rot: [-22, 0, 0], round: 0.016 })
            if (k.skin) cushion(k, [-0.02, 0.05, 0.2], 1)
          })
          for (const tip of [-0.08, 0, 0.08]) k.cone([hand[0] + tip * 0.6, hand[1], hand[2] + 0.04], cheer > 0.4 ? [hand[0] + tip * 1.8 + 0.04, hand[1] + 0.22, hand[2] + 0.08] : [hand[0] + tip * 1.3 - 0.04, hand[1] - 0.17, hand[2] + 0.12], 0.05, claw)
        })
      } else {
        const middle = rolling ? 0.98 : p.sleep ? 0.7 : 0.56
        k.ball([0, middle, 0.02], [0.34, 0.4, 0.4], oat)
        k.both(() => {
          k.limb([0.22, middle + 0.12, 0.16], [0.3, middle - 0.08, 0.44], 0.11, 0.09, peach)
          k.ball([0.3, middle - 0.3, 0.2], [0.12, 0.13, 0.17], peach)
          for (const tip of [-0.06, 0.02, 0.1]) k.cone([0.32, middle - 0.1 + tip, 0.48], [0.31, middle - 0.16 + tip, 0.62], 0.045, claw)
        })
      }
      const headTurn = (p.view === 'front' ? 8 : -14) * (1 - tuck)
      const pitch = mix(p.strike * 12 + wave(p, 2, 0.15), rolling ? 26 : p.sleep ? 52 : 40, tuck)
      k.at({ pos: [0, mix(1.68, hy, tuck), mix(0.5, hz + 0.04, tuck)], rot: [pitch, headTurn, wave(p, 2, 0.3) * (1 - tuck)] }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0.06, 0.06], [0.31, 0.3, 0.32], peach)
          k.limb([0, 0.0, 0.26], [0, -0.1, 0.62], 0.19, 0.085, peach)
        })
        k.ball([0, -0.1, 0.72], [0.07, 0.055, 0.045], cordDark)
        k.both((side) => {
          k.ball([0.29, 0.06, -0.02], [0.06, 0.1, 0.09], peach, [0, 0, -14 + wave(p, 6, side * 0.1)])
          k.eye([0.185, 0.1, 0.3], [0.62, 0.08, 1], [0.092, 0.11], { style: 'bold', iris: '#7a4a2c' })
          k.ball([0.21, -0.05, 0.3], [0.06, 0.035, 0.05], blushPink, [0, 40, 0])
        })
        k.line([[-0.09, -0.15, 0.58], [0, -0.19, 0.6], [0.12, -0.13, 0.48], [0.18, -0.06, 0.38]], INK)
        for (const [x, y, z, turn] of [[0.17, 0.3, 0.02, 34], [-0.17, 0.3, 0.02, -34], [0, 0.36, 0.06, 0]] as const) k.at({ pos: [x, y, z], rot: [-66, turn, 0] }, () => k.plate(TILE, 0.05, SLATES[x ? 0 : 1]!, { rot: [4, 0, 0], round: 0.016 }))
        k.wear([0, 0.08, 0.02], [0.33, 0.32, 0.34])
      })
    })
    if (p.cast && !p.joy) for (const [i, [out, y]] of ([[-1.16, 0.62], [-1.0, 1.26], [-0.86, 1.88], [0.98, 1.98], [1.3, 1.4], [1.44, 0.86]] as V2[]).entries()) {
      k.at({ pos: spread(1, out, y + 0.1, 0.1), rot: [20, facing(p) + i * 26 - 60, i * 40] }, () => k.plate(TILE, 0.05, SLATES[i % 4]!, { round: 0.016 }))
    }
    if (k.skin && !rolling) cancelLean(k, p, () => k.ball([0, 0.01, -0.3], [0.86, 0.025, 1.1], puddle))
    if (rolling) {
      k.soft(0.06, () => { for (const [out, y, r] of [[0.86, 0.12, 0.16], [1.04, 0.18, 0.13], [1.18, 0.11, 0.09], [0.96, 0.34, 0.1]] as V3[]) k.ball(spread(1, out, y, -0.1), r, dust) })
      for (const [i, [out, y]] of ([[1.12, 0.52], [1.24, 0.3], [1.02, 0.72]] as V2[]).entries()) k.box(spread(1, out, y, -0.1), [0.055, 0.04, 0.055], 0.02, SLATES[i]!, [i * 30, i * 50, 20])
    }
  },
}

export const NEW_B: Creature[] = [snuffox, vixtinguish, floeling, floemperor, fizzard, finalizard, tumbleslate]
