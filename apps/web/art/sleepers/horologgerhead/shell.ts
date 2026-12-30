import type { V2, V3 } from '../../kit/math.ts'
import { smooth, type Material, type Rig } from '../../kit/rig.ts'
import { count, mix, TAU } from '../kit.ts'
import { barnacle, brass, brassDark, brassOld, dark, glassOf, glowing, isGlass, rim, rimPale, roof, shell, shellDark, steel, stone, stoneDark, weed } from './skins.ts'
import { beat, type Stance } from './stance.ts'

// In the space of the dial: its middle is 0, z looks at whoever reads it
export const DIAL = 1.78
const DRUM = 2.02
// Half of the shell across and up, and how far behind the dial it lies
const [WIDE, TALL, BACK] = [3.02, 2.62, -1.62]
const DEEP = 1.52
const DEGREES = 360 / TAU

const round = (radius: number, steps = 28): V2[] => count(steps).map((i): V2 => [Math.cos((i / steps) * TAU) * radius, Math.sin((i / steps) * TAU) * radius])
const rimAt = (angle: number, out = 1): V2 => [Math.cos(angle) * WIDE * out, Math.sin(angle) * TALL * out]

function wheel(k: Rig, at: V3, radius: number, teeth: number, turn: number, { material = brassOld, tilt = [0, 0, 0] as V3 }: { material?: Material; tilt?: V3 } = {}) {
  k.at({ pos: at, rot: tilt }, () => k.at({ rot: [0, 0, turn * DEGREES] }, () => {
    k.ring([0, 0, 0], radius * 0.82, radius * 0.13, material, [90, 0, 0])
    count(teeth).forEach((i) => {
      const angle = (i / teeth) * TAU
      k.box([Math.cos(angle) * radius, Math.sin(angle) * radius, 0], [radius * 0.13, radius * 0.1, 0.07], 0.02, material, [0, 0, angle * DEGREES])
    })
    count(5).forEach((i) => k.limb([0, 0, 0], [Math.cos((i / 5) * TAU) * radius * 0.8, Math.sin((i / 5) * TAU) * radius * 0.8, 0], radius * 0.09, radius * 0.07, material))
    k.ball([0, 0, 0.05], radius * 0.22, brass)
  }))
}

const TEETH = 21
// Scutes of the edge, as even as the teeth of a wheel
function edge(k: Rig, s: Stance) {
  const line = count(TEETH * 2 + 1).map((i): V3 => { const [x, y] = rimAt((i / TEETH / 2) * TAU, 0.97); return [x, y, BACK + 0.5] })
  k.tube(line, 0.26, 0.26, rim)
  count(TEETH).forEach((i) => {
    const angle = ((i + 0.5 + s.spin * 2) / TEETH) * TAU
    const [x, y] = rimAt(angle)
    const long = 0.5 + s.works * 0.08
    k.plate([[-0.24, -0.4], [long * 0.3, -0.37], [long, -0.23], [long, 0.23], [long * 0.3, 0.37], [-0.24, 0.4]], 0.4, i % 2 ? rim : rimPale, { pos: [x, y, BACK + 0.5], rot: [0, 0, Math.atan2(y / TALL ** 2, x / WIDE ** 2) * DEGREES], round: 0.035 })
    // Shod with brass, so nothing slips
    k.at({ pos: [x, y, BACK + 0.5], rot: [0, 0, Math.atan2(y / TALL ** 2, x / WIDE ** 2) * DEGREES] }, () => k.box([long + 0.02, 0, 0], [0.07, 0.24, 0.24], 0.03, brassOld))
  })
}

// Where a scute is gone and the works look out
const GAPS = [2, 6]
const SCUTES = 9
const scuteAt = (i: number) => ((i + 0.35) / SCUTES) * TAU
function scutes(k: Rig, s: Stance) {
  count(SCUTES).filter((i) => !GAPS.includes(i)).forEach((i) => {
    const angle = scuteAt(i)
    const [ex, ey] = rimAt(angle, 0.93)
    const far = Math.hypot(ex, ey)
    const [middle, tall] = [(DRUM + far) / 2, far - DRUM + 0.34]
    const wide = ((middle * TAU) / SCUTES) * mix(0.47, 0.37, s.works)
    const lift = s.works
    k.at({ rot: [0, 0, angle * DEGREES] }, () => k.at({ pos: [middle + lift * 0.42, 0, mix(-0.62, -0.34, lift)], rot: [0, 44 - lift * 62, 0] }, () => {
      k.plate([[-tall / 2, -wide * 0.72], [-tall * 0.3, -wide * 0.86], [tall * 0.42, -wide], [tall / 2, -wide * 0.6], [tall / 2, wide * 0.6], [tall * 0.42, wide], [-tall * 0.3, wide * 0.86], [-tall / 2, wide * 0.72]], 0.2, shell, { round: 0.07 })
    }))
  })
}

function works(k: Rig, s: Stance) {
  const turn = s.jam ? 0.2 : s.t * TAU * s.pace
  // A loop ends where a tooth stands in for the next
  const step = (teeth: number, way = 1) => (way * turn * 2) / teeth
  for (const [i, gap] of GAPS.entries()) {
    const angle = scuteAt(gap)
    const [x, y] = rimAt(angle, 0.84)
    wheel(k, [x, y, -0.62 + i * 0.05], 0.56, 11, step(11, i ? 1 : -1), { tilt: s.jam && !i ? [24, -18, 0] : [0, 0, 0] })
    const [x2, y2] = rimAt(angle + (i ? 0.3 : -0.31), 0.88)
    wheel(k, [x2, y2, -0.78], 0.36, 8, step(8, i ? -1 : 1) + 0.3, { material: brassDark })
  }
  if (!s.works) return
  for (const [i, gap] of [0, 1, 4, 5, 7, 8].entries()) {
    const angle = scuteAt(gap + 0.5)
    const [x, y] = rimAt(angle, 0.85)
    wheel(k, [x, y, -0.66], 0.42 + (i % 3) * 0.06, 9 + (i % 2) * 2, step(9 + (i % 2) * 2, i % 2 ? 1 : -1), { material: i % 2 ? brassOld : brassDark })
  }
}

// What jumps out when a clock is stopped by force
function spring(k: Rig, at: V3, lean: number) {
  k.at({ pos: at, rot: [0, 0, lean] }, () => {
    k.tube(count(34).map((i): V3 => { const a = (i / 8) * TAU; const wide = 0.26 - i * 0.002; return [Math.cos(a) * wide + (i / 33) ** 2 * 0.5, i * 0.052, Math.sin(a) * wide * 0.6] }), 0.055, 0.045, steel)
    k.ball([0.62, 1.78, 0], 0.13, brass)
  })
}

export function dial(k: Rig, s: Stance) {
  k.plate(round(DRUM), 0.8, brassDark, { pos: [0, 0, -0.44], round: 0.05 })
  k.tube([...round(DRUM - 0.07, 40), round(DRUM - 0.07, 40)[0]!].map(([x, y]): V3 => [x, y, 0.02]), 0.17, 0.17, brass)
  k.plate(round(DIAL, 40), 0.06, glassOf(s.glass, DIAL, s.drawn), { pos: [0, 0, 0], round: 0.01 })
  if (s.drawn) {
    k.limb([0, 0, 0.1], [0.5, -0.86, 0.1], 0.1, 0.05, dark)
    k.limb([0, 0, 0.12], [1.34, 0.1, 0.12], 0.07, 0.04, dark)
    k.ball([0, 0, 0.14], 0.14, brass)
  }
  // Old friends, sitting on the numbers
  for (const [angle, far, size] of [[42, 1.3, 0.2], [54, 1.5, 0.15], [30, 1.5, 0.14], [64, 1.3, 0.1], [150, 1.58, 0.11], [161, 1.5, 0.08]] as const) {
    const [x, y] = [Math.cos(angle / DEGREES) * far, Math.sin(angle / DEGREES) * far]
    k.cone([x, y, 0], [x, y, size * 1.7], size, barnacle)
  }
}

// Three spots are enough to lay hands and numbers on it
export function dialIn(k: Rig): Record<'dial' | 'twelve' | 'three', V3> {
  const m = k.prims.find(({ material }) => isGlass(material))!.matrix
  const at = (x: number, y: number): V3 => [0, 4, 8].map((row) => m[row + 3]! + m[row]! * x + m[row + 1]! * y) as V3
  return { dial: at(0, 0), twelve: at(0, DIAL), three: at(DIAL, 0) }
}

// Somebody built a house for the bell up there
export function belfry(k: Rig, s: Stance) {
  const ring = s.toll * 30
  k.box([0, 0.06, 0], [0.82, 0.16, 0.6], 0.05, stoneDark)
  k.box([0, 0.3, 0], [0.7, 0.12, 0.5], 0.04, stone)
  for (const x of [-0.54, 0.54]) for (const z of [-0.36, 0.36]) k.box([x, 0.94, z], [0.11, 0.56, 0.11], 0.03, stone)
  k.box([0, 1.52, 0], [0.76, 0.1, 0.56], 0.04, stoneDark)
  k.at({ pos: [0, 1.4, 0], rot: [0, 0, ring] }, () => {
    k.soft(0.06, () => {
      k.ball([0, -0.22, 0], [0.25, 0.24, 0.25], brass)
      k.limb([0, -0.28, 0], [0, -0.6, 0], 0.24, 0.35, brass)
    })
    k.ring([0, -0.66, 0], 0.35, 0.06, brassOld)
    k.ball([-s.toll * 0.1, -0.78, 0], 0.11, brassDark)
  })
  k.soft(0.1, () => {
    k.limb([0, 1.6, 0], [0, 1.92, 0], 0.84, 0.42, roof)
    k.limb([0, 1.9, 0], [0, 2.5, 0], 0.4, 0.07, roof)
  })
  k.limb([0, 2.4, 0], [0, 2.86, 0], 0.04, 0.03, brass)
  k.ball([0, 2.62, 0], 0.09, brass)
  // Points where the tide should be
  k.plate([[-0.34, 0.02], [0.1, 0.05], [0.1, 0.16], [0.4, 0], [0.1, -0.16], [0.1, -0.05], [-0.34, -0.02]], 0.05, brass, { pos: [0, 2.86, 0], rot: [0, 22, 0], round: 0.015 })
}

// Halden wound it up with this
function key(k: Rig, s: Stance) {
  const turn = s.jam ? 24 : (s.t * s.pace + s.wind * 0.5) * 180
  k.limb([0, 0, 0], [0.86, 0, 0], 0.15, 0.13, brassOld)
  k.ring([0.3, 0, 0], 0.2, 0.07, brass, [0, 0, 90])
  k.at({ pos: [0.98, 0, 0], rot: [turn, 0, 0] }, () => {
    k.ball([0, 0, 0], 0.17, brass)
    for (const side of [1, -1]) {
      k.ring([0.06, side * 0.5, 0], 0.34, 0.12, brass, [0, 0, 90])
      k.ball([0.06, side * 0.98, 0], 0.09, brassOld)
    }
  })
}

function growth(k: Rig, s: Stance) {
  for (const [angle, out, size] of [[2.5, 1.02, 0.17], [2.62, 0.98, 0.12], [2.38, 0.97, 0.11], [0.5, 1.03, 0.15], [0.62, 0.98, 0.1], [-0.5, 1.02, 0.14]] as const) {
    const [x, y] = rimAt(angle, out)
    k.cone([x, y, BACK + 0.66], [x * 1.03, y * 1.03, BACK + 0.98], size, barnacle)
  }
  for (const [angle, long, delay] of [[0.16, 1.0, 0], [-0.12, 0.7, 0.3], [2.86, 0.9, 0.5], [2.2, 0.6, 0.2]] as const) {
    const [x, y] = rimAt(angle, 1.06)
    k.at({ pos: [x, y, BACK + 0.82], rot: [0, 0, beat({ ...s, pace: 1 }, 5, delay)] }, () => k.plate(smooth([[-0.05, 0.1], [0.09, 0.06], [0.14, -long * 0.3], [0.03, -long * 0.52], [0.12, -long * 0.8], [-0.02, -long * 1.1], [-0.05, -long * 0.8], [-0.13, -long * 0.5], [-0.02, -long * 0.28]], 3), 0.05, weed, { round: 0.03 }))
  }
}

export function carapace(k: Rig, s: Stance) {
  k.ball([0.05, 0.05, BACK], [WIDE * 0.98, TALL * 0.98, DEEP], shellDark)
  if (s.lit) k.ball([0.05, 0.05, BACK + 0.12], [WIDE * 0.99, TALL * 0.99, DEEP], glowing('#ff9d3c'))
  edge(k, s)
  works(k, s)
  scutes(k, s)
  dial(k, s)
  growth(k, s)
  k.at({ pos: [WIDE + 0.1, -0.35, BACK + 0.5], rot: [0, -24, 0] }, () => key(k, s))
  if (s.jam) {
    spring(k, [2.3, 1.1, -0.6], -34)
    spring(k, [-1.75, 1.75, -0.6], 26)
  }
}
