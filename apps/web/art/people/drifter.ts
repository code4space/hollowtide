import type { V3 } from '../kit/math.ts'
import { paint, Rig, type Material } from '../kit/rig.ts'

// What the body does. Shares run from 0 to 1.
export interface Stance {
  // One turn is two steps, left out it stands
  stride?: number
  breath?: number
  kneel?: number
  sit?: number
  // Hands go out and down
  reach?: number
  // Raises one arm, the value swings the hand
  wave?: number
  // Lifts something found
  hold?: number
  nod?: number
}

const coat = paint('#3d6f9a')
const coatDark = paint('#2c5680')
const lining = paint('#24446a')
const hair = paint('#6d3f4a', { grain: 0.05 }, ([x, y]) => (Math.abs(Math.sin(x * 9 + y * 2.2)) < 0.22 ? hairDark : null))
const hairDark = paint('#4b2a40')
const skin = paint('#e3a184')
const blush = paint('#d98474')
const leather = paint('#8a5a44')
const leatherDark = paint('#6a4038')
const buckle = paint('#e8b04a', { gloss: 0.5 })
const trouser = paint('#6b5a66')
const boot = paint('#4a3345', { gloss: 0.2 })
const scarf = paint('#d9593f')
const scarfDark = paint('#b2433b')
const ochre = paint('#e8b04a')
const checks = (x: number, y: number) => Math.abs(((x * 2.4 + 9) % 1) - 0.5) < 0.13 || Math.abs(((y * 2.4 + 9) % 1) - 0.5) < 0.13
const patchRed = paint('#d9593f', {}, ([x, y]) => (checks(x, y) ? ochre : null))
const patchSage = paint('#8fb07a')
const knit = paint('#f0e2c4')

const HIP = 0.92
const [SITTING, KNEELING] = [0.2, 0.5]
const TAU = Math.PI * 2
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const between = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

function limbs(k: Rig, hip: V3, knee: V3, foot: V3, toe = 0) {
  k.limb(hip, knee, 0.18, 0.16, trouser)
  k.limb(knee, foot, 0.16, 0.13, trouser)
  k.limb(between(knee, foot, 0.42), foot, 0.17, 0.17, boot)
  k.ring(between(knee, foot, 0.42), 0.17, 0.045, leatherDark)
  k.box([foot[0], foot[1] - 0.04, foot[2] + 0.1], [0.15, 0.1, 0.25], 0.08, boot, [toe, 0, 0])
}

function legs(k: Rig, { stride, kneel = 0, sit = 0 }: Stance, hip: number) {
  for (const side of [1, -1] as const) {
    const phase = stride === undefined ? 0 : stride * TAU + (side === 1 ? 0 : Math.PI)
    const [swing, lift] = stride === undefined ? [0, 0] : [Math.sin(phase), Math.max(0, Math.cos(phase))]
    const walk = { knee: [side * 0.22, hip * 0.52 + lift * 0.1, swing * 0.26 + lift * 0.18] as V3, foot: [side * 0.23, 0.14 + lift * 0.24, swing * 0.5 - lift * 0.1] as V3 }
    const down = side === 1
      ? { knee: [0.24, 0.52, 0.42] as V3, foot: [0.25, 0.14, 0.4] as V3 }
      : { knee: [-0.24, 0.16, 0.16] as V3, foot: [-0.24, 0.14, -0.36] as V3 }
    const flat = { knee: [side * 0.26, 0.34, 0.56] as V3, foot: [side * 0.32, 0.15, 0.98] as V3 }
    const [knee, foot] = (['knee', 'foot'] as const).map((part) => between(between(walk[part], down[part], kneel), flat[part], sit)) as [V3, V3]
    limbs(k, [side * 0.2, hip, 0], knee, foot, stride === undefined ? sit * -50 : swing * -16 + lift * 14)
  }
}

function sleeve(k: Rig, side: 1 | -1, elbow: V3, hand: V3, cloth: Material) {
  k.tube([[side * 0.36, 0.86, 0], elbow, hand], 0.17, 0.13, cloth)
  k.ring(between(elbow, hand, 0.82), 0.125, 0.045, knit, [0, 0, 0])
  k.ball([hand[0] + (hand[0] - elbow[0]) * 0.22, hand[1] + (hand[1] - elbow[1]) * 0.22, hand[2] + (hand[2] - elbow[2]) * 0.22], 0.115, skin)
}

function arms(k: Rig, { stride, kneel = 0, sit = 0, reach = 0, wave, hold = 0 }: Stance) {
  for (const side of [1, -1] as const) {
    const swing = stride === undefined ? 0 : -Math.sin(stride * TAU + (side === 1 ? 0 : Math.PI))
    const loose: [V3, V3] = [[side * 0.56, 0.5, swing * 0.2 - 0.02], [side * 0.53, 0.18, swing * 0.44 + 0.1]]
    const lap: [V3, V3] = [[side * 0.55, 0.42, 0.14], [side * 0.3, 0.22, 0.52]]
    const out: [V3, V3] = [[side * 0.46, 0.52, 0.36], [side * 0.22, 0.36, 0.76]]
    const high: [V3, V3] = [[side * 0.62, 1.16, 0.12], [side * 0.36, 1.92, 0.2]]
    const calm = Math.max(sit, kneel * 0.8)
    const pose = ([0, 1] as const).map((i) => between(between(between(loose[i], lap[i], calm), out[i], reach), high[i], hold)) as [V3, V3]
    if (wave !== undefined && side === 1) sleeve(k, side, [0.72, 1.02, 0.06], [0.74 + wave * 0.2, 1.42, 0.12], coat)
    else sleeve(k, side, ...pose, side === 1 ? coat : coatDark)
  }
}

function torso(k: Rig, { stride, kneel = 0, sit = 0 }: Stance) {
  const sway = stride === undefined ? 0 : Math.sin(stride * TAU * 2) * 0.05
  const low = Math.max(kneel * 0.7, sit)
  const hem = lerp(-0.25, -0.04, low)
  k.soft(0.13, () => {
    k.limb([0, 0.84, 0], [0, 0.22, 0], 0.33, 0.38, coat)
    k.limb([0, 0.24, 0], [0, lerp(-0.06, 0, low), -0.04 + sway - low * 0.06], 0.38, 0.44, coat)
    k.box([0, hem, -0.05 + sway * 1.4 - low * 0.08], [0.56, 0.12, 0.48], 0.06, coat)
  })
  k.box([0, hem - 0.1, -0.05 + sway * 1.4 - low * 0.08], [0.48, 0.06, 0.4], 0.04, lining)
  // Buttons, belt, and what tore
  k.ring([0, 0.2, 0], 0.4, 0.055, leather)
  k.box([0.02, 0.2, 0.42], [0.08, 0.08, 0.04], 0.03, buckle)
  for (const y of [0.42, 0.62]) k.ball([0.03, y, 0.36], 0.045, buckle)
  k.box([0.28, -0.1, 0.42], [0.14, 0.14, 0.05], 0.03, patchRed, [-8, 14, 7])
  k.box([-0.24, 0.5, -0.32], [0.14, 0.13, 0.05], 0.03, patchSage, [8, 24, -8])
  k.box([-0.4, -0.08, -0.26], [0.13, 0.13, 0.05], 0.03, patchRed, [8, 50, 6])
  // The satchel hangs on the left, its strap across
  k.limb([0.28, 0.86, 0.22], [-0.38, 0.12, 0.3], 0.05, 0.05, leather)
  k.limb([0.28, 0.86, -0.2], [-0.38, 0.12, -0.3], 0.05, 0.05, leather)
  const [bx, by, bz] = [-0.52, -0.02 + low * 0.14, 0.02 - sway * 1.6]
  k.box([bx, by, bz], [0.14, 0.21, 0.27], 0.07, leather, [0, 0, -6])
  k.box([bx - 0.07, by + 0.08, bz], [0.11, 0.14, 0.28], 0.05, leatherDark, [0, 0, -6])
  k.ball([bx - 0.19, by - 0.03, bz], 0.05, buckle)
}

function head(k: Rig, { stride, breath = 0, nod = 0 }: Stance) {
  const sway = stride === undefined ? breath * 0.04 : Math.sin(stride * TAU * 2 + 0.8) * 0.07
  k.at({ pos: [0, 0.96, 0.02], rot: [nod * 26, 0, 0] }, () => {
    k.limb([0, -0.04, 0], [0, 0.2, 0.02], 0.14, 0.14, skin)
    k.soft(0.1, () => {
      k.ball([0, 0.56, 0.03], [0.47, 0.45, 0.45], skin)
      k.ball([0, 0.36, 0.14], [0.3, 0.22, 0.29], skin)
    })
    k.both(() => {
      k.ball([0.47, 0.5, 0], [0.07, 0.12, 0.09], blush)
      k.ball([0.29, 0.4, 0.36], [0.1, 0.06, 0.05], blush)
      k.eye([0.19, 0.53, 0.47], [0.2, 0, 1], [0.075, 0.12], { style: 'dot', iris: '#2b2140', dark: '#20183a' })
      k.limb([0.3, 0.76, 0.41], [0.12, 0.79, 0.46], 0.032, 0.026, hairDark)
    })
    k.ball([0, 0.43, 0.49], [0.055, 0.045, 0.05], blush)
    k.line([[-0.07, 0.31, 0.44], [0, 0.285, 0.45], [0.08, 0.32, 0.44]], '#8a4550', [0, 0, 1], 1)
    // Cut with a knife, on a boat, in a wind
    k.soft(0.09, () => {
      k.ball([0, 0.74, -0.08], [0.52, 0.4, 0.5], hair)
      k.ball([0, 0.52, -0.2], [0.5, 0.42, 0.36], hair)
      for (const [x, y, z, dx, dy, dz] of [
        [0.3, 0.98, 0.3, 0.02, 0.72, 0.54], [0.06, 1.02, 0.34, -0.16, 0.74, 0.55], [-0.2, 0.98, 0.3, -0.4, 0.7, 0.42], [0.42, 0.86, 0.14, 0.48, 0.5, 0.26], [-0.42, 0.86, 0.12, -0.52, 0.44, 0.2],
      ] as const) k.limb([x, y, z], [dx + sway, dy, dz], 0.16, 0.05, hair)
      for (const [x, y, z] of [[-0.42, 0.34, -0.2], [-0.2, 0.24, -0.4], [0.1, 0.2, -0.43], [0.38, 0.3, -0.26]] as const) k.limb([x * 0.86, y + 0.2, z * 0.86], [x * 1.1 - sway, y - 0.12, z * 1.08], 0.15, 0.03, hair)
      k.limb([-0.06, 1.1, -0.06], [-0.3 - sway * 2, 1.27, -0.16], 0.12, 0.02, hair)
      k.limb([0.1, 1.12, 0], [-0.06 - sway * 2, 1.33, -0.04], 0.1, 0.02, hair)
    })
  })
  // Two ends of a long scarf
  k.ball([0, 1.0, 0.02], [0.37, 0.17, 0.35], scarf)
  k.ball([0, 0.94, 0.05], [0.32, 0.13, 0.33], scarfDark)
  k.tube([[0.16, 0.98, -0.28], [0.22 + sway, 0.72, -0.48], [0.2 + sway * 3, 0.42, -0.56 - Math.abs(sway) * 2]], 0.11, 0.08, scarf)
  k.tube([[0.06, 0.96, -0.3], [0.02 + sway, 0.78, -0.46], [0.0 + sway * 2, 0.6, -0.52]], 0.1, 0.07, scarfDark)
}

export function drifter(stance: Stance = {}) {
  const { stride, breath = 0, kneel = 0, sit = 0, reach = 0 } = stance
  const bob = stride === undefined ? 0 : Math.abs(Math.cos(stride * TAU)) * 0.07 - 0.04
  const hip = lerp(lerp(HIP, KNEELING, kneel), SITTING, sit)
  const lean = (stride === undefined ? 0 : 5) + kneel * 10 + reach * 12 - sit * 4
  const k = new Rig()
  legs(k, stance, hip + bob)
  k.at({ pos: [0, hip + bob + breath * 0.018, 0], rot: [lean, 0, stride === undefined ? 0 : Math.sin(stride * TAU) * 2.5] }, () => {
    torso(k, stance)
    arms(k, stance)
    head(k, stance)
  })
  return k
}

export type Facing = 'side' | 'front' | 'back'
export const FACINGS: Record<Facing, number> = { side: 62, front: 16, back: 164 }
export const STEPS = 8

const walk = Array.from({ length: STEPS }, (_, i): Stance => ({ stride: i / STEPS }))
export interface Frame { name: string; facing: Facing; stance: Stance; blink?: boolean }
const each = (facing: Facing, name: string, stances: readonly Stance[]) => stances.map((stance, i): Frame => ({ name: `drifter-${facing}-${name}-${i}`, facing, stance }))

export const DRIFTER_FRAMES: readonly Frame[] = [
  ...(['side', 'front', 'back'] as const).flatMap((facing) => [
    ...each(facing, 'walk', walk),
    ...each(facing, 'idle', [{}, { breath: 1 }]),
  ]),
  ...(['side', 'front'] as const).map((facing): Frame => ({ name: `drifter-${facing}-blink-0`, facing, stance: {}, blink: true })),
  ...each('side', 'kneel', [{ kneel: 1, nod: 0.3 }, { kneel: 1, reach: 1, nod: 0.6 }, { kneel: 1, reach: 0.72, nod: 0.6, breath: 1 }]),
  ...each('front', 'wave', [{ wave: -0.6 }, { wave: 1 }]),
  ...each('front', 'hold', [{ hold: 1, nod: -0.35 }]),
  ...each('side', 'sit', [{ sit: 1 }, { sit: 1, breath: 1 }]),
]
