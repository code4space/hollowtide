import type { V3 } from '../../kit/math.ts'
import { add, scale } from '../../kit/math.ts'
import { TAU } from '../kit.ts'
import type { Stance } from './body.ts'
import type { Rock } from './rock.ts'
import type { Bend } from './trunk.ts'

export interface Shape { at: V3; turn: V3; bends: Bend[]; limp?: boolean; rock?: Rock }
export const wave = (s: Stance, amount: number, delay = 0) => Math.sin((s.t - delay) * TAU) * amount

type Way = readonly [move: V3, turn: V3]
// What its head does, whatever the rest of it is up to
const WAYS: Partial<Record<keyof Stance, Way>> = {
  rear: [[0.8, 0.95, -0.9], [-18, 0, 0]], lunge: [[-0.72, -0.4, 1.0], [8, -4, 0]], roar: [[0.25, 0.7, -0.3], [-19, 0, 0]], swell: [[0.6, 0.55, -0.5], [-11, 4, 0]],
  burst: [[-0.6, 0.1, 0.6], [0, -4, 0]], hurt: [[0.8, 0.2, -0.5], [6, 14, -12]], pull: [[0.75, 0.6, -0.5], [14, 6, 5]],
}
function headed(s: Stance, home: V3, turn: V3) {
  let [at, facing] = [home, turn]
  for (const [name, [move, twist]] of Object.entries(WAYS) as [keyof Stance, Way][]) {
    const much = s[name] as number
    at = add(at, scale(move, much))
    facing = add(facing, scale(twist, much))
  }
  return { at: add(at, [wave(s, 0.04), s.breath * 0.09, 0]), turn: add(facing, [wave(s, 1.4, 0.2), 0, wave(s, 1.2)]), shift: (much: number) => scale(add(at, scale(home, -1)), much) }
}
const bulge = (s: Stance) => s.swell * 0.3 - s.burst * 0.06

// Out of the cloud, over the edge of the rock, and back into the cloud
export function rising(s: Stance): Shape {
  const { at, turn, shift } = headed(s, [0.95, 2.05, 1.6], [2, -44, -4])
  const tight = s.pull * 0.5
  return {
    at, turn,
    bends: [
      { at, r: 1.04, back: [0, 1, 0] },
      { at: add([2.05, 2.55 + s.breath * 0.08, 0.7], shift(0.85)), r: 1.04 + bulge(s), back: [0.2, 1, 0] },
      { at: add([3.45 + wave(s, 0.05, 0.1), 2.45 + s.breath * 0.06, -0.3], shift(0.42)), r: 1.06 + bulge(s) * 0.7, back: [1, 0.8, 0] },
      { at: [4.05, 0.9, -0.3], r: 1.12, back: [1, 0, 0] },
      { at: [4.05, -1.1, -0.2], r: 1.1, back: [1, 0, 0] },
      { at: [5.4 - tight, -1.2, -2.0], r: 0.9, back: [0, -1, 0] },
      { at: [5.8 - tight, 1.2, -2.8], r: 0.84, back: [1, 0, 0] },
      { at: [5.3 - tight, 3.9 - tight * 0.6, -3.3], r: 0.8, back: [1, 0.6, 0] },
      { at: [3.7 - tight * 0.5, 5.5 - tight + wave(s, 0.05, 0.4), -3.7], r: 0.78, back: [0.3, 1, 0] },
      { at: [1.2, 5.9 - tight + wave(s, 0.06, 0.5), -4], r: 0.76, back: [-0.1, 1, 0], mist: 0.12 },
      { at: [-1.2, 5.5 - tight + wave(s, 0.06, 0.6), -4.2], r: 0.8, back: [-0.3, 1, 0], mist: 0.42 },
      { at: [-3.2, 4.6, -4.2], r: 0.92, back: [-0.4, 1, 0], mist: 0.78 },
      { at: [-5.0, 4.0, -4.2], r: 0.86, mist: 1 },
    ],
  }
}

// Sewn through the clouds, and its head comes out underneath
export function hanging(s: Stance): Shape {
  const { at, turn, shift } = headed(s, [0.85, 2.3, 1.7], [10, -44, -4])
  const tight = s.pull * 0.45
  return {
    at, turn,
    bends: [
      { at, r: 1.04, back: [0, 1, 0] },
      { at: add([2.0, 2.85 + s.breath * 0.08, 0.8], shift(0.85)), r: 1.04 + bulge(s), back: [-0.3, 1, 0] },
      { at: add([2.9 + wave(s, 0.05, 0.1), 4.0, 0.1], shift(0.42)), r: 1.04 + bulge(s) * 0.7, back: [-1, 0.5, 0] },
      { at: [3.0, 5.8, -0.6], r: 1.0, back: [-1, 0, 0] },
      { at: [4.2, 7.0, -1.8], r: 0.9, back: [0, 1, 0], mist: 0.2 },
      { at: [6.1, 5.4, -2.6], r: 0.86, back: [1, 0.3, 0] },
      { at: [6.0 - tight, 3.0 + tight + wave(s, 0.07, 0.3), -2.9], r: 0.84, back: [1, -0.4, 0] },
      { at: [4.4 - tight, 2.0 + tight + wave(s, 0.07, 0.35), -3.2], r: 0.82, back: [0, -1, 0] },
      { at: [3.1, 3.5, -3.6], r: 0.8, back: [-1, -0.4, 0] },
      { at: [1.4, 6.6, -3.9], r: 0.78, back: [-0.5, 0.6, 0] },
      { at: [-1.6, 6.4, -4.2], r: 0.74, back: [0.4, 0.8, 0] },
      { at: [-2.8, 4.3 + tight + wave(s, 0.07, 0.7), -4.2], r: 0.7, back: [0.2, -1, 0] },
      { at: [-4.2, 4.2 + tight + wave(s, 0.07, 0.75), -4.2], r: 0.7, back: [-0.4, -1, 0], mist: 0.12 },
      { at: [-5.0, 6.2, -4.2], r: 0.76, back: [-1, 0, 0], mist: 0.3 },
      { at: [-5.4, 8.2, -4.2], r: 0.8, mist: 0.6 },
    ],
  }
}

// All the way round, with nothing in the middle but its face
export function ringed(s: Stance): Shape {
  const { at, turn, shift } = headed(s, [0.7, 2.35, 2.3], [7, -26, -3])
  const [cx, cy] = [0.75, 2.8]
  const wide = 3.5 - s.pull * 0.5 + s.roar * 0.15 + s.breath * 0.05
  const spot = (degrees: number, z: number, more: Partial<Bend> = {}): Bend => {
    const angle = (degrees / 360 + wave(s, 0.006)) * TAU
    const [x, y] = [Math.cos(angle), Math.sin(angle)]
    return { at: [cx + x * wide * 1.2, cy + y * wide * 0.96, z], back: [x, y, -0.1], r: 0.78, ...more }
  }
  return {
    at, turn,
    bends: [
      { at, r: 1.04, back: [0, 1, 0] },
      { at: add([1.0, 2.7 + s.breath * 0.08, 1.2], shift(0.85)), r: 1.0 + bulge(s), back: [0, 1, 0] },
      { at: add([1.9, 2.9, 0], shift(0.4)), r: 0.94 + bulge(s) * 0.7, back: [0, 1, 0.3] },
      { at: [3.3, 3.2, -1.5], r: 0.88, back: [0, 1, 0] },
      spot(34, -2.4, { r: 0.8 }), spot(66, -2.5), spot(98, -2.6), spot(132, -2.6), spot(166, -2.6), spot(200, -2.4), spot(234, -2.1), spot(268, -1.8), spot(302, -1.7), spot(336, -1.9), spot(366, -2.6, { mist: 0.12, r: 0.84 }),
      { at: [6.2, 5.2, -3.4], r: 0.95, back: [1, 0.2, 0], mist: 0.5 },
      { at: [6.4, 7, -3.6], r: 0.9, mist: 1 },
    ],
  }
}

// A hundred and forty metres of it, wherever they happened to land
export function heaped(s: Stance): Shape {
  const heave = s.breath * 0.07
  return {
    at: [0.8, 1.2 + heave * 0.4, 2.2], turn: [5 + wave(s, 1), -50, 17 + wave(s, 1.5, 0.2)], limp: true,
    bends: [
      { at: [0.8, 1.2 + heave * 0.4, 2.2], r: 1.04, back: [0.2, 1, 0] },
      { at: [2.0, 1.02 + heave, 1.6], r: 1.04, back: [0.5, 1, 0.4] },
      { at: [3.3, 0.7, 0.9], r: 1.08, back: [0.3, 0.6, 0.8] },
      { at: [4.9, 0.7, -0.4], r: 1.04, back: [0.8, 0.2, 0.7] },
      { at: [4.4, 1.2, -2.0], r: 1.0, back: [0.6, 1, -0.4] },
      { at: [2.2, 1.9 + heave, -1.7], r: 0.98, back: [0, 0.4, -1] },
      { at: [0.2, 2.2 + heave, -1.0], r: 0.96, back: [-0.2, 0.2, -1] },
      { at: [-1.9, 1.5, -1.2], r: 0.94, back: [-0.8, 0.4, -0.6] },
      { at: [-2.7, 0.7, -2.4], r: 0.92, back: [-1, 0.4, 0] },
      { at: [-1.2, 1.0, -3.8], r: 0.9, back: [0, 1, -0.6] },
      { at: [1.4, 2.6, -3.9], r: 0.88, back: [0, 1, 0] },
      { at: [3.7, 3.4 + heave, -3.4], r: 0.86, back: [0.3, 1, 0] },
      { at: [5.6, 2.2, -3.2], r: 0.88, back: [0.8, 0.8, 0], mist: 0.12 },
      { at: [6.6, 0.8, -3.4], r: 0.95, back: [0.4, 1, 0], mist: 0.5 },
      { at: [8, 0.6, -3.4], r: 0.9, mist: 1 },
    ],
  }
}

// Head first, and the rest of it right behind
export function dropping(s: Stance): Shape {
  const at: V3 = [1.2, 3.7, 1.7]
  return {
    at, turn: [58, -44, 16],
    bends: [
      { at, r: 1.04, back: [0.8, 0.5, 0] },
      { at: [1.9, 5.0, 1.1], r: 1.04, back: [1, 0.2, 0] },
      { at: [1.6, 6.6, 0.4], r: 1.02, back: [1, 0, 0] },
      { at: [2.8, 7.2, -0.4], r: 1.0, back: [0.4, 1, 0] },
      { at: [4.6, 5.6, -1.4], r: 0.96, back: [1, 0.2, 0] },
      { at: [4.4, 3.0, -2.0], r: 0.92, back: [1, -0.6, 0] },
      { at: [3.2, 3.6, -2.8], r: 0.9, back: [-1, -0.4, 0] },
      { at: [2.6, 6.0, -3.2], r: 0.88, back: [-1, 0.2, 0] },
      { at: [0.4, 7.6, -3.4], r: 0.86, back: [0, 1, 0] },
      { at: [-1.6, 5.8, -3.6], r: 0.84, back: [-1, 0, 0], mist: 0.12 },
      { at: [-2.4, 4.0 + wave(s, 0.1), -3.8], r: 0.86, back: [-1, 0, 0], mist: 0.45 },
      { at: [-3.4, 3.2, -3.8], r: 0.9, mist: 1 },
    ],
  }
}

// Around the tallest rock, three times, and then its chin on the ground
export const ROCK: Rock = { at: [2.1, -0.3, -1.6], tall: 6.1 }
export function coiled(s: Stance): Shape {
  const down = Math.min(1, s.wound / 3)
  const rise = s.breath * 0.07
  const at: V3 = [0.75 - down * 0.35, 2.9 - down * 1.78 + rise * 0.4, 1.8]
  const [cx, , cz] = ROCK.at
  const loops = Math.max(3, Math.round(s.wound * 8))
  const winding = Array.from({ length: loops }, (_, i): Bend => {
    const share = i / 24
    const angle = (0.1 - share * 3) * TAU
    const [x, z] = [Math.cos(angle), Math.sin(angle)]
    const wide = 2.12 - share * 0.34 + rise
    return { at: [cx + x * wide, 0.62 + share * 4.3 + rise * (1 + share), cz + z * wide], back: [x * 0.8, 0.8, z * 0.8], r: 0.92 - share * 0.26 }
  })
  const [last] = winding.slice(-1)
  const top = last!.at[1]
  return {
    at, turn: [6 + down * 2 + wave(s, 0.8), -48, 5 * down], rock: ROCK,
    bends: [
      { at, r: 1.02, back: [0, 1, 0] },
      { at: [at[0] + 1.3, at[1] + 0.12 * (1 - down) + 0.02, 1.7], r: 1.0, back: [0, 1, 0.2] },
      ...winding,
      { at: [cx + 2.6, top + 1.1, cz - 1.2], r: 0.7, mist: 0.4 },
      { at: [cx + 3.6, top + 1.7, cz - 1.4], r: 0.72, mist: 0.75 },
      { at: [cx + 4.8, top + 2, cz - 1.4], r: 0.7, mist: 1 },
    ],
  }
}
