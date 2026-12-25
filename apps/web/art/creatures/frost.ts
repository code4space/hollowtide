import type { V2, V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Pose, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count)
const around = (count: number, build: (angle: number, i: number) => void) => steps(count).slice(0, -1).forEach((t, i) => build(t * 360, i))

const cancelLean = (k: Rig, p: Pose, build: () => void) => k.at({ rot: [p.wind * 9 + p.hurt * 14 - p.strike * 16, 0, 0] }, build)

const cold = { shade: '#4468c8', contrast: 1.15 }
const snow = paint('#eef3fb', cold)
const ice = paint('#8fd6f2', { gloss: 0.55, contrast: 1.15 }, ([, y]) => (y > 0.62 ? iceTip : null))
const iceTip = paint('#e2f9ff', { gloss: 0.5 })
const sable = paint('#2d2745', { gloss: 0.2 })
const nose = paint('#d9788c', { gloss: 0.4 })
const coat = paint('#c98b5e', {}, ([, y, z]) => (y < -0.28 + z * 0.1 ? snow : null))
const bib = paint('#c98b5e', {}, ([, y, z]) => (z > 0.05 + y * 0.3 ? snow : null))
const mask = paint('#c98b5e', {}, ([x, y, z]) => (z > -0.2 && y < 0.06 + Math.abs(x) * 0.5 ? snow : null))
const russet = paint('#c98b5e')

// Slim stoat with an ice collar
const erminkle: Creature = {
  id: 'erminkle', size: 0.82, head: { at: [0, 1.5, 0.45], r: 0.72 },
  build(k, p) {
    const step = p.strike * 0.3 - p.wind * 0.12
    const flick = wave(p, 0.12)
    k.soft(0.12, () => {
      k.ball([0, 0.52, 0.3], [0.25, 0.3, 0.3], bib)
      k.ball([0.1, 0.66, -0.16], [0.22, 0.24, 0.42], coat, [18, -14, 0])
      k.ball([0.26, 0.66, -0.62], [0.23, 0.26, 0.4], coat, [-14, -18, 0])
      k.ball([0.4, 0.46, -0.98], [0.27, 0.3, 0.32], coat, [0, -18, 0])
      k.tube([[0, 0.7, 0.36], [0, 1.0, 0.42], [0, 1.3, 0.44]], 0.19, 0.17, snow)
    })
    k.soft(0.1, () => {
      k.ball([0, 1.5, 0.45], [0.36, 0.28, 0.37], mask)
      k.ball([0, 1.41, 0.76], [0.17, 0.12, 0.17], snow)
    })
    k.both((side) => {
      const paw = side === -1 ? 0.2 + wave(p, 0.04) + p.strike * 0.1 : 0
      k.tube([[0.15, 0.45, 0.36], [0.2, 0.24 + paw * 0.6, 0.46 + step * 0.5 + paw * 0.5], [0.2, 0.07 + paw, 0.46 + step + paw * 0.4]], 0.12, 0.08, snow)
      k.ball([0.2, 0.06 + paw, 0.52 + step + paw * 0.4], [0.1, 0.07, 0.14], snow)
      k.tube([[0.18 + side * 0.4, 0.38, -1.0], [0.24 + side * 0.4, 0.2, -0.86], [0.24 + side * 0.4, 0.07, -1.02]], 0.17, 0.08, russet)
      k.ball([0.24 + side * 0.4, 0.06, -0.94], [0.1, 0.07, 0.16], snow)
      k.ball([0.29, 1.72, 0.36], [0.12, 0.12, 0.06], russet, [0, 25, -30])
      k.ball([0.29, 1.71, 0.41], [0.06, 0.07, 0.04], nose, [0, 25, -30])
      k.eye([0.19, 1.54, 0.74], [0.5, 0.05, 1], [0.1, 0.13], { style: 'bold', iris: '#3f7fc4' })
    })
    k.ball([0, 1.44, 0.9], [0.06, 0.045, 0.04], nose)
    k.line([[-0.08, 1.34, 0.87], [0, 1.31, 0.89], [0.08, 1.34, 0.87]], '#6b4a5c')
    around(9, (angle, i) => k.at({ pos: [0, 1.14, 0.36], rot: [14, angle, 0] }, () => {
      const reach = (i % 2 ? 0.44 : 0.6) + p.cast * 0.16 + p.strike * 0.08
      k.cone([0, 0, 0.14], [0, (i % 2 ? -0.08 : 0.14) + p.cast * 0.1, reach], 0.115, ice)
    }))
    k.tube([[0.48, 0.52, -1.2], [0.6, 0.62, -1.46], [0.66 + flick * 0.4, 0.92, -1.58], [0.64 + flick, 1.2, -1.48]], 0.13, 0.13, russet)
    k.tube([[0.64 + flick, 1.22, -1.48], [0.58 + flick * 1.5, 1.56, -1.3]], 0.15, 0.03, sable)
  },
}

const ruff = paint('#cfe0f8', { shade: '#4468c8', contrast: 1.2 })
const silk = paint('#4f7fd6', { gloss: 0.25 })
const silkSheen = paint('#4f7fd6', { gloss: 0.2 }, ([x, y]) => (y > 0.02 + Math.sin(x * 6) * 0.05 ? silkLight : null))
const silkLight = paint('#8db4f0')
const streamer = (length: number, width: number, phase: number): V2[] => {
  const line = steps(7).map((t): V2 => [t * length, Math.sin(t * 5 + phase) * 0.13 * (0.3 + t) - t * t * length * 0.35])
  const half = (t: number) => width * (0.6 + t * 0.6)
  return [...line.map(([x, y], i): V2 => [x, y + half(i / 7)]), [length * 0.88, line[7]![1]], ...line.map(([x, y], i): V2 => [x, y - half(i / 7)]).reverse()]
}

// Courtly ermine wound in ribbon
const erminence: Creature = {
  id: 'erminence', size: 0.93, head: { at: [0, 2.3, 0.2], r: 0.9 },
  build(k, p) {
    const sway = wave(p, 0.04)
    const spine = (t: number): V3 => [Math.sin(t * Math.PI * 1.4) * 0.17 + sway * t, 0.5 + t * 1.5, -0.06 + t * 0.12]
    k.soft(0.14, () => {
      k.ball([0, 0.42, -0.08], [0.4, 0.38, 0.42], snow)
      k.tube(steps(4).map(spine), 0.33, 0.2, snow)
      k.both(() => k.ball([0.24, 0.1, 0.26], [0.14, 0.1, 0.26], snow))
    })
    k.at({ pos: [sway, 2.4, 0.18], rot: [p.strike * 14 - p.wind * 6, 0, 0] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 0.08, 0], [0.34, 0.33, 0.34], snow)
        k.ball([0, -0.02, 0.28], [0.17, 0.13, 0.2], snow)
      })
      k.both(() => {
        k.ball([0.26, 0.36, -0.06], [0.13, 0.17, 0.06], snow, [0, 20, -26 + wave(p, 4) - p.hurt * 30])
        k.ball([0.265, 0.35, -0.01], [0.07, 0.1, 0.04], nose, [0, 20, -26 + wave(p, 4) - p.hurt * 30])
        k.eye([0.18, 0.11, 0.29], [0.5, 0.05, 1], [0.115, 0.145], { style: 'calm', iris: '#3f7fc4', tilt: 6 })
      })
      k.ball([0, 0.03, 0.47], [0.06, 0.045, 0.04], nose)
      k.ball([0, 0.33, 0.24], [0.06, 0.08, 0.04], ice)
    })
    around(11, (angle) => k.at({ pos: [sway, 2.0, 0.06], rot: [0, angle + 16, 0] }, () => {
      k.ball([0, 0, 0.3], [0.17, 0.15, 0.2], ruff)
      k.cone([0, -0.06, 0.32], [0, -0.28, 0.55 + p.cast * 0.1], 0.14, ruff)
    }))
    steps(26).forEach((t) => {
      const [x, y, z] = spine(0.06 + t * 0.7)
      k.at({ pos: [x, y, z], rot: [0, t * 820 + 150, 0] }, () => {
        const wide = 0.4 - t * 0.12
        k.plate([[-wide * 0.34, -0.1], [wide * 0.34, -0.06], [wide * 0.34, 0.1], [-wide * 0.34, 0.06]], 0.03, silk, { pos: [0, 0, wide], rot: [-6, 0, 0] })
      })
    })
    k.both((side) => {
      k.plate([[0, 0], [0.38, 0.22], [0.4, -0.12]], 0.07, silk, { pos: [0.08, 1.5, -0.3], rot: [0, 0, wave(p, 5)] })
      k.plate(streamer(1.25, 0.11, p.t * TAU + side), 0.04, silkSheen, { pos: [0.08, 1.46, -0.32], rot: [0, 38 - p.strike * 20, -14 + wave(p, 5, 0.2) + p.cast * 26] })
    })
    k.ball([0, 1.5, -0.32], [0.09, 0.09, 0.07], silkLight)
    k.tube([[0.2, 1.76, 0.04], [0.52, 1.48, -0.08], [0.3, 1.24 + p.cast * 0.2, -0.3 + p.strike * 0.2]], 0.12, 0.08, snow)
    k.tube([[-0.2, 1.78, 0.1], [-0.52, 1.54, 0.24], [-0.72, 1.72 + p.cast * 0.3 - p.wind * 0.1, 0.45 + p.strike * 0.4]], 0.12, 0.08, snow)
    k.at({ pos: [-0.74, 2.1 + wave(p, 0.05) + p.cast * 0.35, 0.5 + p.strike * 0.5], rot: [0, p.t * 60, 0], scale: 1.15 + p.cast * 0.5 }, () => {
      k.cone([0, 0, 0], [0, 0.26, 0], 0.11, ice)
      k.cone([0, 0, 0], [0, -0.2, 0], 0.11, ice)
    })
    k.tube([[0, 0.3, -0.4], [0.3, 0.2, -0.8], [0.75, 0.35, -0.95], [0.95 + wave(p, 0.06), 0.8, -0.85]], 0.17, 0.13, snow)
    k.tube([[0.95 + wave(p, 0.06), 0.84, -0.85], [0.85 + wave(p, 0.12), 1.25, -0.8]], 0.16, 0.03, sable)
  },
}

const gold = paint('#eab443', { gloss: 0.5 })
const lamplight = paint('#ffe08a', { glow: true })
const ermine = ([x, y]: V3) => (y < -1.42 ? (Math.hypot((x - 0.06) / 0.035, (y + 1.55) / 0.07) < 1 ? sable : snow) : y < -1.36 ? gold : null)
const robe = paint('#4a6cc4', { gloss: 0.15 }, (u) => ermine(u) ?? (Math.abs(u[1] + 1.05 + Math.abs(u[0]) * 1.2) < 0.045 ? silkLight : null))
const robeFold = paint('#3c58ad', { gloss: 0.15 }, ermine)
const drift = paint('#eef3fb', cold, ([x, , z]) => (Math.hypot(((((x * 3 + 9) % 1) + 1) % 1) - 0.5, (((z * 3 + 9) % 1) + 1) % 1 - 0.5) < 0.16 ? sable : null))

// Ermine sovereign in robe and icicle crown
const rimeregent: Creature = {
  id: 'rimeregent', size: 1, head: { at: [0, 2.6, 0.25], r: 1.05 },
  build(k, p) {
    const thrust = p.strike * 0.5 - p.wind * 0.15
    k.soft(0.14, () => {
      k.tube([[0, 0.4, 0.05], [0, 1.2, 0.05], [0, 2.1, 0.12]], 0.42, 0.2, snow)
    })
    around(14, (angle, i) => k.at({ rot: [0, angle + 13 + (angle < 180 ? 14 : -14) * (1 - Math.abs(180 - angle) / 180), 0] }, () => {
      k.plate([[-0.07, 0], [0.07, 0], [0.24, -1.7], [-0.24, -1.7]], 0.05, i % 2 ? robe : robeFold, { pos: [0, 1.86, 0.2], rot: [-21 + wave(p, 1.5, i / 7) - p.cast * 4, 0, 0] })
    }))
    cancelLean(k, p, () => k.soft(0.2, () => {
      k.ball([0, 0.26, -0.72], [0.68, 0.3, 0.5], snow)
      k.ball([0, 0.12, -1.0], [0.74, 0.14, 0.6], drift)
      k.ball([0.12, 0.1, -1.5], [0.6, 0.12, 0.5], drift)
      k.both(() => k.ball([0.45, 0.1, -1.7], [0.26, 0.12, 0.26], snow))
    }))
    steps(8).forEach((t, i) => {
      const angle = (t - 0.5) * 190
      k.at({ pos: [0, 1.95, -0.08], rot: [-14, 0, -angle] }, () => {
        const long = (i % 2 ? 0.82 : 1.04) + p.cast * 0.12
        k.plate([[-0.09, 0.2], [0.09, 0.2], [0.13, long * 0.66], [0, long], [-0.13, long * 0.66]], 0.05, i % 2 ? iceTip : iceSheet)
      })
    })
    around(9, (angle) => k.at({ pos: [0, 1.94, 0.1], rot: [0, angle + 20, 0] }, () => k.ball([0, 0, 0.27], [0.15, 0.13, 0.16], snow)))
    k.at({ pos: [0, 2.38, 0.24], rot: [p.strike * 10 - p.wind * 6, 0, 0] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 0.06, 0], [0.33, 0.34, 0.33], snow)
        k.ball([0, -0.06, 0.28], [0.15, 0.13, 0.2], snow)
      })
      k.both(() => {
        k.plate([[-0.09, 0], [-0.11, 0.18], [0, 0.32], [0.11, 0.18], [0.09, 0]], 0.06, snow, { pos: [0.29, 0.22, -0.06], rot: [0, 20, -48] })
        k.eye([0.17, 0.09, 0.29], [0.5, 0.05, 1], [0.1, 0.1], { style: 'calm', iris: '#e8a92e', tilt: 14 })
      })
      k.ball([0, 0, 0.47], [0.06, 0.045, 0.04], nose)
      k.ring([0, 0.31, -0.02], 0.25, 0.05, gold, [-6, 0, 0])
      around(7, (angle, i) => k.at({ pos: [0, 0.31, -0.02], rot: [-6, angle, 0] }, () => k.cone([0, 0, 0.24], [0, i === 0 ? 0.62 : 0.4, 0.32], 0.08, ice)))
      k.ball([0, 0.33, 0.25], 0.06, lamplight)
    })
    k.ball([0, 1.78, 0.36], 0.09, lamplight)
    k.at({ pos: [0, 1.04, -0.565 - p.cast * 0.06], rot: [-21, 180, 0] }, () => {
      for (const angle of [0, 60, 120]) k.at({ rot: [0, 0, angle] }, () => {
        k.limb([0, -0.38, 0], [0, 0.38, 0], 0.035, 0.035, iceTip)
        for (const end of [-1, 1]) k.both(() => k.limb([0, 0.2 * end, 0], [0.12, 0.32 * end, 0], 0.028, 0.028, iceTip))
      })
      k.ball([0, 0, 0.02], 0.08, lamplight)
    })
    k.tube([[-0.3, 1.66, 0.12], [-0.62, 1.36, 0.3], [-0.72, 1.32 + p.cast * 0.3, 0.6 + thrust]], 0.14, 0.09, robeFoldPlain)
    k.ball([-0.72, 1.34 + p.cast * 0.3, 0.66 + thrust], 0.11, snow)
    k.at({ pos: [-0.74, 1.34 + p.cast * 0.3, 0.7 + thrust], rot: [p.strike * 40 - p.wind * 14, 0, 4] }, () => {
      k.limb([0, -1.2, 0], [0, 0.95, 0], 0.045, 0.045, gold)
      k.ball([0, 1.16, 0], 0.15 + p.cast * 0.04, lamplight)
      around(4, (angle) => k.at({ pos: [0, 0.96, 0], rot: [0, angle + 45, 0] }, () => k.cone([0, 0, 0.1], [0, 0.44, 0.24], 0.07, ice)))
    })
    k.tube([[0.3, 1.66, 0.12], [0.62, 1.38, 0.2], [0.6, 1.2 + p.cast * 0.6, 0.45 + p.cast * 0.1]], 0.14, 0.09, robeFoldPlain)
    k.ball([0.6, 1.2 + p.cast * 0.6, 0.52 + p.cast * 0.1], 0.1, snow)
  },
}
const iceSheet = paint('#8fd6f2', { gloss: 0.3 }, ([x, y]) => (Math.abs(x) < 0.02 || y > 0.86 ? iceTip : null))
const robeFoldPlain = paint('#3c58ad', { gloss: 0.15 })

const cocoa = paint('#7d5a48', { grain: 0.06 })
const lockTip = ([, y]: V3) => (y > 0.72 ? iceTip : null)
const lockDark = paint('#7d5a48', { contrast: 1.1 }, lockTip)
const lockLight = paint('#9a7258', { contrast: 1.1 }, lockTip)
const lockLightPlain = paint('#9a7258', { contrast: 1.1 })
const muzzle = paint('#e8c3ae')
const horn = paint('#efe2c8', { gloss: 0.3 }, ([, y]) => (y < 0.2 ? cocoa : null))
const hoofStone = paint('#5b5a72', { grain: 0.1 })

// Yak calf that is mostly fringe
const yaklet: Creature = {
  id: 'yaklet', size: 0.78, head: { at: [0, 1.0, 0.3], r: 0.95 },
  build(k, p) {
    k.ball([0, 0.85, -0.05], [0.7, 0.62, 0.78], cocoa)
    k.ball([0, 1.22, 0.32], [0.46, 0.3, 0.42], cocoa)
    k.both((side) => {
      for (const z of [0.36, -0.42]) {
        const stamp = side * p.strike * 0.15
        k.limb([0.3, 0.42, z], [0.3, 0.16, z + stamp], 0.17, 0.13, lockLightPlain)
        k.limb([0.3, 0.1, z + 0.02 + stamp], [0.3, 0.05, z + 0.05 + stamp], 0.12, 0.13, hoofStone)
      }
      k.tube([[0.38, 1.3, 0.32], [0.56, 1.44, 0.36], [0.62, 1.66, 0.34]], 0.11, 0.04, horn)
      k.plate([[0, 0.08], [0.28, 0.1], [0.42, -0.06], [0.24, -0.14], [0, -0.08]], 0.07, lockLight, { pos: [0.52, 1.14, 0.34], rot: [0, 10, -14 + wave(p, 7) - p.hurt * 25] })
    })
    for (const [count, y, wide, long, lag] of [[15, 0.78, 0.68, 0.6, 0], [13, 1.12, 0.56, 0.62, 0.15]] as const) around(count, (angle, i) => {
      const front = Math.abs(((angle + 180) % 360) - 180) < 40
      if (front) return
      k.at({ pos: [wave(p, 0.015, lag), y, -0.05], rot: [0, angle, 0] }, () => k.limb([0, 0, wide * 0.92], [wave(p, 0.04, i / 5 + lag), -long, wide * 1.16 + p.wind * 0.05], 0.17, 0.045, i % 2 ? lockDark : lockLight))
    })
    k.ball([0, 0.66, 0.74], [0.3, 0.21, 0.2], muzzle)
    k.both(() => {
      k.ball([0.12, 0.72, 0.92], [0.045, 0.035, 0.03], sable)
      k.eye([0.27, 0.93, 0.72], [0.35, 0.05, 1], [0.13, 0.15], { style: 'bold', iris: '#4a86c4' })
    })
    k.line([[-0.09, 0.56, 0.93], [0, 0.53, 0.94], [0.09, 0.56, 0.93]], '#6b3f3c')
    for (const [x, long, tone] of [[-0.44, 0.62, 1], [-0.24, 0.36, 0], [0, 0.42, 1], [0.22, 0.34, 0], [0.44, 0.6, 1]] as V3[]) {
      const swing = wave(p, 0.03, x) + p.strike * 0.05
      k.limb([x * 0.3, 1.46, 0.2], [x * 0.9, 1.34, 0.6], 0.17, 0.16, tone ? cocoa : lockLightPlain)
      k.limb([x * 0.9, 1.34, 0.6], [x * 1.12 + swing, 1.34 - long, 0.86 - Math.abs(x) * 0.35], 0.16, 0.05, tone ? lockDark : lockLight)
    }
    for (const [x, tone] of [[-0.2, 0], [0, 1], [0.2, 0]] as V2[]) k.limb([x, 0.55, 0.55], [x * 1.1 + wave(p, 0.03, x), 0.2, 0.72], 0.15, 0.05, tone ? lockDark : lockLight)
    k.tube([[0, 1.0, -0.75], [wave(p, 0.08), 0.9, -1.0], [wave(p, 0.16), 0.6, -1.08]], 0.08, 0.13, lockLight)
  },
}

const hide = paint('#54404f', { grain: 0.06 })
const shagDark = paint('#54404f', { contrast: 1.1 })
const shagLight = paint('#6e5462', { contrast: 1.1 })
const slate = paint('#77809a', { grain: 0.14 }, ([x, y, z]) => (Math.abs(Math.sin(y * 6 + x * 3 + z * 2)) < 0.12 ? sable : null))
const hornGreat = paint('#d8cfc4', { gloss: 0.35 }, ([, y]) => (Math.abs(((y * 3) % 1) - 0.5) > 0.42 ? shagLight : null))

// Broad yak carrying its own snowdrift
const shiveryak: Creature = {
  id: 'shiveryak', size: 0.95, head: { at: [0, 1.25, 1.0], r: 1.1 },
  build(k, p) {
    const toss = p.strike * 16 - p.wind * 14 + wave(p, 1.5)
    k.soft(0.2, () => {
      k.ball([0, 1.45, 0.1], [0.92, 0.8, 0.8], hide)
      k.ball([0, 1.2, -0.75], [0.82, 0.68, 0.72], hide)
    })
    k.both((side) => {
      k.limb([0.5, 0.6, 0.35], [0.52, 0.16, 0.4 + side * p.strike * 0.2], 0.25, 0.24, shagDark)
      k.limb([0.5, 0.6, -0.95], [0.52, 0.16, -0.95], 0.25, 0.24, shagDark)
      k.box([0.52, 0.12, 0.45 + side * p.strike * 0.2], [0.27, 0.14, 0.28], 0.08, slate)
      k.box([0.52, 0.12, -0.92], [0.27, 0.14, 0.28], 0.08, slate)
    })
    around(24, (angle, i) => {
      const [x, z] = [Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)]
      if (i % 2) k.cone([x * 0.9, 1.04, -0.32 + z * 1.06], [x * 1.1 + wave(p, 0.015, i / 6), 0.2 + (i % 3) * 0.13 - p.cast * 0.1, -0.32 + z * 1.26], 0.15, ice)
      else k.limb([x * 0.82, 1.2, -0.32 + z * 0.98], [x * 0.99, 0.66, -0.32 + z * 1.15], 0.27, 0.13, i % 4 ? shagDark : shagLight)
    })
    k.soft(0.16, () => {
      k.ball([0, 2.08, 0.02], [0.66, 0.3, 0.6], snow)
      k.ball([0.05, 2.32, -0.12], [0.38, 0.24, 0.34], snow)
      k.ball([0, 1.8, -0.75], [0.62, 0.22, 0.52], snow)
      for (const [x, y, z] of [[0.72, 1.78, 0.1], [-0.72, 1.72, 0.05], [0.6, 1.5, -0.8], [-0.62, 1.54, -0.7], [0.3, 1.78, 0.62], [-0.25, 1.86, 0.6], [0.1, 1.48, -1.32]] as V3[]) k.ball([x, y, z], [0.17, 0.24, 0.17], snow)
    })
    k.at({ pos: [0, 1.32, 0.85], rot: [toss, 0, 0] }, () => {
      k.soft(0.12, () => {
        k.ball([0, 0, 0.12], [0.46, 0.46, 0.42], hide)
        k.ball([0, -0.3, 0.4], [0.32, 0.25, 0.27], muzzleCold)
      })
      k.both(() => {
        k.tube([[0.34, 0.26, 0.08], [0.78, 0.22, 0.16], [1.1, 0.46, 0.22], [1.14, 0.86, 0.16]], 0.18, 0.05, hornGreat)
        k.plate([[0, 0.08], [0.24, 0.08], [0.36, -0.08], [0.2, -0.16], [0, -0.08]], 0.07, shagLight, { pos: [0.42, 0.02, 0.1], rot: [0, 10, -26 + wave(p, 6)] })
        k.ball([0.12, -0.26, 0.65], [0.05, 0.045, 0.03], sable)
        k.eye([0.26, 0.02, 0.51], [0.35, 0, 1], [0.15, 0.14], { style: 'calm', iris: '#5cc4ea', tilt: 18 })
        k.cone([0.12, -0.48, 0.42], [0.13, -0.86, 0.42], 0.08, ice)
      })
      k.cone([0, -0.5, 0.48], [0, -1.02, 0.46], 0.09, ice)
      for (const [x, long] of [[-0.42, 0.46], [-0.17, 0.16], [0.03, 0.22], [0.2, 0.14], [0.43, 0.46]] as V2[]) k.tube([[x * 0.4, 0.5, 0.1], [x, 0.4, 0.42], [x * 1.12 + wave(p, 0.02, x), 0.4 - long, 0.58 - Math.abs(x) * 0.5]], 0.15, 0.05, x > 0 ? shagLight : shagDark)
    })
    k.tube([[0, 1.3, -1.4], [wave(p, 0.08), 1.1, -1.65], [wave(p, 0.16), 0.7, -1.72]], 0.1, 0.17, shagLight)
  },
}
const muzzleCold = paint('#c9b2ae')

const dusk = paint('#3b4488', { gloss: 0.1 }, ([x, y, z]) => (y < -0.5 ? underbelly : [[0.35, 0.3], [-0.25, 0.52], [-0.7, 0.18], [0.75, 0.05]].some(([a, b]) => Math.hypot(z - a!, y - b!) < 0.075 && Math.abs(x) > 0.2) ? star : null))
const duskPlain = paint('#3b4488', { gloss: 0.1 })
const star = paint('#dff3ff', { glow: true })
const underbelly = paint('#a9b6e6')
const cheek = paint('#dfe6fb', cold)
const AURORA = ['#4fe3a0', '#3fd6c4', '#4fa8ee', '#9a78ee', '#e47fd0'].map((color) => paint(color, { glow: true }))
const aurora = (tall: number) => paint('#4fe3a0', { glow: true }, ([x, y]) => AURORA[Math.min(4, Math.max(0, Math.floor((y / tall) * 5.4 + Math.sin(Math.floor(x * 14) * 2.4) * 0.55)))]!)
const curtain = (long: number, tall: number, phase: number): V2[] => [
  ...steps(5).map((t): V2 => [long * (1 - t), Math.sin(t * 6 + phase) * 0.06 - Math.sin(t * Math.PI) * 0.08]),
  ...steps(12).map((t, i): V2 => [t * long * 1.2 - 0.02 + (i % 2) * 0.05, tall * (0.4 + 0.6 * Math.sin(Math.PI * (0.1 + t * 0.78))) * (0.86 + 0.14 * Math.sin(t * 8 + phase)) - (i % 2) * tall * 0.12]),
]

// Lynx trailing curtains of aurora
const borealynx: Creature = {
  id: 'borealynx', size: 1, head: { at: [0, 1.62, 1.12], r: 0.95 },
  build(k, p) {
    const stalk = p.strike * 0.35 - p.wind * 0.15
    const beat = p.t * TAU
    k.soft(0.16, () => {
      k.ball([0, 1.0, 0.55], [0.36, 0.44, 0.46], dusk)
      k.ball([0.08, 0.98, -0.2], [0.28, 0.32, 0.78], dusk, [0, -6, 0])
      k.ball([0.18, 0.96, -1.0], [0.33, 0.4, 0.46], dusk)
      k.limb([0, 1.15, 0.7], [0, 1.42, 0.95], 0.27, 0.25, duskPlain)
    })
    k.both((side) => {
      k.tube([[0.25, 0.85, 0.6], [0.28, 0.5, 0.56 + side * 0.2 + stalk], [0.28, 0.12, 0.66 + side * 0.32 + stalk]], 0.17, 0.11, duskPlain)
      k.ball([0.28, 0.1, 0.77 + side * 0.32 + stalk], [0.17, 0.12, 0.21], cheek)
      k.tube([[0.32 + side * 0.17, 0.85, -1.05], [0.34 + side * 0.17, 0.5, -0.82 - side * 0.18], [0.34 + side * 0.17, 0.36, -1.24 - side * 0.18], [0.34 + side * 0.17, 0.12, -1.18 - side * 0.18]], 0.22, 0.1, duskPlain)
      k.ball([0.34 + side * 0.17, 0.1, -1.08 - side * 0.18], [0.16, 0.11, 0.21], cheek)
    })
    const flare = p.cast * 0.35 + p.strike * 0.12
    k.plate(curtain(1.5, 1.3 + flare, beat), 0.03, aurora(1.25 + flare), { pos: [-0.04, 1.42, 0.86], rot: [wave(p, 4), 76, -6] })
    k.plate(curtain(0.8, 0.8 + flare, beat + 2), 0.03, aurora(0.8 + flare), { pos: [0.26, 1.2, 0.84], rot: [22 + wave(p, 5, 0.2) + p.cast * 12, 70, 6] })
    k.plate(curtain(0.9, 0.85 + flare, beat + 3), 0.03, aurora(0.85 + flare), { pos: [-0.3, 1.2, 0.84], rot: [-20 + wave(p, 5, 0.2) - p.cast * 12, 86, 4] })
    k.at({ pos: [0, 1.55, 1.08], rot: [p.strike * 12 - p.wind * 8, 0, 0], scale: 1.18 }, () => {
      k.soft(0.1, () => {
        k.ball([0, 0, 0], [0.39, 0.34, 0.36], duskPlain)
        k.both(() => k.ball([0.09, -0.12, 0.3], [0.13, 0.1, 0.12], cheek))
        k.ball([0, -0.2, 0.26], [0.1, 0.08, 0.1], cheek)
      })
      k.both(() => {
        k.plate([[-0.15, 0], [0.15, 0], [0.05, 0.4]], 0.08, duskPlain, { pos: [0.25, 0.22, -0.02], rot: [0, 15, -18 - p.hurt * 30] })
        k.plate([[-0.07, 0], [0.07, 0], [0.03, 0.22]], 0.03, underbelly, { pos: [0.255, 0.25, 0.05], rot: [0, 15, -18 - p.hurt * 30] })
        k.cone([0.37, 0.52, -0.02], [0.48, 0.76 + wave(p, 0.03), -0.08], 0.05, star)
        k.plate([[0, 0.14], [0.2, 0.06], [0.34, -0.14], [0.2, -0.13], [0.22, -0.36], [0.08, -0.24], [0, -0.34]], 0.07, cheek, { pos: [0.26, -0.06, 0.1], rot: [0, 32, 0] })
        k.eye([0.2, 0.06, 0.32], [0.45, 0.05, 1], [0.13, 0.12], { style: 'calm', iris: '#35d694', tilt: 18 })
      })
      k.ball([0, -0.04, 0.43], [0.07, 0.05, 0.04], nose)
      k.line([[-0.1, -0.2, 0.42], [0, -0.16, 0.45], [0.1, -0.2, 0.42]], '#262a5c')
    })
    const lash = wave(p, 5) + p.cast * 14
    k.at({ pos: [0.2, 1.1, -1.3], rot: [0, 50, lash] }, () => {
      k.tube([[-0.1, 0, 0], [0.22, -0.02, 0], [0.6, 0.1, 0], [0.95, 0.42, 0], [1.15, 0.85, 0], [1.12, 1.25, 0]], 0.12, 0.05, duskPlain)
      k.plate(curtain(1.25, 0.85 + flare, beat + 1), 0.03, aurora(0.85 + flare), { pos: [0.62, 0.16, 0], rot: [6, 0, 58] })
      k.plate(curtain(1.1, 0.6 + flare, beat + 4), 0.03, aurora(0.6 + flare), { pos: [0.72, 0.2, 0.1], rot: [-20, 0, 50] })
    })
  },
}

export const FROST: Creature[] = [erminkle, erminence, rimeregent, yaklet, shiveryak, borealynx]
