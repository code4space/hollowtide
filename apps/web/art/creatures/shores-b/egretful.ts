import { clamp, mix, type V2, type V3 } from '../../kit/math.ts'
import { along, beats, stride, toward } from '../../kit/poses.ts'
import { viewOf } from '../../kit/render.ts'
import { paint, smooth, STILL, wave, type Creature, type Gait, type Material, type Pose, type Rig } from '../../kit/rig.ts'
import { arc, besides, count, most, share, TAU, TO_VIEWER } from './tools.ts'

const plume = paint('#c3cbdc', { shade: '#2c2f6b' })
const plumePale = paint('#e9edf4', { shade: '#4a4f8c' })
const INKED = '#28264f'
const inked = paint(INKED, { gloss: 0.25 })
const inkSoft = paint('#6b6f9c')
const shank = paint('#4b4a6e')
const slipper = paint('#e9b65a', { gloss: 0.2 })
const beakGold = paint('#e9b65a', { gloss: 0.3 }, ([, y]) => (y > 0.72 ? inked : null))
const lore = paint('#8fb9d8')

const FEATHER: V2[] = smooth([[-0.05, 0], [0.05, 0], [0.1, 0.4], [0.115, 0.78], [0, 1.02], [-0.115, 0.78], [-0.1, 0.4]], 2)
// Dipped, and dried unevenly
const dipped = (base: Material, seed: number) => paint(base.color, base.look, ([x, y]) => {
  const edge = 0.6 + Math.sin(x * 38 + seed * 2.1) * 0.05
  return y > edge ? inked : y > edge - 0.09 ? inkSoft : null
})
const FEATHERS = count(7).map((i) => dipped(i % 2 ? plume : plumePale, i))
interface Fan { from: number; to: number; long: number; feathers?: number }
// Feathers spread from the wrist, turned to whoever looks
const fan = (k: Rig, wrist: V3, { from, to, long, feathers = 6 }: Fan) => k.at({ pos: wrist, rot: [0, TO_VIEWER, 0] }, () => {
  for (const i of count(feathers)) {
    const angle = mix(from, to, i / (feathers - 1))
    const reach = long * (0.82 + Math.sin(((i + 0.8) / feathers) * Math.PI) * 0.2)
    k.at({ pos: [0, 0, i * 0.022], rot: [0, 0, angle], scale: [reach * 1.15, reach, 1] }, () => k.plate(FEATHER, 0.03, FEATHERS[i % 7]!, { round: 0.012 }))
    k.at({ pos: [0, 0, i * 0.022 + 0.03], rot: [0, 0, angle], scale: [reach * 0.95, reach * 0.5, 1] }, () => k.plate(FEATHER, 0.04, i % 2 ? plumePale : plume, { round: 0.012 }))
  }
  k.ball([0, 0, 0.08], [0.13, 0.12, 0.1], plume)
})

// Stands on the ground while the body leans
function unmoved(k: Rig, p: Pose, gait: Gait, build: () => void) {
  const [m, level] = [viewOf(p, 0, gait), viewOf(STILL, 0)]
  const size = [0, 1, 2].map((column) => Math.hypot(m[column]!, m[column + 4]!, m[column + 8]!)) as V3
  const degrees = (angle: number) => (angle * 360) / TAU
  const lean = degrees(Math.atan2(-m[6]!, m[10]!) - Math.atan2(-level[6]!, level[10]!))
  const roll = degrees(Math.atan2(-m[1]! / size[1], m[0]! / size[0]))
  k.at({ scale: [1 / size[0], 1 / size[1], 1 / size[2]] }, () => k.at({ rot: [0, 0, -roll] }, () => k.at({ rot: [-lean, 0, 0] }, () => k.at({ pos: [0, -Math.hypot(m[7]!, m[11]!), 0] }, build))))
}

const water = paint('#34508f', { gloss: 0.2, contrast: 0.7 })
const waterDeep = paint('#27396f', { contrast: 0.7 })
const waterEdge = paint('#a9d6ee', { contrast: 0.7 })
const ripple = paint('#5f86c4', { contrast: 0.7 })
const mirrored = paint('#f3f7ff', { glow: true })
const mirroredWing = paint('#c9dcff', { glow: true })
const mirroredTip = paint('#7f9fe6', { glow: true })
const mirroredGold = paint('#ffd873', { glow: true })

// Down is up in there: x to the side, y away from the feet
interface Stroke { a: V2; b: V2; from: number; to: number; look: Material }
interface Better { open: number; neck: number; leg: number }
function figure({ open, neck, leg }: Better): Stroke[] {
  const strokes: Stroke[] = []
  const line = (points: V2[], from: number, to: number, look: Material) => points.slice(1).forEach((b, i) => {
    const at = (n: number) => mix(from, to, n / (points.length - 1))
    strokes.push({ a: points[i]!, b, from: at(i), to: at(i + 1), look })
  })
  const head: V2 = [-0.1 - neck * 0.14, 1.36 - neck * 0.1]
  line([[-0.04, 0.72], [0.06, 0.98], [-0.02 - neck * 0.06, 1.16], head], 0.075, 0.06, mirrored)
  line([head, [head[0] - 0.34, head[1] - 0.02 + (1 - neck) * 0.05]], 0.045, 0.02, mirroredGold)
  line([head, [head[0] + 0.02, head[1]]], 0.085, 0.08, mirrored)
  line([[0.02, 0.76], [0.06, 0.52]], 0.12, 0.05, mirrored)
  line([[0, 0.03], [0.02, 0.5]], 0.028, 0.032, mirrored)
  line([[0.05, 0.52], [0.24, 0.4 + leg * 0.06], [0.12 + leg * 0.36, 0.22 + leg * 0.2]], 0.032, 0.026, mirrored)
  // Tips up, like somebody who has practised
  for (const side of [-1, 1]) for (const i of count(5)) {
    const angle = mix(-1.1, -0.25 + i * 0.24, open)
    const long = mix(0.34, 0.92 - i * 0.07, open)
    const root: V2 = [side * 0.08 + 0.01, 0.74]
    const at = (far: number): V2 => [root[0] + side * Math.cos(angle) * far, root[1] + Math.sin(angle) * far]
    line([at(long * 0.68), at(long)], 0.06, 0.04, mirroredTip)
    line([root, at(long * 0.72)], 0.075, 0.06, i % 2 ? mirroredWing : mirrored)
  }
  line([[head[0] + 0.05, head[1]], [head[0] + 0.24, head[1] - 0.06], [head[0] + 0.36, head[1] - 0.24]], 0.035, 0.025, mirroredTip)
  return strokes
}
const within = ({ a, b, from, to }: Stroke, x: number, y: number) => {
  const [far, along] = besides(x, y, a, b)
  return far < mix(from, to, along)
}

const POOL: V2[] = smooth([[1.2, 0.0], [1.04, 0.42], [0.5, 0.66], [-0.18, 0.72], [-0.84, 0.5], [-1.2, 0.06], [-1.16, -0.5], [-0.76, -0.98], [-0.1, -1.18], [0.62, -1.06], [1.08, -0.56]], 3)
const FOOT = 0.42
const SLOPE = 28
function pool(k: Rig, p: Pose, better: Better) {
  const strokes = figure(better)
  const surface = paint(water.color, water.look, ([x, y]) => {
    const found = strokes.find((stroke) => within(stroke, x + Math.sin(y * 26 + p.t * TAU) * 0.012, FOOT - y))
    if (found) return found.look
    const far = Math.hypot(x, y - FOOT)
    if (share(far * 2.4 - p.t) < 0.1 && far < 0.62) return ripple
    const [rim, around] = [Math.hypot(x / 1.17, (y + 0.23) / 0.94), Math.atan2(y + 0.23, x)]
    if (rim > 0.965 + Math.sin(around * 5 + 1) * 0.05) return waterEdge
    return rim < 0.8 + Math.sin(around * 3 + p.t * TAU) * 0.05 ? waterDeep : null
  })
  k.at({ rot: [0, p.view === 'front' ? TO_VIEWER : TO_VIEWER - 180, 0] }, () => k.at({ rot: [SLOPE - 90, 0, 0] }, () => {
    k.plate(POOL, 0.03, surface, { pos: [0, -FOOT, 0], round: 0.015 })
    if (k.skin) POOL.filter(([, y], i) => y < -0.5 && i % 2 === 0).forEach(([x, y]) => k.ball([x * 0.96, y * 0.96 - FOOT, 0.06], 0.075, footlight))
  }))
}

const NECK: V3[] = [[0, 1.62, 0.24], [0, 1.7, 0.5], [0, 2.06, 0.5], [0, 2.36, 0.24], [0, 2.72, 0.3]]
const NECK_STAB: V3[] = [[0, 1.62, 0.26], [0, 1.72, 0.52], [0, 1.86, 0.76], [0, 1.86, 1.04], [0, 1.74, 1.3]]
const NECK_TALL: V3[] = [[0, 1.62, 0.22], [0, 1.82, 0.4], [0, 2.18, 0.4], [0, 2.52, 0.24], [0, 2.9, 0.28]]
const NECK_SUNK: V3[] = [[0, 1.62, 0.24], [0, 1.62, 0.5], [0, 1.88, 0.52], [0, 2.02, 0.28], [0, 2.22, 0.34]]
const NECK_DOWN: V3[] = [[0, 1.62, 0.26], [0, 1.72, 0.52], [0, 1.6, 0.76], [0, 1.3, 0.82], [0, 0.98, 0.78]]
const NECK_SAD: V3[] = [[0, 1.62, 0.24], [0, 1.82, 0.46], [0, 2.02, 0.66], [0, 1.98, 0.86], [0, 1.76, 0.96]]

const CREST: V2[] = [[0, 0.035], [0.2, 0.0], [0.42, -0.18], [0.56, -0.5], [0.6, -0.84], [0.5, -0.5], [0.36, -0.22], [0.16, -0.07], [0, -0.035]]
const crestLook = paint(INKED, { gloss: 0.2 })
const glitter = paint('#ffd45e', { gloss: 0.8, shade: '#8a3050' })
// For those who enter from the left
const headdress = (k: Rig, p: Pose) => {
  k.ring([0, 0.07, -0.04], 0.14, 0.035, glitter, [-18, 0, 0])
  for (const [i, lean] of [-44, -66, -88].entries())
    k.at({ pos: [0, 0.12, -0.05], rot: [lean + wave(p, 4, i * 0.2) + p.strike * 30, 0, 0], scale: [1.1, 0.5 - i * 0.03, 1] }, () => k.at({ rot: [0, 90, 0] }, () => k.plate(FEATHER, 0.05, FEATHERS[i]!, { round: 0.02 })))
  k.ball([0, 0.12, 0.12], 0.05, glitter)
}
const TULLE = (radius: number): V2[] => count(40).map((i) => {
  const reach = radius + Math.sin((i / 40) * TAU * 10) * 0.045
  return [Math.cos((i / 40) * TAU) * reach, Math.sin((i / 40) * TAU) * reach]
})
const tulle = (radius: number, look: Material) => paint(look.color, {}, ([x, y]) => (Math.hypot(x, y) > radius - 0.07 ? inked : null))
const TUTU = ([[0.62, plume], [0.56, plumePale], [0.46, plume]] as const).map(([radius, look]) => ({ outline: TULLE(radius), look: tulle(radius, look) }))
const tutu = (k: Rig, p: Pose) => TUTU.forEach(({ outline, look }, i) =>
  k.at({ pos: [0, 1.4 + i * 0.06, -0.06], rot: [-78 + p.joy * 8 + wave(p, 3, i * 0.12), 0, wave(p, 4, 0.1 + i * 0.1)] }, () => k.plate(outline, 0.022, look, { round: 0.01 })))
const footlight = paint('#fff2b0', { glow: true })

function slenderHead(k: Rig, p: Pose, gape: number) {
  k.soft(0.05, () => {
    k.ball([0, 0, 0], [0.145, 0.14, 0.19], plumePale)
    k.limb([0, -0.02, 0.1], [0, -0.03, 0.26], 0.1, 0.06, lore)
  })
  k.limb([0, -0.02, 0.2], [0, -0.06, 0.92], 0.065, 0.02, beakGold)
  if (gape) k.at({ pos: [0, -0.05, 0.16], rot: [gape * 16, 0, 0] }, () => k.limb([0, 0, 0], [0, -0.02, 0.66], 0.05, 0.018, beakGold))
  k.both(() => {
    k.eye([0.125, 0.03, 0.1], [0.85, 0.05, 0.7], [0.075, 0.075], { style: p.sad || p.rest ? 'sleepy' : p.strike ? 'angry' : 'calm', iris: '#f0a93c', dark: '#1d1a3c', look: [0, -0.3] })
    k.ball([0.1, 0.1, -0.02], [0.05, 0.04, 0.17], inked)
  })
  if (k.skin) headdress(k, p)
  else for (const [i, lift] of [-6, 14].entries()) k.plate(CREST, 0.03, crestLook, { pos: [i * 0.05 - 0.025, 0.1, -0.12], rot: [0, 90, lift + wave(p, 7, i * 0.2) + p.strike * 40 + p.cast * 24 + p.joy * 24 - p.sad * 10], round: 0.018 })
  k.wear([0, 0.02, -0.02], [0.17, 0.16, 0.2])
}

// Where each act puts the hiding wing, and how its feathers open
interface Wing { elbow: V3; wrist: V3; fan: Fan }
const HIDING: Wing = { elbow: [0.36, 1.7, 0.58], wrist: [0.3, 2.2, 1.04], fan: { from: 24, to: 122, long: 0.68 } }
const SPREAD: Wing = { elbow: [0.46, 1.74, 0.0], wrist: [0.8, 1.86, -0.04], fan: { from: -46, to: -150, long: 0.9 } }
const SWEPT: Wing = { elbow: [0.5, 1.6, -0.1], wrist: [0.66, 1.76, -0.42], fan: { from: -84, to: -146, long: 0.86 } }
const CURTAIN: Wing = { elbow: [0.4, 1.74, 0.5], wrist: [0.32, 2.06, 0.86], fan: { from: -14, to: 90, long: 0.8 } }
const HANGING: Wing = { elbow: [0.4, 1.46, 0.1], wrist: [0.42, 1.2, 0.02], fan: { from: 172, to: 208, long: 0.66 } }
const between = (home: Wing, ...goals: [number, Wing][]): Wing => {
  const pull = (pick: (wing: Wing) => number) => goals.reduce((value, [strength, wing]) => value + (pick(wing) - pick(home)) * strength, pick(home))
  return {
    elbow: toward(home.elbow, ...goals.map(([strength, wing]): [number, V3] => [strength, wing.elbow])), wrist: toward(home.wrist, ...goals.map(([strength, wing]): [number, V3] => [strength, wing.wrist])),
    fan: { from: pull((wing) => wing.fan.from), to: pull((wing) => wing.fan.to), long: pull((wing) => wing.fan.long) },
  }
}
const winged = (k: Rig, { elbow, wrist, fan: feathers }: Wing) => {
  k.limb([0.18, 1.6, 0.06], elbow, 0.12, 0.09, plume)
  k.limb(elbow, wrist, 0.09, 0.08, plume)
  fan(k, wrist, feathers)
}

// Long, loose, and never quite dry
const TRAIN: readonly (readonly [x: number, spread: number, long: number])[] = [[-0.1, -9, 0.74], [0, 0, 0.86], [0.1, 9, 0.76]]

// Stands in what might have been
const egretful: Creature = {
  id: 'egretful', size: 1, gait: 'drift', head: { at: [-0.05, 2.62, 0.42], r: 0.62 }, life: { nod: 0 },
  build(k, p) {
    const [peeks, dares] = beats(p)
    const late: Pose = { ...p, t: share(p.t - 0.22) }
    const better: Better = {
      open: clamp(0.62 + wave(late, 0.22) + p.strike * 0.4 + p.cast * 0.4 - p.wind * 0.2 - p.sleep * 0.7 + p.joy * 0.38 - p.rest * 0.3 - dares * 0.8),
      neck: clamp(0.2 + wave(late, 0.2, 0.1) + p.eat * 0.5 + dares * 0.6),
      leg: clamp(wave(late, 0.3, 0.3) + p.joy + p.strike * 0.8 + p.cast * 0.6),
    }
    unmoved(k, p, 'drift', () => {
      pool(k, p, better)
      k.ring([-0.05, 0.03, 0], 0.16 + p.t * 0.12, 0.018, waterEdge)
    })
    const [[swing, lift], [swing2, lift2]] = [stride(p, 0), stride(p, 0.5)]
    const sink = p.sleep * 0.1 + p.rest * 0.06
    const down = p.walk
    k.tube([[0.06, 1.36 - sink, -0.1], [0.07, 0.72 + lift * 0.1, -0.2 + swing * 0.1], [0.02, 0.05 + lift * 0.2, -0.02 + swing * 0.22]], 0.055, 0.038, shank)
    const raised = toward([0.02, 0.74 + wave(p, 0.03), 0.38], [down, [0.1, 0.05 + lift2 * 0.3, 0.06 + swing2 * 0.22]], [p.strike, [0.14, 0.66, -0.34]], [p.joy, [0.42, 1.0, 0.44]], [dares, [0.3, 0.96, 0.5]], [p.hurt, [0.1, 0.5, 0.2]])
    k.tube([[0.08, 1.36 - sink, 0], toward([0.04, 1.14, 0.66], [down, [0.1, 0.76 + lift2 * 0.24, 0.02 + swing2 * 0.14]], [p.strike, [0.13, 0.98, -0.06]], [p.joy, [0.2, 1.3, 0.52]], [dares, [0.18, 1.24, 0.52]]), raised], 0.055, 0.036, shank)
    for (const [foot, loose] of [[[0.02, 0.04 + lift * 0.2, -0.02 + swing * 0.22] as V3, 0], [raised, 1 - down]] as const) for (const [dx, dz] of [[-0.13, 0.17], [0, 0.23], [0.13, 0.17], [0, -0.13]] as const)
      k.limb(foot, [foot[0] + dx * (1 - loose * 0.6), foot[1] - 0.02 - loose * 0.15, foot[2] + dz * (1 - loose * 0.6)], 0.045, 0.03, k.skin ? inked : slipper)

    k.at({ pos: [0, -sink + wave(p, 0.012), 0], rot: [0, 0, p.hurt * 6 + wave(p, 1)] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 1.54, 0.04], [0.21, 0.23, 0.32], plume, [-24, 0, 0])
        k.ball([0, 1.46, -0.26], [0.15, 0.15, 0.28], plume, [-20, 0, 0])
      })
      if (k.skin) tutu(k, p)
      else TRAIN.forEach(([x, spread, long], i) => k.at({ pos: [x, 1.5, -0.38], rot: [104 + p.strike * 34 - p.cast * 10 + wave(p, 4, i * 0.15), 0, spread * (1 + p.joy + p.cast)], scale: [1.1, long * 0.92, 1] }, () => k.plate(FEATHER, 0.03, FEATHERS[(i + 2) % 7]!, { round: 0.012 })))
      const neck = along(NECK, [p.strike, NECK_STAB], [most(p.cast, dares, p.joy), NECK_TALL], [most(p.sleep, p.rest * 0.7, p.hurt * 0.6, p.wind * 0.5), NECK_SUNK], [p.eat, NECK_DOWN], [p.sad, NECK_SAD])
        .map(([x, y, z], i): V3 => [x + wave(p, 0.012 * i, 0.1), y, z])
      const head = neck.at(-1)!
      k.soft(0.05, () => {
        k.tube([neck[0]!, ...arc(neck[1]!, [neck[1]![0], neck[1]![1] + 0.16, neck[1]![2] + 0.1], [neck[3]![0], neck[3]![1] - 0.2, neck[3]![2] - 0.08], neck[3]!, 5), head], 0.13, 0.085, plume)
      })
      k.at({ pos: head, rot: [16 - p.cast * 30 - p.joy * 20 - dares * 26 + p.strike * 16 + p.eat * 62 + p.sad * 34 + p.sleep * 4 + p.rest * 8 + wave(p, 2, 0.1), p.view === 'front' ? -6 : 0, 0] }, () => {
        slenderHead(k, p, p.cast * 0.8 + p.joy * 0.8)
        if (p.eat) k.ball([0, -0.1, 0.9], [0.05, 0.06, 0.15], waterEdge, [0, 70, 0])
      })
      const opens = most(p.cast, p.joy, dares)
      winged(k, between(HIDING, [p.wind * 0.6 + p.hurt, CURTAIN], [p.strike, SWEPT], [opens, SPREAD], [most(p.eat, p.sad), HANGING], [peeks * 0.35, SWEPT], [p.sleep * 0.4, CURTAIN]))
      k.both((side) => {
        if (side > 0) return
        if (p.strike || opens) return winged(k, between(HANGING, [p.strike, SWEPT], [opens, SPREAD]))
        k.at({ pos: [0.23, 1.62, 0.02], rot: [0, 80, -46 + wave(p, 2)] }, () => {
          for (const i of count(4)) k.at({ rot: [0, 0, -100 - i * 13], scale: [1.5, 0.9 - i * 0.08, 1] }, () => k.plate(FEATHER, 0.03, FEATHERS[i]!, { pos: [0, 0, i * 0.02], round: 0.012 }))
        })
      })
    })
  },
}

export const EGRETS: Creature[] = [egretful]
