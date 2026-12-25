import type { V2, V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { lifebuoy, tipOf } from '../outfits/tide.ts'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const patch = (color: Material, wide: number, tall: number, rise = 0): Material['mark'] => ([x, y, z]) => (z > 0 && (x / wide) ** 2 + ((y - rise) / tall) ** 2 < 1 ? color : null)

const spire = (k: Rig, turns: number, wide: number, rise: number, thick: number, shell: Material) =>
  k.tube(steps(Math.round(turns * 9)).map((t): V3 => {
    const reach = wide * (1 - t) ** 0.85
    return [Math.sin(t * turns * TAU) * reach, rise * t, Math.cos(t * turns * TAU) * reach]
  }), thick, thick * 0.22, shell)

// Half way into its own move, or at the height of it
export const early = (p: Pose) => (p.special > 0 && p.special < 0.7 ? 1 : 0)
export const late = (p: Pose) => (p.special >= 0.7 ? 1 : 0)
export type Pull = readonly [amount: number, target: V3]
export const drawn = (from: V3, ...pulls: Pull[]) => pulls.reduce<V3>((at, [amount, target]) => at.map((v, i) => v + (target[i]! - v) * amount) as V3, from)

const cancelLean = (k: Rig, p: Pose, build: () => void) => k.at({ rot: [p.wind * 9 + p.hurt * 14 - p.strike * 16, 0, 0] }, build)

const cream = paint('#f6e7c6')
const fur = paint('#2f8fb8', { gloss: 0.15 })
const furBib = paint('#2f8fb8', { gloss: 0.15 }, patch(cream, 0.66, 0.85, -0.1))
const nose = paint('#3a2a48', { gloss: 0.4 })
const coral = paint('#e0705a', { gloss: 0.3 })
const coralCoil = paint('#e0705a', { gloss: 0.3 }, ([, , z]) => (z < -0.3 && z > -0.72 ? coralLip : null))
const coralLip = paint('#fbd3a2', { gloss: 0.2 })
const fin = paint('#f2a65a', {}, ([x, y]) => (Math.abs(Math.sin(Math.atan2(x, y) * 5)) < 0.2 ? finRib : null))
const finRib = paint('#d97a45')

const gullet = paint('#7a2f4a')

// Otter pup hooded in a spiral shell
const brinepup: Creature = {
  id: 'brinepup', size: 0.8, gait: 'hop', head: { at: [0, 1.3, 0.2], r: 0.85 },
  build(k, p) {
    const [hidden, salute] = [early(p), late(p)]
    const sway = wave(p, 0.12) + p.joy * wave(p, 0.22, 0.1)
    const sink = hidden * 0.34 + p.sleep * 0.24 + p.rest * 0.08 + p.sad * 0.05 - salute * 0.05
    const hood = hidden * 0.2 + p.sleep * 0.1 + p.sad * 0.07 - salute * 0.04
    const tail: V3[] = [
      [0, 0.32, -0.35], drawn([0.05, 0.25, -0.75], [p.sleep, [0.42, 0.2, -0.66]]), drawn([sway, 0.42, -1.05], [p.sleep, [0.8, 0.17, -0.4]], [p.sad, [0, 0.14, -1.1]], [salute, [0, 0.62, -0.98]]),
      drawn([sway * 1.8, 0.72, -1.15], [p.sleep, [0.88, 0.17, 0.02]], [p.sad, [0.05, 0.13, -1.38]], [salute, [0, 1.02, -1.02]], [p.joy, [sway * 2.4, 0.9, -1.08]]),
    ]
    k.soft(0.16, () => {
      k.ball([0, 0.55, 0], [0.48, 0.52, 0.44], furBib)
      k.at({ pos: [0, -sink, 0] }, () => k.ball([0, 1.2, 0.18], [0.6, 0.47, 0.5], fur))
      k.both(() => k.limb([0.25, 0.25, 0.1], [0.3, 0.09, 0.32], 0.17, 0.14, fur))
      k.tube(tail, 0.22, 0.1, fur)
    })
    k.both((side) => {
      const reach = p.strike * (side === 1 ? 0.5 : 0.2)
      const hand = drawn([0.42 - p.wind * 0.2, 0.62 + reach + p.cast * 0.5, 0.46 + reach], [p.sleep, [0.2, 0.42, 0.5]], [p.eat, [0.15, 0.84, 0.72]], [p.joy, [0.74, 1.02 + wave(p, 0.12, side * 0.2), 0.3]], [p.sad, [0.4, 0.44, 0.36]], [hidden, [0.34, 0.82, 0.62]])
      if (salute && side === 1) k.tube([[0.4, 0.8, 0.15], [0.94, 1.0, 0.1], [0.62, 1.42, 0.5]], 0.14, 0.12, fur)
      else k.limb([0.4, 0.78, 0.15], hand, 0.14, 0.12, fur)
      k.at({ pos: [0, -sink, 0] }, () => {
        k.plate([[0, 0], [0.34, 0.12], [0.4, 0.34], [0.12, 0.26]], 0.05, fin, { pos: [0.52, 1.18, 0.05], rot: [0, -20, wave(p, 8) - p.hurt * 40 - p.sad * 34 - p.sleep * 30 - hidden * 44 + p.joy * 16 + salute * 18] })
        k.ball([0.11, 1.07, 0.66], [0.15, 0.12, 0.12], cream)
        k.eye([0.29, 1.26, 0.62], [0.4, 0.05, 1], 0.13, { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#3a5fa8', look: [0, p.sad * -0.6] })
      })
    })
    k.plate([[0, 0], [0.3, 0.22], [0.24, 0.48], [0, 0.34], [-0.24, 0.48], [-0.3, 0.22]], 0.06, fin, { pos: drawn([sway * 1.8, 0.75, -1.15], [p.sleep, [0.88, 0.16, 0.06]], [p.sad, [0.05, 0.13, -1.4]], [salute, [0, 1.04, -1.02]], [p.joy, [sway * 2.4, 0.93, -1.08]]), rot: [-20 + p.sleep * 96 - p.sad * 62 + salute * 14, 0, 0] })
    k.at({ pos: [0, -sink, 0] }, () => {
      k.ball([0, 1.17, 0.74], [0.09, 0.06, 0.06], nose)
      k.ball([0, 0.97, 0.66], [0.09, 0.07, 0.07], cream)
      if (p.joy || (p.eat && p.eat < 1)) k.ball([0, 0.99, 0.72], [0.1, 0.08, 0.05], gullet)
      k.at({ pos: [0, 1.2 - hood, 0.1 + hidden * 0.12], rot: [hidden * 52 + p.sleep * 12 + p.sad * 6, 0, 0] }, () => k.at({ pos: [0, -1.2, -0.1] }, () => {
        k.ball([0, 1.32, -0.08], [0.62, 0.55, 0.5], coral, [-14, 0, 0])
        k.ring([0, 1.3, 0.2], 0.56, 0.075, coralLip, [58, 0, 0])
        k.at({ pos: [0, 1.6, -0.2], rot: [-42, 0, 0] }, () => spire(k, 2.4, 0.3, 0.72, 0.25, coralCoil))
      }))
      k.wear([0, 1.24, 0.12], 0.5)
    })
    if (k.skin) k.at({ pos: [0, 0.46 - p.sleep * 0.08, 0.03], rot: [78, 0, 0] }, () => lifebuoy(k, 0.5, 0.17, false))
  },
}

const clamFan = steps(16).map((t, i): V2 => {
  const angle = (t - 0.5) * 2.5
  const reach = i % 2 ? 1.22 : 1.1
  return [Math.sin(angle) * reach * 0.62, Math.cos(angle) * reach * 0.86 - 0.5]
})
const clamRibs = ([x, y]: V3) => (Math.abs(Math.sin(Math.atan2(x, y + 0.5) * 5.6)) < 0.3 ? clamRib : y < -0.28 ? clamRib : null)
const clam = paint('#fbe3c4', { gloss: 0.2 }, clamRibs)
const clamRib = paint('#e58a6c')
const strap = paint('#7a5a4a')

const ringing = paint('#c9fbff', { glow: true })
const shrimp = paint('#ff9d86', { gloss: 0.3 })

// Otter squire behind half a clam
const brinehelm: Creature = {
  id: 'brinehelm', size: 0.92, gait: 'hop', head: { at: [0, 2.0, 0.25], r: 0.85 },
  build(k, p) {
    const [braced, rung] = [early(p), late(p)]
    const sway = wave(p, 0.12) + p.joy * wave(p, 0.14)
    const bash = p.strike * 0.45 - p.wind * 0.25
    const sit = p.sleep * 0.42 + p.rest * 0.4 + braced * 0.2
    const seated = Math.min(1, sit * 2.4)
    const bow = p.sleep * 12 - rung * 6
    k.at({ pos: [0, -sit, 0] }, () => {
      k.soft(0.14, () => {
        k.ball([0, 0.72, -0.04], [0.42, 0.42, 0.36], furBib)
        k.ball([0, 1.15, 0.02], [0.4, 0.42, 0.34], furBib)
        k.ball([0, 1.72, 0.18], [0.46, 0.4, 0.42], fur)
        k.both((side) => k.tube([[0.24, 0.6, 0], drawn([0.36, 0.32, 0.06 - side * 0.12], [seated, [0.42, 0.34 + sit, 0.4]]), drawn([0.38, 0.1, -side * 0.16], [seated, [0.44, 0.12 + sit, 0.62]])], 0.2, 0.13, fur))
        k.tube([[0, 0.5, -0.3], drawn([0.05, 0.25, -0.65], [seated, [0.05, 0.62, -0.7]]), drawn([sway, 0.2, -1.05], [seated, [0.1, 0.92, -1.05]]), drawn([sway * 2, 0.42, -1.35], [seated, [0.1, 0.96, -1.35]], [p.sad, [0, 0.16, -1.45]], [p.joy, [sway * 2, 0.72, -1.3]])], 0.22, 0.1, fur)
      })
    })
    k.both((side) => k.limb(drawn([0.38, 0.09, 0.02 - side * 0.16], [seated, [0.44, 0.13, 0.62]]), drawn([0.42, 0.07, 0.22 - side * 0.16], [seated, [0.48, 0.26, 0.8]]), 0.12, 0.13, fur))
    k.at({ pos: [0, 1.4 - sit, 0], rot: [bow, 0, p.sleep * 9] }, () => k.at({ pos: [0, -1.4, 0] }, () => {
      k.both(() => {
        k.ball([0.1, 1.6, 0.58], [0.13, 0.11, 0.11], cream)
        k.eye([0.22, 1.77, 0.54], [0.4, 0.02, 1], [0.1, 0.13], { style: p.sad || p.rest ? 'calm' : braced ? 'angry' : 'bold', iris: '#3a5fa8', tilt: 8, look: [0, p.sad * -0.6] })
      })
      k.ball([0, 1.69, 0.66], [0.08, 0.06, 0.06], nose)
      k.ball([0, 1.51, 0.56], [0.08, 0.07, 0.07], cream)
      if (p.joy || rung || (p.eat && p.eat < 1)) k.ball([0, 1.53, 0.62], [0.09, 0.07, 0.05], gullet)
    }))
    k.plate([[0, 0], [0.32, 0.22], [0.26, 0.52], [0, 0.36], [-0.26, 0.52], [-0.32, 0.22]], 0.06, fin, { pos: drawn([sway * 2, 0.44, -1.36], [seated, [0.1, 0.55, -1.36]], [p.sad, [0, 0.16, -1.47]], [p.joy, [sway * 2, 0.74, -1.3]]), rot: [-35 - p.sad * 45, 0, 0] })
    k.at({ pos: [0, 1.4 - sit, 0], rot: [bow, 0, p.sleep * 9] }, () => k.at({ pos: [0, -1.4 - p.sleep * 0.06, 0] }, () => {
      k.ball([0, 1.92, 0.04], [0.52, 0.38, 0.5], coral, [-10, 0, 0])
      k.ring([0, 1.88, 0.1], 0.5, 0.065, coralLip, [16, 0, 0])
      k.cone([0, 2.02, 0.52], [0, 1.82, 0.68], 0.1, coralLip)
      k.at({ pos: [0, 1.98, -0.22], rot: [-78, 0, 0] }, () => spire(k, 2.4, 0.22, 0.95, 0.26, coralCoil))
      const crest = 0.85 - (p.sad + p.sleep) * 0.5 + (p.joy + rung) * 0.12
      for (const [y, z, tall] of [[2.24, 0.3, 0.3], [2.3, 0.02, 0.42], [2.26, -0.28, 0.46], [2.14, -0.58, 0.4]] as V3[]) k.cone([0, y, z], [0, y + tall * crest, z - tall * (0.6 + (p.sad + p.sleep) * 0.3)], 0.1, coralLip)
      k.both(() => k.plate([[-0.12, 0.06], [0.14, 0.06], [0.1, -0.34], [-0.02, -0.42]], 0.07, coral, { pos: [0.47, 1.86, 0.2], rot: [0, 72, 0] }))
      k.wear([0, 1.84, 0.1], 0.46)
    }))
    k.at({ pos: [0, -sit, 0] }, () => k.tube([
      [0.4, 1.3, 0.02],
      drawn([0.66, 1.02, -0.02 + p.wind * -0.2], [p.eat, [0.6, 1.0, 0.3]], [p.sleep, [0.5, 0.96, 0.3]], [p.joy, [0.78, 1.44, 0.1]], [rung, [0.74, 1.02, -0.2]]),
      drawn([0.62, 0.86 + p.cast * 0.6, 0.3 + p.strike * 0.2], [p.eat, [0.22, 1.12, 0.72]], [p.sleep, [0.1, 1.0, 0.62]], [p.joy, [0.76, 1.94, 0.3]], [p.sad, [0.5, 0.6, 0.12]], [p.rest, [0.5, 0.86, 0.6]], [braced, [0.24, 1.0, 0.6]], [rung, [0.86, 0.84, -0.34]]),
    ], 0.13, 0.12, fur))
    // Shield, bowl, blanket or doorstop
    const clamAt = drawn([-0.55, 1.02 + wave(p, 0.03), 0.72 + bash], [p.eat, [-0.05, 1.12, 0.78]], [p.sleep, [-0.2, 0.58, 0.86]], [p.joy, [-0.72, 1.98 + wave(p, 0.08), 0.42]], [p.sad, [-0.6, 0.5, 0.42]], [p.rest, [-0.62, 0.52, 0.5]], [braced, [-0.14, 0.92, 0.84]], [rung, [-0.66, 1.28, 1.08]])
    k.tube([drawn([-0.4, 1.3, 0.05], [sit, [-0.4, 0.3, 0.05]]), drawn([-0.62, 1.05, 0.2], [p.joy, [-0.7, 1.5, 0.12]], [sit, [-0.62, 0.05, 0.2]], [p.eat, [-0.56, 1.0, 0.36]]), [clamAt[0], clamAt[1] + 0.03 - wave(p, 0.03), clamAt[2] - 0.17]], 0.13, 0.12, fur)
    k.at({ pos: clamAt, rot: [-p.eat * 78 - p.sleep * 16 - p.rest * 10, -14 + (p.eat + braced) * 20, 6 - p.hurt * 25 + p.sad * 30 + p.joy * wave(p, 14)] }, () => {
      k.plate(clamFan, 0.06, clam)
      k.ball([0, 0.02, 0.02], [0.5, 0.5, 0.2], clam)
      if (p.eat && p.eat < 1) k.tube([[-0.16, 0.0, 0.22], [0, 0.12, 0.27], [0.14, 0.04, 0.24], [0.1, -0.08, 0.22]], 0.08, 0.04, shrimp)
      if (k.skin) lifebuoy(k, 0.5, 0.12)
      if (rung) for (const [reach, wide] of [[0.78, 0.17], [1.02, 0.14]] as const) for (const turn of [0.5 - wide, 0.5 + wide, 1]) {
        k.tube(steps(5).map((t): V3 => { const a = (turn + (t - 0.5) * wide) * TAU; return [Math.sin(a) * reach, Math.cos(a) * reach, 0.1] }), 0.035, 0.035, ringing)
      }
    })
    k.at({ pos: [0, -sit, 0] }, () => k.tube([[0.34, 1.42, 0.16], [0, 1.12, 0.36], [-0.34, 0.8, 0.2]], 0.05, 0.05, strap))
  },
}

const grizzle = paint('#e8edf0')
const navy = paint('#2b6f9c', { gloss: 0.1 })
const flame = paint('#c9583f', { gloss: 0.3 })
const nautilus = paint('#f7e6c8', { gloss: 0.35 }, ([x, y]) => (Math.abs(y - 0.5) < 0.24 + x * 0.1 ? flame : null))
const cuirass = paint('#f7e6c8', { gloss: 0.35 }, ([x, y, z]) => (y > -0.55 && Math.sin(Math.atan2(x, z) * 7) > 0.35 + y * 0.35 ? flame : null))
const foam = paint('#effaf6')
const surge = paint('#3fa7cf', { gloss: 0.4 })
const stillWater = paint('#2d6c98', { gloss: 0.4 }, ([x, y]) => (Math.abs(Math.hypot(x * 1.1, y) - 0.62) < 0.06 ? deep : null))
const deep = paint('#1f5f94')
const swirl = (turn: number) => paint('#3fa7cf', { gloss: 0.3 }, ([x, y]) => {
  const arm = (((Math.atan2(y, x) / TAU) * 3 + Math.hypot(x, y) * 1.9 + turn) % 1 + 1) % 1
  return arm < 0.24 ? foam : arm > 0.7 ? deep : null
})

// The shield let loose, all round its feet
function maelstrom(k: Rig, p: Pose) {
  k.at({ pos: [0.02, 0.06, 0.06], rot: [-90, 0, 0] }, () => k.ball([0, 0, 0], [1.12, 1.12, 0.05], swirl(p.t)))
  for (let i = 0; i < 6; i++) {
    const at = (s: number, reach: number, y: number): V3 => {
      const angle = (i / 6 + p.t) * TAU + s
      return [0.02 + Math.cos(angle) * reach, y, 0.06 + Math.sin(angle) * reach]
    }
    k.tube([at(0, 1.08, 0.06), at(0.3, 1.1, 0.16), at(0.6, 1.08, 0.3), at(0.82, 1.0, 0.42)], 0.1, 0.17, surge)
    k.tube([at(0.72, 1.02, 0.5), at(0.95, 0.96, 0.52), at(1.08, 0.9, 0.38)], 0.1, 0.05, foam)
  }
}

// Old sea otter with a whirlpool shield
const maelshield: Creature = {
  id: 'maelshield', size: 1, head: { at: [0, 1.95, 0.5], r: 0.85 },
  build(k, p) {
    const [spun, drained] = [early(p), late(p)]
    const bash = p.strike * 0.4 - p.wind * 0.2
    const whirl = p.sad || p.sleep ? stillWater : swirl(p.t + p.strike * 0.3 + spun * 0.4)
    const planted = Math.max(p.sleep, p.rest)
    k.soft(0.14, () => {
      k.both(() => {
        k.limb([0.42, 0.55, 0], [0.52 + drained * 0.1, 0.16, 0.1], 0.3, 0.22, navy)
        k.limb([0.52 + drained * 0.1, 0.12, 0.12], [0.56 + drained * 0.12, 0.12, 0.38], 0.17, 0.17, navy)
      })
      k.ball([0, 1.85, 0.5], [0.46, 0.42, 0.42], grizzle)
      k.tube([[0, 0.4, -0.5], [0.05, 0.2, -0.95], drawn([wave(p, 0.12), 0.18, -1.35], [p.joy, [wave(p, 0.2), 0.5, -1.25]])], 0.28, 0.14, navy)
    })
    k.ball([0, 1.02, 0.02], [0.78, 0.74, 0.62], cuirass)
    steps(17).slice(0, -1).forEach((t) => {
      const point = (s: number): V3 => {
        const angle = (1 - s) * TAU * 1.5 - 4
        const reach = 0.08 + s * 0.6
        return [0, 1.55 + Math.cos(angle) * reach, -0.68 + Math.sin(angle) * reach]
      }
      k.limb(point(t), point(t + 1 / 17), 0.12 + t * 0.38, 0.12 + (t + 1 / 17) * 0.38, nautilus)
    })
    k.ring([0, 1.58, 0.36], 0.4, 0.1, coralLip, [24, 0, 0])
    const droop = p.sad * 0.16 + p.sleep * 0.05 - (p.joy + drained) * 0.24
    k.both(() => {
      k.ball([0.14, 1.74, 0.86], [0.18, 0.14, 0.13], grizzle)
      k.tube([[0.12, 1.7, 0.96], [0.34, 1.6 - droop * 0.4, 0.94], [0.44 - p.sad * 0.12, 1.4 - droop, 0.88 + wave(p, 0.02)]], 0.08, 0.02, foam)
      k.limb([0.1, 2.07 - p.sad * 0.02, 0.9], [0.36, 2.12 - p.sad * 0.12 + (p.joy + drained) * 0.06, 0.78], 0.07, 0.05, foam)
      k.eye([0.21, 1.96, 0.87], [0.35, 0.02, 1], [0.1, 0.1], { style: 'calm', iris: '#2f6fa8', tilt: 14, look: [0, p.sad * -0.6] })
      k.ball([0.44, 2.05, 0.35], [0.12, 0.13, 0.08], navy)
    })
    k.ball([0, 1.84, 1.0], [0.11, 0.08, 0.07], nose)
    if (p.joy || drained || (p.eat && p.eat < 1)) k.ball([0, 1.62, 0.93], [0.11, 0.08, 0.06], gullet)
    k.wear([0, 1.9, 0.5], 0.52, [16, 0, 0])
    const fist = drawn([0.95, 0.68 + p.cast * 0.7, 0.5 + p.strike * 0.3], [planted, [0.16, 1.24, 1.02]], [p.eat, [0.24, 1.46, 1.06]], [p.joy, [0.96, 1.86, 0.36]], [p.sad, [0.92, 0.6, 0.36]], [spun, [0.1, 1.72, 1.1]], [drained, [1.24, 1.12, 0.62]])
    k.tube([[0.72, 1.4, 0.1], drawn([1.05, 1.02, 0.12], [planted, [0.86, 1.08, 0.52]], [p.eat, [0.94, 1.12, 0.6]], [p.joy, [1.12, 1.5, 0.16]], [spun, [0.88, 1.36, 0.6]], [drained, [1.08, 1.24, 0.3]]), drawn([0.95, 0.72 + p.cast * 0.7, 0.45 + p.strike * 0.3], [planted + p.eat + p.joy + p.sad + spun + drained, fist])], 0.27, 0.2, navy)
    k.ball(fist, 0.24, navy)
    const guard = drawn([-0.85, 1.0, 0.95 + bash], [planted, [-0.24, 0.66, 1.12]], [p.joy, [-0.78, 1.72, 0.74]], [p.sad, [-0.92, 0.72, 0.62]], [spun, [-0.44, 1.62, 1.2]], [drained, [-1.24, 1.12, 0.9]])
    k.tube([[-0.72, 1.4, 0.1], drawn([-1.0, 1.1, 0.3], [planted, [-0.86, 1.04, 0.5]], [p.joy, [-1.08, 1.5, 0.3]], [spun, [-0.9, 1.4, 0.5]]), drawn([-0.85, 1.0, 0.7 + bash], [planted, [-0.2, 1.24, 1.02]], [p.joy, [-0.82, 1.66, 0.5]], [p.sad, [-0.92, 0.78, 0.38]], [spun, [-0.5, 1.6, 0.96]], [drained, [-1.24, 1.12, 0.62]])], 0.27, 0.2, navy)
    if (drained) {
      k.ball([-1.24, 1.12, 0.62], 0.24, navy)
      maelstrom(k, p)
    } else k.at({ pos: guard, rot: [-spun * 16 - p.joy * 12, -16 + planted * 22 + spun * 14, 0] }, () => {
      k.ball([0, 0, 0], [0.68, 0.68, 0.16], whirl)
      if (k.skin) lifebuoy(k, 0.64, 0.14)
      else k.ring([0, 0, 0], 0.68, 0.08, foam, [90, 0, 0])
      if (spun) for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * TAU
        k.tube([0, 0.3, 0.55].map((s): V3 => [Math.cos(angle + s) * (0.7 + s * 0.42), Math.sin(angle + s) * (0.7 + s * 0.42), 0.04]), 0.075, 0.02, foam)
      }
    })
    if (p.eat && p.eat < 1) k.tube([[0.1, 1.5, 1.14], [0.0, 1.6, 1.16], [-0.12, 1.56, 1.14], [-0.14, 1.46, 1.12]], 0.09, 0.04, shrimp)
  },
}

const dew = paint('#74cbe4', { gloss: 0.55, contrast: 1.15 }, ([x, y, z]) => (
  z > 0 && ((x + 0.36) ** 2 + ((y - 0.62) / 1.3) ** 2 < 0.03 || (x + 0.08) ** 2 + (y - 0.8) ** 2 < 0.006) ? glint
    : y < -0.5 + x * 0.25 ? dewLow : (x - 0.62) ** 2 + (y + 0.1) ** 2 + (z - 0.4) ** 2 < 0.05 ? dewLow : null))
const dewLow = paint('#b5eeec', { gloss: 0.3 })
const dewTip = paint('#74cbe4', { gloss: 0.5, contrast: 1.15 })
const glint = paint('#ffffff', { glow: true })
const satin = paint('#f08fae', {}, ([x, y]) => (y > 0.02 + Math.sin(x * 7) * 0.05 ? satinSheen : null))
const satinSheen = paint('#fbc3cf')
const blush = paint('#f5a3b5')
const bubble = paint('#dff8fb', { gloss: 0.7 })
const dreamLight = paint('#ffd76a', { glow: true })
const dreaming = paint('#dff8fb', { gloss: 0.7 }, ([x, y]) => (
  (Math.hypot(x + 0.05, y - 0.05) < 0.46 && Math.hypot(x - 0.2, y - 0.2) > 0.42) || Math.hypot(x - 0.42, y - 0.36) < 0.13 ? dreamLight : null))
const berry = paint('#e8577a', { gloss: 0.4 })
const sunkBerry = paint('#9d86bd', { gloss: 0.5 })
const starlight = paint('#fff3c4', { glow: true })
const CRESCENT = steps(12).map((t): V2 => {
  const [outer, a] = [t < 0.55, t < 0.55 ? 0.9 + (t / 0.55) * 4.4 : 5.3 - ((t - 0.55) / 0.45) * 4.4]
  return outer ? [Math.cos(a), Math.sin(a)] : [0.32 + Math.cos(a) * 0.72, 0.22 + Math.sin(a) * 0.72]
})
const crescent = (k: Rig, size: number) => k.plate(CRESCENT.map(([x, y]): V2 => [x * size, y * size]), 0.07, dreamLight, { round: 0.02 })
const spark = (k: Rig, at: V3, size: number, rot: V3 = [0, 0, 0]) =>
  k.plate(steps(7).map((t, i): V2 => [Math.sin(t * TAU * 0.875) * size * (i % 2 ? 0.36 : 1), Math.cos(t * TAU * 0.875) * size * (i % 2 ? 0.36 : 1)]), 0.05, starlight, { pos: at, rot })

const ribbon = (length: number, width: number, bend: number, phase: number): V2[] => {
  const line = steps(7).map((t): V2 => [t * length, Math.sin(t * 5 + phase) * bend * (0.3 + t) - t * t * length * 0.22])
  const half = (t: number) => width * (0.55 + t * 0.6)
  return [...line.map(([x, y], i): V2 => [x, y + half(i / 7)]), [length * 0.9, line[7]![1]], ...line.map(([x, y], i): V2 => [x, y - half(i / 7)]).reverse()]
}

// Sleeping water drop with a nightcap tip
const dewmote: Creature = {
  id: 'dewmote', size: 0.76, gait: 'drift', head: { at: [0.05, 1.05, 0.1], r: 0.95 },
  build(k, p) {
    const [dreamt, popped] = [early(p), late(p)]
    const melted = Math.max(p.sleep, p.sad * 0.7, p.rest * 0.35)
    const lift = 0.2 + wave(p, 0.04) - melted * 0.16 + popped * 0.12
    const nod = tipOf(p)
    const awake = p.strike > 0 || p.cast > 0 || p.joy > 0 || p.sad > 0 || popped > 0
    k.at({ pos: [0, lift, 0], scale: [1 + melted * 0.12, 1 - melted * 0.14, 1 + melted * 0.12] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.6, 0], [0.66, 0.58, 0.6], dew)
        k.ball([0, 0.98, -0.02], [0.4, 0.34, 0.38], dewTip)
        k.tube([[0, 1.2, -0.03], [0.04, 1.42, -0.06], [0.22, 1.6 + nod * 0.4, -0.08], [0.46, 1.56 + nod, -0.06], [0.6, 1.32 + nod, -0.02]], 0.2, 0.07, dewTip)
      })
      k.ball([0.62, 1.08 + nod * 1.4, 0], [0.11, 0.12, 0.11], dewLow)
      k.cone([0.62, 1.12 + nod * 1.4, 0], [0.61, 1.32 + nod * 1.2, -0.01], 0.09, dewLow)
      k.both((side) => {
        const peeks = p.rest && side === 1
        if (awake || peeks) k.eye([0.26, 0.68, 0.56], [0.42, 0.08, 1], [0.15 + popped * 0.02, 0.17 + popped * 0.03], { style: p.sad || peeks ? 'calm' : 'round', iris: '#3d66a8', white: '#f4fdff', look: [0, p.sad * -0.6] })
        else k.line([[0.12, 0.7, 0.62], [0.19, 0.63, 0.61], [0.31, 0.63, 0.57], [0.4, 0.71, 0.51]], k.skin ? '#e4ecff' : '#2c4a80', [0.42, 0, 1], 2)
        k.ball([0.42, 0.47, 0.44], [0.09, 0.05, 0.05], blush, [0, 40, 0])
        k.plate(ribbon(0.9 - p.sleep * 0.14, 0.12, 0.13, p.t * TAU + side), 0.04, satin, { pos: [0.54, 0.64, 0], rot: [0, -32 + p.wind * 40 - p.strike * 48 - p.eat * 50, wave(p, 6, 0.1) + 10 + p.cast * 45 - p.hurt * 30 + (p.joy + popped) * 46 - p.rest * 14 - p.sleep * 21] })
        if (p.sad) k.ball([0.33, 0.4, 0.58], [0.05, 0.08, 0.04], bubble)
      })
      k.ball([0, 0.46, 0.58], awake ? [0.07 + popped * 0.02, 0.08 + popped * 0.04, 0.05] : p.eat ? [0.09, 0.07, 0.05] : [0.05, 0.035, 0.04], nose)
      if (!awake && !p.hurt && !p.eat && !dreamt) k.ball([-0.2, 0.34, 0.72 + p.breath * 0.03], 0.13 + p.breath * 0.05 + p.sleep * 0.07, bubble)
      if (p.eat) k.ball(p.eat < 1 ? [0, 0.36, 0.72] : [0.02, 0.24, 0.5], 0.13, p.eat < 1 ? berry : sunkBerry)
      if (dreamt) {
        k.ball([-0.22, 0.42, 0.72], 0.07, bubble)
        k.ball([-0.44, 0.74, 0.8], 0.1, bubble)
        k.at({ pos: [-0.68, 1.36, 0.6], rot: [0, 34, 0] }, () => k.ball([0, 0, 0], 0.46, dreaming))
      }
      if (popped) k.at({ pos: [-0.68, 1.56, 0.6], rot: [0, 34, 0] }, () => {
        crescent(k, 0.26)
        spark(k, [0.3, 0.3, 0.04], 0.13)
        for (let i = 0; i < 9; i++) k.at({ rot: [0, 0, i * 40] }, () => k.limb([0, 0.44, 0], [0, 0.56 + (i % 2) * 0.08, 0], 0.03, 0.06, bubble))
      })
      if (k.skin) {
        spark(k, [0.36, 0.98, 0.44], 0.11, [-24, 36, 10])
        spark(k, [-0.42, 0.9, 0.42], 0.08, [-20, -40, 0])
        spark(k, [0.02, 1.3, 0.24], 0.09, [-10, 6, 20])
        spark(k, [0.2, 0.92, -0.5], 0.12, [24, 170, 0])
        spark(k, [-0.32, 0.6, -0.54], 0.09, [6, 210, 14])
      }
      k.wear([0, 0.7, 0], 0.55)
    })
    cancelLean(k, p, () => {
      const wide = 1 + melted * 0.5
      k.ball([0, 0.02, 0], [0.5 * wide, 0.03, 0.5 * wide], dewLow)
      k.ring([0, 0.02, 0], 0.52 * wide + p.t * 0.2, 0.03, foam)
    })
  },
}

const shadeLit = paint('#ffe9a8', { glow: true })
const shadeDim = paint('#a98d92')
const gilt = paint('#e5a93c', { gloss: 0.4 })
const lampshade = (light: Material) => {
  const hem = ([, y]: V3) => (y < -0.7 ? gilt : y < -0.46 ? light : null)
  return { light, rose: paint('#ef9fb8', {}, hem), cream: paint('#fbe0cf', {}, hem) }
}
const [lampOn, lampOff] = [lampshade(shadeLit), lampshade(shadeDim)]
const shadeRoseTop = paint('#ef9fb8')
const shadeCreamTop = paint('#fbe0cf')
const jelly = paint('#bfeaf0', { gloss: 0.4 })
const plait = paint('#5d6fcb', { gloss: 0.25 })
const plaitLight = paint('#8f9ee8', { gloss: 0.25 })
const PLEATS = 12

// Jellyfish singing under a pleated lampshade
const medusong: Creature = {
  id: 'medusong', size: 0.94, gait: 'drift', head: { at: [0, 1.42, 0.1], r: 1.02 },
  build(k, p) {
    const [inhales, sings] = [early(p), late(p)]
    const low = p.sleep * 0.24 + p.rest * 0.16 + (p.sad + p.joy) * 0.12
    const flare = -20 + wave(p, 3) - p.cast * 16 - p.strike * 8 + p.wind * 8 + p.sleep * 22 + p.sad * 14 + inhales * 28 - sings * 40 - p.joy * 18
    const lip = [Math.cos((flare * Math.PI) / 180) * 0.85, 0.62 - Math.sin((flare * Math.PI) / 180) * 0.85] as const
    const lamp = p.sleep || p.sad || inhales ? lampOff : lampOn
    k.at({ pos: [0, wave(p, 0.05, 0.1) - low, 0] }, () => {
      k.at({ pos: [0, -(p.sleep + p.sad) * 0.1, 0], rot: [-6 + p.sad * 13 + p.sleep * 9, 0, wave(p, 2) + p.sad * 7 - p.sleep * 6] }, () => {
        for (let i = 0; i < PLEATS; i++) k.at({ rot: [0, (i * 360) / PLEATS, 0] }, () => {
          k.plate([[-0.05, 0], [0.05, 0], [0.165, -0.52], [-0.165, -0.52]], 0.05, i % 2 ? shadeRoseTop : shadeCreamTop, { pos: [0, 2.46, 0.2], rot: [-54, 0, 0] })
          k.plate([[-0.165, 0], [0.165, 0], [0.24, -0.7], [0.13, -0.82], [0, -0.86], [-0.13, -0.82], [-0.24, -0.7]], 0.04, i % 2 ? lamp.rose : lamp.cream, { pos: [0, 2.16, 0.62], rot: [flare, 0, 0] })
          k.ball([0, 2.1 - lip[0], lip[1]], [0.05, 0.08, 0.05], lamp.light)
          if (k.skin && i % 2) k.at({ pos: [0, 2.16, 0.62], rot: [flare, 0, 0] }, () => spark(k, [0.02, -0.26 - (i % 4) * 0.05, 0.05], 0.1 + (i % 3) * 0.02, [0, 0, i * 13]))
        })
        k.ball([0, 2.44, 0], [0.27, 0.11, 0.27], gilt)
        k.ball([0, 2.6, 0], [0.1, 0.14, 0.1], lamp.light)
        k.wear([0, 2.06, 0], [0.64, 0.35, 0.64])
      })
      k.ring([0, 0.74, 0.02], 0.25, 0.075, foam)
      k.soft(0.12, () => {
        k.ball([0, 1.12, 0.05], [0.46, 0.44, 0.42], jelly)
        k.ball([0, 0.68, 0], [0.24, 0.26, 0.22], jelly)
        k.tube([[0, 0.55, 0], drawn([wave(p, 0.05), 0.3, -0.02], [p.sleep + p.rest, [0.06, 0.34, 0.06]]), drawn([wave(p, 0.1, 0.1), 0.05, -0.1], [p.sleep + p.rest, [0.26, 0.24, 0.3]], [p.sad, [0.1, 0.16, -0.24]])], 0.2, 0.05, jelly)
      })
      k.both((side) => {
        const open = p.strike > 0 || p.joy > 0 || p.rest > 0
        if (open) k.eye([0.19, 1.18, 0.43], [0.4, 0, 1], [0.1, 0.13], { style: p.rest ? 'calm' : 'bold', iris: '#4a4fb0' })
        else if (p.sad) k.line([[0.08, 1.2, 0.47], [0.15, 1.17, 0.46], [0.29, 1.12, 0.38]], '#33306e', [0.4, 0, 1], 2)
        else k.line([[0.08, 1.15, 0.47], [0.13, 1.2, 0.46], [0.22, 1.2, 0.43], [0.29, 1.14, 0.38]], '#33306e', [0.4, 0, 1], 2)
        k.ball([0.31, 1.03, 0.36], [0.07, 0.045, 0.04], blush, [0, 40, 0])
        const lash = p.strike * 0.7 - p.wind * 0.3
        const raised = Math.max(sings, p.joy * 0.8)
        steps(8).forEach((t, i) => {
          const spread = 0.5 + Math.sin(t * 2.4) * 0.22 + wave(p, 0.09 * t, t * 0.3 + side * 0.08) + p.cast * t * 0.55
          const drop = 1.3 - t * (1.15 - p.cast * 0.6 - p.strike * 0.4)
          const bow = Math.sin(t * Math.PI)
          const at = drawn([spread, drop, 0.12 + t * lash],
            [p.eat, [0.5 - t * 0.34 + bow * 0.22, 1.3 - t * 0.34 - bow * 0.3, 0.12 + t * 0.52]],
            [raised, [0.5 + t * 0.62 + bow * 0.06, 1.3 - bow * 0.62 + t * 0.12, 0.12 + t * 0.2]],
            [inhales, [0.5 - t * 0.3 + bow * 0.12, 1.3 - t * 0.72, 0.12 + t * 0.44]],
            [p.sleep, [0.5 - t * 0.16, 1.3 - t * 0.92, 0.12 + t * 0.12]],
            [p.sad, [0.48 - t * 0.12, 1.3 - t * 1.06, 0.12]])
          k.ball([at[0] + (i % 2 ? 0.055 : -0.055), at[1], at[2]], [0.105, 0.13, 0.1], i % 2 ? plait : plaitLight, [0, 0, i % 2 ? 38 : -38])
          if (i === 8) {
            k.ring([at[0], at[1] - 0.1, at[2]], 0.07, 0.04, gilt)
            k.cone([at[0], at[1] - 0.12, at[2]], [at[0] + wave(p, 0.05), at[1] - 0.4 + (p.sleep + p.sad + p.eat) * 0.14, at[2]], 0.1, plaitLight)
          }
        })
        k.tube([[0.2, 0.85, -0.2], [0.3, 0.5, -0.32], [0.2 + wave(p, 0.08, 0.2), 0.2 + low, -0.4]], 0.06, 0.03, plaitLight)
      })
      k.ball([0, 0.98, 0.45], [0.08 + sings * 0.03, 0.1 + wave(p, 0.02, 0.1) + p.cast * 0.03 + sings * 0.05 - (p.sleep + p.sad + inhales) * 0.05, 0.05], nose)
      k.ball([0, 0.94, 0.48], [0.05, 0.035, 0.03], blush)
      if (p.eat && p.eat < 1) k.ball([0, 0.86, 0.66], 0.11, dreamLight)
      if (sings) for (const [far, reach] of [[0.75, 0.2], [0.98, 0.34], [1.2, 0.5]] as const) k.ring([0, 0.98 - far * 0.08, far], reach, 0.035, starlight, [84, 0, 0])
    })
  },
}

const tideline = ([x, y, z]: V3) => {
  const level = y + Math.sin(z * 4.5 + x * 2) * 0.13
  return level > 0.52 ? depths : level > 0.42 ? caustic : level < -0.44 ? shallows : level < -0.34 ? caustic : null
}
const water = paint('#2f93c0', { gloss: 0.4 }, tideline)
const pond = (turn: number) => paint('#2f93c0', { gloss: 0.4 }, (u) => {
  const heading = Math.sin(turn * TAU) < 0 ? 1 : -1
  const along = (u[2] - Math.cos(turn * TAU) * 0.34) * heading
  const off = Math.abs(u[1] - 0.04)
  return Math.hypot(along / 0.24, off / 0.2) < 1 || (along < -0.16 && along > -0.46 && off < -along * 0.5) ? goldfish : tideline(u)
})
const goldfish = paint('#ff9a3c', { glow: true })
const waterNeck = paint('#2f93c0', { gloss: 0.4 }, ([x, y, z]) => (z < -0.1 + Math.sin(y * 7) * 0.22 ? depths : z > 0.55 + x * 0.2 ? shallows : null))
const waterHead = paint('#2f93c0', { gloss: 0.4 })
const depths = paint('#22649f', { gloss: 0.4 })
const shallows = paint('#77d2dc', { gloss: 0.35 })
const caustic = paint('#c4f4ee')
const shin = paint('#6cc9d6', { gloss: 0.3 }, ([, y]) => (y > 0.75 ? caustic : null))
const reef = paint('#ee6f7c', { grain: 0.1 }, ([, y]) => (y > 0.8 ? reefTip : null))
const reefTip = paint('#ffc1a8')
const kelp = paint('#5fae6b')

const pearl = paint('#fffaf2', { gloss: 0.6 })

// Not quite up yet
function firstSun(k: Rig) {
  k.ball([0, 1.62, 0.12], [0.21, 0.21, 0.06], dawn)
  for (let i = 0; i < 9; i++) k.at({ pos: [0, 1.62, 0.12], rot: [0, 0, -88 + i * 22] }, () => k.cone([0, 0.25, 0], [0, i % 2 ? 0.36 : 0.44, 0], 0.035, dawn))
}
const dawn = paint('#ffd76a', { glow: true })

// One hoof down, and the ground answers
function answeringRings(k: Rig, p: Pose, at: V3) {
  for (const [reach, thick] of [[0.36, 0.05], [0.68, 0.045], [1.02, 0.035]] as const) k.ring(at, reach, thick, ripple)
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7 + p.t) * TAU
    k.cone([at[0] + Math.cos(angle) * 0.36, 0, at[2] + Math.sin(angle) * 0.36], [at[0] + Math.cos(angle) * 0.5, 0.3 + (i % 2) * 0.14, at[2] + Math.sin(angle) * 0.5], 0.07, foam)
  }
}
const ripple = paint('#c4f4ee', { glow: true })

// Water antelope with a reef for antlers
const strandelope: Creature = {
  id: 'strandelope', size: 1, head: { at: [0, 2.85, 0.8], r: 1 },
  build(k, p) {
    const [poised, struck] = [early(p), late(p)]
    const lying = Math.max(p.sleep, p.rest)
    const low = lying * 0.96
    const dip = p.strike * 38 - p.wind * 12 - p.hurt * 10 + wave(p, 1.5) + p.sleep * 44 + p.rest * 4 + p.eat * 8 + p.sad * 10 + p.joy * 32 + poised * 14 - struck * 4
    const rear = p.joy * 11
    const above = (build: () => void) => k.at({ pos: [0, 1.1 - low - p.joy * 0.3, -0.5], rot: [-rear, 0, 0] }, () => k.at({ pos: [0, -1.1, 0.5] }, build))
    k.soft(0.14, () => above(() => {
      k.ball([0, 1.42, 0.32], [0.33, 0.4, 0.38], water)
      k.ball([0, 1.4, -0.12], [0.33, 0.35, 0.5], pond(p.t))
      k.ball([0, 1.42, -0.48], [0.29, 0.32, 0.28], water)
    }))
    k.both((side) => {
      const lifted = side === -1 ? 1 : 0
      const reach = p.strike * 0.2 * side
      const front: V3[] = lifted ? [[0.2, 1.25, 0.42], [0.21, 0.88, 0.78 + reach], [0.2, 0.5, 0.6 + reach]] : [[0.2, 1.25, 0.42], [0.21, 0.7, 0.48 + reach], [0.2, 0.1, 0.4 + reach]]
      const back: V3[] = [[0.2, 1.25, -0.5], [0.22, 0.78, -0.72], [0.2, 0.1, -0.62 - side * 0.12]]
      const posed = (leg: V3[], folded: V3[]) => leg.map((at, i) => drawn(at, [lying, folded[i]!])) as [V3, V3, V3]
      const foreleg = posed(front, [[0.2, 0.3, 0.42], [0.3, 0.2, 0.94], [0.26, 0.1, 0.52]])
      const steps = foreleg.map((at, i) => drawn(at,
        [p.joy, ([[0.2, 1.37, 0.42], [0.22, 1.12, 0.92], [0.2, lifted ? 0.86 : 0.7, 0.66]] as V3[])[i]!],
        [lifted * poised, ([[0.2, 1.25, 0.42], [0.21, 1.2, 0.94], [0.2, 0.78, 0.98]] as V3[])[i]!],
        [lifted * struck, ([[0.2, 1.25, 0.42], [0.21, 0.68, 0.72], [0.2, 0.1, 0.86]] as V3[])[i]!])) as [V3, V3, V3]
      for (const [hip, knee, hoof] of [steps, posed(back, [[0.2, 0.3, -0.5], [0.36, 0.22, -0.12], [0.32, 0.1, -0.6]])]) {
        k.limb(hip, knee, 0.18, 0.085, waterHead)
        k.limb(knee, hoof, 0.085, 0.06, shin)
        k.cone([hoof[0], hoof[1] - 0.04, hoof[2] + 0.03], [hoof[0], hoof[1] + 0.16, hoof[2] - 0.02], 0.1, foam)
        if (hoof[1] < 0.2 && !lying) {
          k.ball([hoof[0], 0, hoof[2]], [0.2, 0.02, 0.2], shallows)
          k.ring([hoof[0], 0.01, hoof[2]], 0.17 + ((p.t + hoof[2] * 0.5 + 1) % 1) * 0.16, 0.022, foam)
        }
      }
    })
    if (lying) k.ball([0, 0, 0], [0.72, 0.03, 1.12], shallows)
    if (poised) k.ring([-0.2, 0.02, 1.0], 0.3, 0.05, ripple)
    if (struck) answeringRings(k, p, [-0.2, 0.02, 0.86])
    above(() => {
      for (const [x, y, z] of [[0, 2.02, -1.0], [0.16, 1.76, -1.2], [-0.16, 1.82, -1.16], [0, 1.5, -1.16]] as V3[]) {
        const fall = (p.sad + p.sleep) * 0.4 - (p.joy + struck) * 0.16
        k.cone([0, 1.55, -0.64], [x + wave(p, 0.06, y), y - fall, z], 0.13, foam)
        k.ball([x * 1.5 + wave(p, 0.08, y), y + 0.12 + wave(p, 0.04, y) - fall, z - 0.1], 0.045, shallows)
      }
    })
    above(() => k.at({ pos: [0, 1.6, 0.45], rot: [dip, p.sleep * -52, 0] }, () => {
      k.soft(0.1, () => {
        k.tube([[0, -0.05, 0], [0, 0.4, 0.2], [0, 0.78, 0.32]], 0.26, 0.15, waterNeck)
        k.ball([0, 0.88, 0.38], [0.21, 0.21, 0.25], waterHead)
        k.limb([0, 0.82, 0.5], [0, 0.66, 0.82], 0.14, 0.09, shallows)
      })
      k.ball([0, 0.67, 0.9], [0.07, 0.055, 0.045], nose)
      const swept = struck * 0.3 + p.joy * 0.16 - (p.sad + p.sleep) * 0.14
      for (const t of steps(5)) {
        k.tube([[0, 0.02 + t * 0.98, -0.12 + t * 0.32], [0, 0.22 + t * 1.0 + swept * 0.3, -0.4 + t * 0.3 - swept * 0.4], [0, 0.36 + t * 1.0 + wave(p, 0.04, t) + swept, -0.42 + t * 0.32 + p.strike * -0.1 - swept]], 0.17 - t * 0.03, 0.04, foam)
      }
      for (const [x, y, z] of [[0, -0.32, 0.24], [0.15, -0.2, 0.2], [-0.15, -0.2, 0.2]] as V3[]) k.cone([x * 0.8, y + 0.32, z - 0.02], [x, y + wave(p, 0.02, x), z + 0.08], 0.13, foam)
      k.both(() => {
        k.eye([0.165, 0.92, 0.53], [1, 0.05, 0.85], [0.085, 0.1], { style: 'calm', iris: '#ffcf6a', dark: '#152a4a' })
        k.plate([[0, 0], [0.2, 0.12], [0.38, 0.06], [0.2, -0.05]], 0.05, waterHead, { pos: [0.16, 0.98, 0.3], rot: [0, 20, wave(p, 6) - 8 - p.sad * 34 - p.sleep * 22 + (p.joy + poised) * 14] })
        const beam: V3[] = [[0.09, 1.0, 0.34], [0.26, 1.28, 0.2], [0.52, 1.48, 0.14], [0.6, 1.85, 0.18]]
        k.tube(beam, 0.085, 0.055, reef)
        for (const [from, to] of [[beam[1], [0.2, 1.62, 0.2]], [beam[2], [0.86, 1.6, 0.16]], [beam[2], [0.44, 1.8, 0.02]], [beam[3], [0.78, 2.02, 0.2]], [beam[3], [0.48, 2.08, 0.2]], [beam[1], [0.36, 1.34, 0.48]]] as [V3, V3][]) k.limb(from, to, 0.06, 0.05, reef)
        k.plate([[0, 0], [0.09, -0.16], [0, -0.42 + wave(p, 0.03)], [-0.07, -0.18]], 0.03, kelp, { pos: [0.6, 1.5, 0.18], rot: [0, 0, wave(p, 8)] })
        k.plate([[0, 0], [0.08, -0.14], [0, -0.32], [-0.06, -0.15]], 0.03, kelp, { pos: [0.4, 1.4, 0.18], rot: [0, 0, wave(p, 8, 0.2)] })
        if (k.skin) for (const at of [[0.6, 1.88, 0.26], [0.86, 1.62, 0.2], [0.27, 1.3, 0.28]] as V3[]) k.ball(at, 0.085, pearl)
      })
      if (p.eat) k.at({ pos: [0, 0.6 - (1 - p.eat) * 0.5, 1.06], rot: [0, 34, -40] }, () => crescent(k, 0.2))
      if (k.skin) firstSun(k)
      k.wear([0, 0.95, 0.34], 0.36)
    }))
  },
}

const abyss = paint('#28559b', { gloss: 0.2, contrast: 1.1 }, ([x, y, z]) => (Math.sin(Math.atan2(x, z) * 6 + Math.sin(y * 2.5) * 1.6) > 0.9 ? current : null))
const swell = paint('#2f74b0', { gloss: 0.25 }, ([x, , z]) => {
  const flow = Math.sin(Math.atan2(x, z) * 5)
  return flow > 0.8 ? current : flow < -0.85 ? abyssPlain : null
})
const crestWater = paint('#43a3cb', { gloss: 0.3 }, ([x, , z]) => (Math.abs(Math.sin(Math.atan2(x, z) * 2.5)) < 0.2 ? foam : null))
const abyssPlain = paint('#28559b', { gloss: 0.3, contrast: 1.1 })
const churn = (turn: number) => paint('#28559b', { gloss: 0.2 }, ([x, , z]) => {
  const spin = Math.atan2(x, z)
  const far = Math.hypot(x, z) + Math.sin(spin * 7 + turn * TAU) * 0.035
  return far > 0.93 || (Math.abs(far - 0.8) < 0.035 && Math.sin(spin * 5 - turn * TAU) > -0.3) ? foam : far > 0.84 ? current : null
})
const hornShell = paint('#58b4d6', { gloss: 0.3 }, ([, y]) => (y > 0.7 ? foam : null))
const throat = paint('#7cc7de', { gloss: 0.2 }, ([x]) => (Math.abs(Math.sin(x * 9)) < 0.3 ? abyssPlain : null))
const current = paint('#58b4d6', { gloss: 0.2 })
const flipper = paint('#28559b', { gloss: 0.2 }, ([x, y]) => (y < -0.36 - x * 0.1 + Math.sin(x * 14) * 0.03 ? foam : Math.abs(Math.sin(y * 9 + x * 2)) < 0.16 ? current : null))
const hollow = paint('#161a45')
const timber = paint('#8a5a3c', { grain: 0.15 }, ([, y]) => (y > 0.86 ? timberEnd : null))
const timberEnd = paint('#c48e5a', { grain: 0.1 })
const brass = paint('#e2a93a', { gloss: 0.5 })
const sailcloth = paint('#b9b3a6', { grain: 0.1 }, ([x, y]) => (Math.abs(Math.sin(y * 7)) < 0.12 || Math.abs(x) < 0.03 ? timber : null))
const fang = paint('#f3ead2')
const moonlight = paint('#c9fbff', { glow: true })
const night = paint('#2b2f6b')
const moonDial = (phase: number) => paint('#2b2f6b', {}, ([x, y]) => {
  const far = Math.hypot(x, y)
  if (far > 0.72) return Math.abs(Math.sin(Math.atan2(y, x) * 6)) < 0.3 ? night : brass
  return far < 0.56 && Math.hypot(x - phase, y - phase * 0.3) > 0.5 ? moonlight : null
})

// Breaking wave with shipwreck ribs
const thalassar: Creature = {
  id: 'thalassar', size: 1, head: { at: [0, 2.4, 0.9], r: 1.2 },
  build(k, p) {
    const crest = wave(p, 0.05) + p.wind * 0.1 + p.cast * 0.12
    const gape = 22 + wave(p, 3) + p.strike * 16 + p.cast * 12
    cancelLean(k, p, () => {
      k.ball([0, 0, 0], [1.95, 0.1, 1.75], churn(p.t))
      for (let i = 0; i < 5; i++) {
        const [x, z] = [Math.sin(i * 1.26 + 0.5), Math.cos(i * 1.26 + 0.5)]
        const lap = 0.26 + (i % 2) * 0.12 + wave(p, 0.05, i / 5)
        k.tube([[x * 1.44 - z * 0.3, 0.1, z * 1.3 + x * 0.3], [x * 1.5, 0.1 + lap * 0.75, z * 1.34], [x * 1.52 + z * 0.26, 0.1 + lap, z * 1.36 - x * 0.26]], 0.18, 0.05, crestWater)
      }
    })
    const curl: V3[] = [[0.42, 1.6, -0.7], [0.72, 2.5, -0.8], [0.72, 3.2 + crest * 0.5, -0.65], [0.3, 3.72 + crest, -0.3], [-0.35, 3.82 + crest, 0.12], [-0.92, 3.52 + crest, 0.42], [-1.16, 3.05 + crest, 0.52]]
    k.soft(0.3, () => {
      k.ball([0, 0.35, -0.15], [1.28, 0.55, 1.1], abyss)
      k.ball([0, 0.8, -0.2], [1.02, 0.75, 0.9], abyss)
      k.ball([0.08, 1.45, -0.3], [0.95, 0.85, 0.75], abyss)
      k.tube(curl.slice(0, 4), 0.92, 0.53, swell)
      k.tube(curl.slice(3), 0.57, 0.12, crestWater)
    })
    steps(14).forEach((t, i) => {
      const spot = 1.7 + t * 4.2
      const [a, b] = [curl[Math.floor(spot)]!, curl[Math.floor(spot) + 1]!]
      const thick = 0.92 - spot * 0.13
      const from = a.map((v, axis) => v + (b[axis]! - v) * (spot % 1)) as V3
      const long = 0.22 + (i % 3) * 0.13
      const root: V3 = [from[0] - thick * 0.42, from[1] + thick * 0.08, from[2] + thick * 0.72]
      k.ball(root, 0.13 + thick * 0.08, foam)
      if (i > 1) k.tube([root, [root[0] - 0.1, root[1] - long * 0.5, root[2] + 0.12], [root[0] - 0.24, root[1] - long + wave(p, 0.05, t), root[2] + 0.12]], 0.11, 0.035, foam)
    })
    for (const [x, y, z] of [[-1.5, 3.4, 0.6], [-1.3, 2.55, 0.7], [-0.85, 4.05, 0.3], [-1.62, 2.95, 0.65]] as V3[]) k.ball([x, y + crest + wave(p, 0.08, x), z], 0.075, foam)
    k.at({ pos: [-0.08, 2.42, 0.25 + p.strike * 0.2], rot: [4 + p.strike * 10 - p.wind * 10, 0, 0], scale: 1.12 }, () => {
      k.soft(0.14, () => {
        k.ball([0, 0.12, 0.1], [0.6, 0.44, 0.55], abyssPlain)
        k.limb([0, 0.08, 0.35], [0, 0, 0.98], 0.4, 0.27, abyssPlain)
        k.both(() => k.limb([0.1, 0.36, 0.66], [0.42, 0.52, 0.24], 0.08, 0.12, abyssPlain))
      })
      k.both(() => k.tube([[0.44, 0.46, 0.2], [0.68, 0.68, -0.1], [0.74, 0.98 + wave(p, 0.03), -0.32]], 0.16, 0.03, hornShell))
      k.ball([0, -0.16, 0.55], [0.34, 0.16, 0.5], hollow)
      k.at({ pos: [0, -0.16, 0.05], rot: [gape, 0, 0] }, () => k.soft(0.1, () => {
        k.ball([0, -0.16, 0.5], [0.42, 0.22, 0.62], throat)
        k.both(() => k.limb([0.32, -0.04, 0.3], [0.14, -0.06, 1.05], 0.09, 0.07, abyssPlain))
      }))
      k.both(() => {
        for (const [x, z] of [[0.12, 1.18], [0.25, 0.98], [0.33, 0.74]] as V2[]) k.cone([x, -0.14, z], [x, -0.42, z + 0.03], 0.075, fang)
        k.eye([0.31, 0.32, 0.58], [0.55, 0.4, 1], [0.18, 0.1], { style: 'glow', iris: '#58e0f2', white: '#ffffff', tilt: 24 })
      })
    })
    const keel: V3[] = [[0, 0.3, -1.3], [0.02, 1.1, -1.3], [0.2, 1.75, -1.62], [0.46, 2.5, -1.64], [0.48, 3.2 + crest * 0.5, -1.4], [0.2, 4.0 + crest, -0.8]]
    k.tube(keel, 0.15, 0.08, timber)
    for (const [x, y, z] of keel.slice(2)) k.both((side) => k.limb([x * side, y, z], [x * side + 0.42, y + 0.02, z + 0.06], 0.08, 0.05, timber))
    k.both(() => {
      for (const [y, reach] of [[1.8, 0.92], [1.4, 1.06], [1.0, 1.1], [0.6, 1.02]] as V2[]) {
        k.tube([[0.03, y - 0.1, -1.24], [reach * 0.7, y + 0.2, -0.95], [reach * 1.06, y + 0.12, -0.1], [reach * 0.92, y - 0.05, 0.5], [reach * 0.54, y - 0.12, 0.84]], 0.11, 0.075, timber)
      }
      k.at({ pos: [0.92, 1.7, 0.1], rot: [p.wind * 25 - p.strike * 30 - p.cast * 20, -14 - p.strike * 20, -34 + wave(p, 4) + p.cast * 24 - p.strike * 14] }, () => {
        k.plate([[-0.2, 0.2], [0.5, 0.34], [1.2, 0.2], [1.75, -0.18], [1.35, -0.34], [1.0, -0.5], [0.6, -0.46], [0.2, -0.56], [-0.2, -0.4]], 0.16, flipper, { round: 0.06 })
        k.limb([-0.1, 0.05, 0], [1.2, 0.12, 0], 0.24, 0.1, abyssPlain)
      })
    })
    k.ball([0, 1.2, 0.12], [0.7, 0.7, 0.5], hollow)
    k.at({ pos: [0, 1.12, 0.74], rot: [-8, 0, 0] }, () => {
      k.ball([0, 0, 0], [0.46, 0.46, 0.08], moonDial(0.72 + wave(p, 0.08) + p.cast * 0.8))
      k.ring([0, 0, 0], 0.47, 0.065, brass, [90, 0, 0])
    })
    k.limb([0.9, 2.1, -1.1], [1.62, 3.7, -1.5], 0.09, 0.05, timber)
    k.limb([1.1, 3.5, -1.5], [2.0, 3.1, -1.25], 0.055, 0.045, timber)
    k.at({ pos: [1.52, 3.28, -1.37], rot: [0, 20, -22 + wave(p, 4)], scale: 1.3 }, () => k.plate([[-0.32, 0], [0.36, 0], [0.38, -0.5], [0.2, -0.38], [0.08, -0.78], [-0.1, -0.5], [-0.28, -0.66]], 0.03, sailcloth))
  },
}

export const TIDE: Creature[] = [brinepup, brinehelm, maelshield, dewmote, medusong, strandelope, thalassar]
