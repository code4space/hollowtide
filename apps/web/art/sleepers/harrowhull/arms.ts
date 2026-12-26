import { add, apply, move, multiply, rotate, type V3 } from '../../kit/math.ts'
import type { Rig } from '../../kit/rig.ts'
import { arm, count, curl, curve, TAU, tilted } from '../kit.ts'
import { armSkin, brass, deckA, deckB, iron, kelp, plankDark, rail, rope, suckerOf } from './skins.ts'

export interface ArmStance {
  t: number
  // The one lying in the sand is 1
  pose: string
  lit: number
}
// Where the browser ties something on
export interface ArmSpots { grip?: V3; front?: (k: Rig) => void }

const sway = (t: number, amount: number, delay = 0) => Math.sin((t - delay) * TAU) * amount
const FROM = 0.62
const TO = 0.15

// Rings around a post, going down
const coil = (at: V3, { radius, turns, drop, from = 0, rot = [0, 0, 0], steps = 8 }: { radius: number; turns: number; drop: number; from?: number; rot?: V3; steps?: number }): V3[] => {
  const place = multiply(move(at), rotate(rot))
  return count(Math.round(turns * steps) + 1).map((i) => {
    const angle = from + (i / steps) * TAU
    return apply(place, [Math.cos(angle) * radius, -(i / steps) * drop, Math.sin(angle) * radius])
  })
}

// Hangs from its ring, which is where it is held
export function anchor(k: Rig, at: V3, rot: V3) {
  k.at({ pos: at, rot }, () => {
    k.ring([0, 0.06, 0], 0.22, 0.06, iron, [90, 0, 0])
    k.limb([0, -0.1, 0], [0, -2.1, 0], 0.13, 0.16, iron)
    k.limb([-0.72, -0.42, 0], [0.72, -0.42, 0], 0.09, 0.09, plankDark)
    k.both(() => {
      k.ball([0.74, -0.42, 0], 0.12, iron)
      k.tube(curve([[0, -2.12, 0], [0.5, -2.02, 0], [0.86, -1.68, 0], [0.98, -1.3, 0]], 3), 0.17, 0.09, iron)
      k.plate([[0.66, -1.42], [1.14, -0.98], [1.24, -1.5]], 0.16, iron, { round: 0.05 })
    })
    k.plate([[-0.08, 0], [0.08, 0], [0.06, -0.6], [-0.02, -0.8]], 0.05, kelp, { pos: [0.4, -0.45, 0.1], rot: [0, 0, 8] })
  })
}

interface Hold { path: V3[]; at: V3; rot: V3 }
const ANCHOR: Record<string, (t: number) => Hold> = {
  idle: (t) => ({
    path: [[1.0, 0.4, 0], [1.1, 1.0, 0], [0.95, 2.3, 0.1], [0.3, 3.5 + sway(t, 0.05), 0.3], [-0.6, 4.05 + sway(t, 0.08, 0.06), 0.6]],
    at: [-1.15 + sway(t, 0.05, 0.1), 3.72 + sway(t, 0.1, 0.1), 0.85], rot: [0, 0, sway(t, 7, 0.2)],
  }),
  back: () => ({ path: [[1.0, 0.4, 0], [1.35, 1.2, 0], [1.75, 2.2, 0], [1.7, 3.2, 0.2], [1.2, 3.9, 0.4]], at: [0.85, 4.25, 0.6], rot: [0, 0, -112] }),
  sweep: () => ({ path: [[1.0, 0.4, 0], [0.7, 1.0, 0.4], [0.1, 1.9, 0.9], [-0.7, 2.1, 1.3], [-1.3, 1.75, 1.6]], at: [-1.6, 1.4, 1.75], rot: [0, 0, -72] }),
  hurt: () => ({ path: [[1.0, 0.4, 0], [1.3, 0.9, -0.1], [1.6, 2.1, -0.1], [1.3, 3.1, 0.1], [0.5, 3.4, 0.4]], at: [0.0, 3.05, 0.7], rot: [0, 0, 26] }),
}
// Without the anchor. The last point is where the chain begins
const EMPTY: Record<string, (t: number) => V3[]> = {
  lift: () => [[1.0, 0.4, 0], [1.1, 1.1, 0], [1.1, 2.5, 0], [0.7, 3.8, 0.2], [0.0, 4.6, 0.4], [-0.5, 4.5, 0.6]],
  raised: (t) => [[1.0, 0.4, 0], [0.95, 1.2, 0], [0.9, 2.6, 0], [0.5, 3.9 + sway(t, 0.04), 0.1], [-0.2, 4.95 + sway(t, 0.08, 0.05), 0.3], [-0.95 + sway(t, 0.05, 0.1), 5.2 + sway(t, 0.1, 0.1), 0.5]],
  drop: () => [[1.0, 0.4, 0], [0.8, 1.1, 0.3], [0.2, 2.1, 0.8], [-0.8, 2.3, 1.2], [-1.7, 1.7, 1.5], [-2.2, 0.8, 1.6]],
  open: (t) => [[1.0, 0.4, 0], [0.9, 1.0 + sway(t, 0.03), 0.3], [0.2, 1.3 + sway(t, 0.05, 0.05), 0.8], [-0.8, 0.8 + sway(t, 0.04, 0.1), 1.2], [-1.6, 0.42, 1.4], [-2.3, 0.4, 1.4]],
}

export function anchorArm(k: Rig, { t, pose, lit }: ArmStance): ArmSpots {
  const look = { skin: armSkin, sucker: suckerOf(lit), from: FROM, to: TO }
  if (pose === 'sinking' || pose === 'down') return fallen(k, pose === 'sinking', lit)
  const holding = ANCHOR[pose]
  if (holding) {
    const { path, at, rot } = holding(t)
    anchor(k, at, rot)
    const grip = coil(at, { radius: 0.27, turns: 1.9, drop: 0.3, from: 0.6, rot })
    arm(k, [...curve(path, 4), ...grip], { ...look, belly: [-0.8, -0.3, 0.7], last: 0.7 })
    return { grip: at }
  }
  const path = EMPTY[pose]!(t)
  const end = path.at(-1)!
  const open = pose === 'open'
  arm(k, curl(curve(path, 4), [0, 1, 0], { turns: open ? 0.7 : 1.1, radius: open ? 0.3 : 0.2, steps: 7 }), { ...look, belly: open ? [-0.2, 0.9, 0.8] : [-0.8, -0.3, 0.7], big: open ? 0.5 : 0.42 })
  return { grip: end }
}

// Only the tip is left to see
function fallen(k: Rig, sinking: boolean, lit: number): ArmSpots {
  const up = sinking ? 1 : 0
  const path: V3[] = [[0.8, 0.2, 0], [0.55, 0.38 + up * 0.7, 0.4], [-0.1, 0.32 + up * 0.8, 0.8], [-0.8, 0.22 + up * 0.3, 1.05], [-1.4, 0.2, 1.1]]
  arm(k, curl(curve(path, 4), [0, 1, 0], { turns: 1.15, radius: 0.26 }), { skin: armSkin, sucker: suckerOf(lit), from: sinking ? 0.5 : 0.36, to: 0.12, belly: [0, 0.5, 1] })
  return {}
}

// Two by three planks, and the only thing between it and the water
function lid(k: Rig, at: V3, rot: V3) {
  k.at({ pos: at, rot }, () => {
    const [half, wide] = [1.12, 0.34]
    count(5).forEach((i) => k.box([(i - 2) * wide * 1.02, i % 2 ? 0.05 : -0.03, 0], [wide / 2 - 0.01, half, 0.1], 0.03, i % 2 ? deckB : deckA))
    for (const y of [-0.72, 0.72]) {
      k.box([0, y, 0.1], [0.9, 0.12, 0.05], 0.03, iron)
      for (const x of [-0.7, -0.34, 0.34, 0.7]) k.ball([x, y, 0.16], 0.055, brass)
    }
    k.ring([0, 0, 0.14], 0.34, 0.07, brass, [90, 0, 0])
    k.ball([0, 0, 0.06], [0.3, 0.3, 0.1], plankDark)
    k.both(() => k.limb([0.84, -1.0, 0], [0.84, 1.0, 0], 0.07, 0.07, rail))
  })
}
const AGAINST: [V3, V3] = [[1.5, 1.0, 0.75], [-14, -16, -10]]
const LYING: [V3, V3] = [[-1.3, 0.14, 1.3], [-80, 10, 14]]

// The held one is in the middle of this
const HELD: V3 = [-1.05, 2.35, 0.95]
interface HatchPose { path: V3[]; lid: [V3, V3]; tip?: 'lid' | 'reach' | 'coil' | 'limp'; tight?: number; lift?: number }
const HATCH: Record<string, (t: number) => HatchPose> = {
  idle: (t) => ({
    path: [[1.0, 0.4, -0.2], [1.1, 1.0, -0.2], [1.05, 2.3, -0.1], [0.5, 3.35 + sway(t, 0.05), 0.1], [-0.3, 3.62 + sway(t, 0.07, 0.06), 0.45]],
    lid: [[-0.7, 2.05 + sway(t, 0.08, 0.1), 0.85], [0, 14, 5 + sway(t, 2, 0.15)]], tip: 'lid',
  }),
  back: () => ({ path: [[1.0, 0.4, -0.2], [1.4, 1.2, -0.2], [1.8, 2.3, -0.1], [1.6, 3.6, 0.1], [0.9, 4.4, 0.3]], lid: [[0.3, 4.0, 0.7], [0, 10, -32]], tip: 'lid' }),
  slam: () => ({ path: [[1.0, 0.4, -0.2], [0.9, 1.0, 0.1], [0.4, 2.0, 0.6], [-0.4, 2.1, 1.0], [-1.0, 1.6, 1.3]], lid: [[-1.55, 0.95, 1.6], [-8, 14, 66]], tip: 'lid' }),
  hurt: () => ({ path: [[1.0, 0.4, -0.2], [1.4, 0.9, -0.2], [1.6, 2.1, -0.1], [1.2, 3.0, 0.1], [0.4, 3.2, 0.4]], lid: [[0.0, 1.9, 0.8], [0, 14, -16]], tip: 'lid' }),
  grope: (t) => ({
    path: [[1.0, 0.4, -0.2], [1.1, 1.3, -0.1], [0.9, 2.4 + sway(t, 0.04), 0.2], [-0.1, 2.75 + sway(t, 0.08), 0.8], [-1.2, 2.3 + sway(t, 0.12, 0.06), 1.3], [-2.1, 1.6 + sway(t, 0.2, 0.12), 1.6]],
    lid: AGAINST, tip: 'reach',
  }),
  grab: () => ({ path: [[1.0, 0.4, -0.2], [0.9, 1.0, 0.1], [0.3, 1.9, 0.7], [-0.8, 1.9, 1.2], [-1.9, 1.3, 1.5], [-2.6, 0.7, 1.6]], lid: AGAINST, tip: 'reach' }),
  grip: (t) => ({ path: [[1.0, 0.4, -0.2], [1.15, 1.0, -0.2], [1.25, 2.2, -0.1], [0.85, 3.2, 0.2]], lid: AGAINST, tip: 'coil', lift: sway(t, 0.08) }),
  squeeze: () => ({ path: [[1.0, 0.4, -0.2], [1.2, 1.0, -0.2], [1.35, 2.3, -0.1], [0.85, 3.4, 0.2]], lid: AGAINST, tip: 'coil', tight: 1, lift: 0.16 }),
  open: (t) => ({ path: [[1.0, 0.4, -0.2], [1.1, 0.9, 0], [1.0, 1.7 + sway(t, 0.04), 0.3], [0.2, 1.8 + sway(t, 0.06, 0.05), 0.7], [-0.6, 1.1 + sway(t, 0.05, 0.1), 1.0]], lid: LYING, tip: 'limp' }),
}

export function hatchArm(k: Rig, { t, pose, lit }: ArmStance): ArmSpots {
  const look = { skin: armSkin, sucker: suckerOf(lit), from: FROM, to: TO }
  if (pose === 'sinking' || pose === 'down') {
    lid(k, LYING[0], LYING[1])
    return fallen(k, pose === 'sinking', lit)
  }
  const { path, lid: board, tip, tight = 0, lift = 0 } = HATCH[pose]!(t)
  lid(k, board[0], board[1])
  if (tip === 'lid') {
    // Lies over the edge and holds on at the front
    const place = multiply(move(board[0]), rotate(board[1]))
    const over = ([[0.2, 1.16, 0.2], [0.05, 0.86, 0.32], [-0.1, 0.4, 0.34], [-0.36, 0.08, 0.34], [-0.62, 0.2, 0.32]] as V3[]).map((p) => apply(place, p))
    arm(k, curve([...path, ...over], 4), { ...look, belly: [-0.4, -0.9, 0.2], last: 0.55 })
    return {}
  }
  if (tip === 'coil') return gripping(k, path, look, tight, lift)
  const limp = tip === 'limp'
  arm(k, curl(curve(path, 4), limp ? [0, -1, 0.4] : [0, -1, 0], { turns: limp ? 0.5 : 0.62, radius: 0.34, steps: 7 }), { ...look, belly: limp ? [-0.2, 0.7, 0.8] : [-0.4, -0.8, 0.8], big: 0.5 })
  return tip === 'reach' ? { grip: path.at(-1)! } : {}
}

// Two layers, with room for somebody in between
function gripping(k: Rig, path: V3[], look: { skin: typeof armSkin; sucker: typeof armSkin; from: number; to: number }, tight: number, lift: number): ArmSpots {
  const middle = add(HELD, [0, lift, 0])
  const rings = coil(add(middle, [0, 0.72, 0]), { radius: 1 - tight * 0.14, turns: 1.85, drop: 0.86 - tight * 0.1, from: -0.1 * TAU, rot: [9, 0, 9], steps: 14 })
  const line = [...curve(path, 5), ...rings]
  const half = (rig: Rig, part: (spot: V3) => boolean) => arm(rig, line, { ...look, from: 0.56, to: 0.15, belly: [0, -1, 0.3], first: 0.3, big: 0.36, part })
  half(k, ([, , z]) => z <= middle[2])
  return { grip: middle, front: (rig) => half(rig, ([, , z]) => z > middle[2]) }
}

export const showAnchor = (k: Rig) => tilted(k, [0, 0, 0], [0, 0, 0], () => {
  anchor(k, [0, 0, 0], [0, 24, 0])
  k.ring([0, 0.34, 0], 0.17, 0.055, rope, [90, 90, 0])
})
