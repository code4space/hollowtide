import { enliven } from '../kit/living.ts'
import { apply, invert, multiply, turn, type V2, type V3 } from '../kit/math.ts'
import { viewOf } from '../kit/render.ts'
import { paint, Rig, smooth, tint, wave, type Creature, type Material, type Pose } from '../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const disc = (radius: number, corners = 22): V2[] => count(corners).map((i) => [Math.cos((i / corners) * TAU) * radius, Math.sin((i / corners) * TAU) * radius])
const starShape = (points: number, waist: number): V2[] => count(points * 2).map((i) => {
  const size = i % 2 ? waist : 1
  return [Math.sin((i / points) * Math.PI) * size, Math.cos((i / points) * Math.PI) * size]
})
// Open curve through every point
const curve = (points: V3[], steps = 3): V3[] => points.slice(0, -1).flatMap((_, i) => count(steps).map((s): V3 => {
  const [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!]
  const t = s / steps
  const along = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
  return [along(0), along(1), along(2)]
})).concat([points.at(-1)!])
// Pulls a hand towards each active goal
const reach = (home: V3, ...goals: [strength: number, goal: V3][]) =>
  goals.reduce<V3>((spot, [strength, goal]) => [0, 1, 2].map((k) => spot[k]! + (goal[k]! - home[k]!) * strength) as V3, home)

const around = (k: Rig, n: number, build: (i: number) => void, from = 0) => count(n).forEach((i) => k.at({ rot: [0, from + (i * 360) / n, 0] }, () => build(i)))

// Undoes the kit nod, which tears looms
const bowsAlone = (self: Creature): Creature => ({
  ...self,
  build(k, p) {
    self.build(k, p)
    const probe = new Rig()
    probe.ball(self.head.at, 1, silk)
    const before = probe.prims[0]!.matrix
    probe.prims.push(...k.prims.map((prim) => ({ ...prim })))
    probe.eyes.push(...k.eyes.map((eye) => ({ ...eye })))
    probe.marks.push(...k.marks.map((mark) => ({ ...mark })))
    enliven(probe, self, { ...p, walk: 0 }, { height: 1, legs: new Set(), middle: 0, fourLegged: false })
    const undo = multiply(before, invert(probe.prims[0]!.matrix))
    k.prims.forEach((prim, i) => {
      if (probe.prims[i + 1]!.matrix !== prim.matrix) prim.matrix = multiply(undo, prim.matrix)
    })
    k.eyes.forEach((eye, i) => {
      if (probe.eyes[i]!.at !== eye.at) Object.assign(eye, { at: apply(undo, eye.at), right: turn(undo, eye.right), up: turn(undo, eye.up) })
    })
    k.marks.forEach((mark, i) => {
      if (probe.marks[i]!.normal !== mark.normal) Object.assign(mark, { points: mark.points.map((point) => apply(undo, point)), normal: turn(undo, mark.normal) })
    })
  },
})
const bowOf = (p: Pose) => p.sleep * 12 + p.eat * 15 + p.sad * 14 - p.joy * 8
const tilted = (k: Rig, [x, y, z]: V3, rot: V3, build: () => void) => k.at({ pos: [x, y, z], rot }, () => k.at({ pos: [-x, -y, -z] }, build))

// Turns a flat shape towards the viewer
const facing = (p: Pose): V3 => {
  const view = viewOf(p)
  const [wide, tall, deep] = stiff(p)
  return [Math.asin(-view[9]! * tall), Math.atan2(view[8]! * wide, view[10]! * deep), Math.atan2(view[1]!, view[5]!)].map((angle) => (angle * 360) / TAU) as V3
}
// Undoes the squash for rigid parts
const stiff = (p: Pose): V3 => {
  const view = viewOf(p)
  return [0, 1, 2].map((column) => 1 / Math.hypot(view[column]!, view[column + 4]!, view[column + 8]!)) as V3
}

const fourStar = starShape(4, 0.28)
const twinkle = (k: Rig, pos: V3, size: number, light: Material, turn = 0) => k.at({ pos, rot: [0, 34, turn], scale: size }, () => {
  k.plate(fourStar, 0.14, light, { round: 0.05 })
  k.ball([0, 0, 0], 0.34, light)
})

const silk = paint('#ffe493', { glow: true })
const silkDeep = paint('#ffb65e', { glow: true })
const silkWhite = paint('#fffbe6', { glow: true })
const fuzz = paint('#6d4fa8', { grain: 0.05 })
const fuzzDeep = paint('#553a8c', { grain: 0.05 })
const fuzzLight = paint('#a88be0', { grain: 0.04 })
const muzzle = paint('#e9d9f6')
const spiderFace = paint('#6d4fa8', { grain: 0.05 }, ([x, y, z]) => (z > 0.1 && y < 0.24 - Math.abs(Math.abs(x) - 0.36) * 1.1 ? muzzle : null))
const blush = paint('#ff9db0')
const reel = paint('#dc9f62', { gloss: 0.2 }, ([x, y]) => (Math.abs(Math.hypot(x, y) - 0.33) < 0.045 ? reelDark : null))
const reelDark = paint('#a4643f')
const steel = paint('#c6d3ea', { gloss: 0.6 })

// Coils climb the belly without a seam
const wound = (turn: number) => paint('#ffd06e', { glow: true }, ([x, y, z]) => {
  const coil = (y * 3.6 + Math.atan2(x, z) / TAU - turn + 9) % 1
  return coil < 0.3 ? silkDeep : coil > 0.72 ? silk : null
})
// Orb web, flat in the local XY plane
const orbWeb = (k: Rig, radius: number, light: Material, spokes = 8) => {
  const corner = (i: number, reach: number): V3 => [Math.sin((i / spokes) * TAU) * reach, Math.cos((i / spokes) * TAU) * reach, 0]
  for (const i of count(spokes)) {
    k.limb([0, 0, 0], corner(i, radius), 0.022, 0.022, light)
    for (const reach of [0.5, 0.88]) k.limb(corner(i, radius * reach), corner(i + 1, radius * reach), 0.02, 0.02, light)
  }
}
const satin = paint('#ff8fa8', { gloss: 0.35 })
const satinPale = paint('#ffd7c9', { gloss: 0.35 })
const loopShape = smooth([[0, 0], [0.3, 0.24], [0.62, 0.2], [0.66, -0.12], [0.34, -0.18]], 3)
const silkBow = (k: Rig, p: Pose, pos: V3, size: number) => k.at({ pos, scale: size }, () => {
  k.both((side) => {
    k.plate(loopShape, 0.12, satin, { rot: [0, 24, wave(p, 5, side * 0.1)], round: 0.04 })
    k.plate([[-0.08, 0], [0.1, 0], [0.34, -0.62], [0.2, -0.56], [0.08, -0.68]], 0.08, satinPale, { pos: [0.06, -0.06, -0.04], rot: [0, 10, 8 + wave(p, 6, 0.2)], round: 0.03 })
  })
  k.ball([0, 0, 0.06], [0.14, 0.15, 0.12], satinPale)
})
const goldRay = paint('#ffce5a', { gloss: 0.5 })
// Sun with rays, in the XY plane
const sunCrest = (k: Rig, size: number, rays: number) => {
  for (const i of count(rays)) k.at({ rot: [0, 0, 90 - (i * 180) / (rays - 1)] }, () => k.cone([0, size * 0.9, 0], [0, size * (i % 2 ? 1.5 : 1.8), 0], size * 0.2, goldRay))
  k.ball([0, 0, 0], [size, size, size * 0.4], silkDeep)
}

// Its own web, pulled up like a blanket
const webBlanket = (k: Rig, p: Pose) => {
  const ribs = 12
  const at = (i: number, t: number): V3 => {
    const angle = (i / ribs) * TAU
    const hem = 0.2 + 0.8 * Math.max(0, Math.cos(angle)) ** 2
    const reach = Math.sin(t * 1.5)
    return [Math.sin(angle) * 0.92 * reach, 1.56 - (1.56 - hem) * t ** 1.8 + p.breath * 0.015, 0.04 + Math.cos(angle) * 0.98 * reach]
  }
  for (const i of count(ribs)) {
    k.tube([0, 0.3, 0.55, 0.8, 1].map((t) => at(i, t)), 0.022, 0.022, silk)
    for (const t of [0.4, 0.7, 1]) k.limb(at(i, t), at(i + 1, t), 0.02, 0.02, t === 1 ? silkDeep : silk)
    k.ball(at(i, 1), 0.05, silkWhite)
  }
}
const needle = (k: Rig, p: Pose) => {
  k.limb([0.36, 0.2, -0.24], [0.53, 1.36, 0.02], 0.03, 0.045, steel)
  k.ring([0.545, 1.43, 0.03], 0.055, 0.03, steel, [90, 0, 15])
  if (k.skin) return k.at({ pos: [0.5, 1.22, 0], rot: facing(p) }, () => silkBow(k, p, [0, 0, 0.1], 0.44))
  const droop = p.sad * 0.3 + p.sleep * 0.2
  const end: V3 = [0.84 + wave(p, 0.05, 0.3), 1.3 - droop * 1.6 + wave(p, 0.05, 0.1), 0.1]
  k.tube(curve([[0.28, 0.98, -0.1], [0.545, 1.44, 0.03], [0.72, 1.14 - droop + wave(p, 0.04), 0.06], end]), 0.024, 0.024, silk)
  twinkle(k, end, 0.12 + wave(p, 0.03, 0.2), silkWhite, p.t * 90)
}
const spool = (k: Rig, p: Pose) => {
  k.plate(disc(0.47), 0.1, reel, { rot: [90, 0, 0], round: 0.04 })
  k.ball([0, 0.46, 0], [0.5, 0.44, 0.5], wound(p.t + p.special))
  k.plate(disc(0.47), 0.1, reel, { pos: [0, 0.92, 0], rot: [90, 0, 0], round: 0.04 })
  k.ball([0, 0.98, 0], [0.13, 0.04, 0.13], reelDark)
  if (k.skin) around(k, 12, () => k.cone([0, 0.92, 0.46], [0, 0.94, 0.68], 0.1, goldRay))
  needle(k, p)
}
const stubbyLegs = (k: Rig, p: Pose, crouch: number, tuck: number) => k.both((side) => {
  for (const [i, z] of [0.36, -0.04, -0.42].entries()) {
    const phase = (p.t + (i + (side === 1 ? 0 : 1)) * 0.5) * TAU
    const swing = p.walk * Math.cos(phase) * 0.14
    const lift = p.walk * Math.max(0, -Math.sin(phase)) * 0.18 + (i === 0 ? p.wind * 0.12 : 0) + p.joy * 0.05
    const spread = 0.88 - tuck * 0.2 - Math.abs(z) * 0.14 + p.hurt * 0.08
    const foot: V3 = [spread, 0.08 + lift, z * 1.35 + swing + p.strike * 0.06]
    const knee: V3 = [spread * 0.76, 0.8 - crouch * 0.8 + lift * 0.7, z * 1.15 + swing * 0.5]
    k.limb([0.22, 0.58 - crouch, z * 0.55], knee, 0.11, 0.115, fuzz)
    k.limb(knee, foot, 0.115, 0.075, fuzzDeep)
    k.ball(foot, [0.1, 0.085, 0.12], muzzle)
  }
})

// Thread between the paws, one bead
const catsCradle = (k: Rig, p: Pose, [x, y, z]: V3) => {
  const mid: V3 = [0, y - 0.13 + wave(p, 0.035) + p.wind * 0.12 + p.cast * 0.52 + p.joy * 0.5 - p.sad * 0.1, z + 0.08]
  const line = curve([[-x, y, z], mid, [x, y, z]], 4)
  k.tube(line, 0.024, 0.024, silk)
  k.ball(line[Math.round((0.5 + wave(p, 0.4)) * 8)]!, 0.05, silkWhite)
}
const spunStar = (k: Rig, p: Pose, [x, y, z]: V3) => {
  const [size, heart] = [0.1 + p.special * 0.42, [0, 1.2 + p.special * 0.76, z + 0.06] as V3]
  for (const side of [-1, 1]) k.limb([x * side, y, z], heart, 0.022, 0.022, silk)
  k.at({ pos: heart, rot: [-8, 24, 0], scale: size }, () => {
    k.plate(starShape(4, 0.34).map(([x, y]): V2 => [x * 0.78, y * 0.78]), 0.14, silkDeep, { rot: [0, 0, 45] })
    k.plate(starShape(4, 0.3), 0.24, silk)
    k.ball([0, 0, 0.1], 0.26, silkWhite)
  })
  if (p.special === 1) for (const [u, v, w] of [[-0.72, 1.75, 0.12], [0.7, 2.2, 0.1], [-0.42, 2.45, 0.09]] as const) twinkle(k, [u, v, z], w, silkWhite)
}

const spiderHead = (k: Rig, p: Pose) => {
  k.ball([0, 0.86, 0.42], [0.56, 0.47, 0.48], spiderFace)
  k.wear([0, 0.88, 0.38], [0.56, 0.5, 0.5])
  k.both(() => {
    k.eye([0.215, 0.88, 0.85], [0.42, 0, 1], [0.17, 0.2], { style: 'bold', iris: '#4a2a86', dark: '#150b2a' })
    k.eye([0.43, 1.08, 0.66], [0.8, 0.3, 1], [0.065, 0.075], { style: 'dot', dark: '#150b2a' })
    k.ball([0.21, 1.14 + p.sad * 0.02, 0.74], [0.075, 0.035, 0.05], fuzzLight, [-30, 20, -22 - p.sad * 14])
    k.ball([0.37, 0.69, 0.76], [0.08, 0.05, 0.04], blush)
    k.cone([0.42, 0.8, 0.3], [0.68, 0.7, 0.24], 0.13, fuzz)
    k.cone([0.4, 0.68, 0.36], [0.6, 0.54, 0.34], 0.12, fuzzLight)
  })
  const mouth = p.sad ? -0.03 : 0.03
  k.line([[-0.06, 0.68 + mouth, 0.91], [-0.02, 0.68, 0.92], [0.02, 0.68, 0.92], [0.06, 0.68 + mouth, 0.91]], '#4b2c66')
}

// Small spider, a spool for a belly
const threadle: Creature = {
  id: 'threadle', size: 0.85, gait: 'drift', head: { at: [0, 1.1, 0], r: 0.66 },
  build(k, p) {
    const tuck = Math.min(1, p.sleep + p.rest + p.sad * 0.4)
    const crouch = tuck * 0.18 + p.wind * 0.1 + p.eat * 0.06 - p.joy * 0.06 - p.cast * 0.08 - p.special * 0.06
    stubbyLegs(k, p, crouch, tuck)
    const lunge = p.strike * 0.14 - p.wind * 0.08
    k.at({ pos: [0, 0.62 - crouch, lunge - 0.24], rot: [-22 + wave(p, 1.5, 0.15) + p.strike * 8, 0, wave(p, 2)] }, () => spool(k, p))
    k.at({ pos: [0, -crouch, lunge] }, () => {
      k.ball([0, 0.58, 0.02], [0.32, 0.24, 0.36], fuzz)
      tilted(k, [0, 0.76, 0.2], [bowOf(p), 0, 0], () => spiderHead(k, p))
      const hand = reach([0.2, 0.52, 1.1], [p.wind, [0.42, 0.66, 0.98]], [p.strike, [0.3, 0.68, 1.26]], [p.cast, [0.48, 1.34, 0.74]], [p.hurt, [0.3, 0.72, 1.02]],
        [p.eat, [0.1, 0.42, 1.06]], [p.joy, [0.6, 1.08, 0.82]], [p.sad, [0.14, 0.38, 0.98]], [Math.max(p.sleep, p.rest), [0.17, 0.36, 0.92]], [p.special, [0.36, 1.32, 0.92]])
      if (p.eat) k.ball([0, hand[1] + 0.02, 1.1], 0.12 - p.eat * 0.04, silkWhite)
      k.both(() => {
        k.tube([[0.28, 0.58, 0.6], [hand[0] * 0.6 + 0.28, (hand[1] + 0.58) / 2 - 0.1, (hand[2] + 0.6) / 2 + 0.06], hand], 0.09, 0.075, fuzzLight)
        k.ball(hand, 0.09, muzzle)
      })
      if (!p.eat && !p.sleep) catsCradle(k, p, hand)
      if (p.strike) k.at({ pos: [0, 0.76, 1.4], rot: [0, 0, p.strike * 30] }, () => orbWeb(k, 0.22 + p.strike * 0.2, silk))
      if (p.special) spunStar(k, p, hand)
    })
    if (p.sleep) webBlanket(k, p)
  },
}

const oak = paint('#b9794c', { gloss: 0.15 })
const oakDark = paint('#8a5238')
const knob = paint('#e8b45c', { gloss: 0.45 })
const night = paint('#4a3f96', { glow: true, contrast: 0.5 })
const mauve = paint('#a765b8', { glow: true, contrast: 0.5 })
const rose = paint('#f2829a', { glow: true, contrast: 0.5 })
const peach = paint('#ffb884', { glow: true, contrast: 0.5 })
const sunlight = paint('#fff0a6', { glow: true })
const slim = paint('#5f4596', { grain: 0.04 }, ([, y]) => (y > 0.82 ? fuzzLight : null))
const shin = paint('#5f4596', { grain: 0.04 }, ([, y]) => (y > 0.66 ? muzzle : y < 0.1 ? knob : null))
const weaverFace = paint('#6d4fa8', { grain: 0.04 }, ([x, y, z]) => (z > 0.1 && y < 0.2 - Math.abs(Math.abs(x) - 0.4) * 1.2 ? muzzle : null))

// Sunrise over water, horizon at y 0
const dawn = (sun: number) => paint('#ffb884', { glow: true, contrast: 0.5 }, ([x, y]) => {
  const away = Math.hypot(x, y - sun)
  if (y < 0) return Math.abs(x) < 0.2 + y * 0.3 && Math.sin(y * 42) > 0 ? sunlight : y < -0.15 ? night : mauve
  if (away < 0.27) return sunlight
  const ray = away < 0.62 && Math.abs(((Math.atan2(x, y - sun) / TAU) * 14 + 20.5) % 1 - 0.5) < 0.16
  if (ray) return silk
  return y > 0.78 ? night : y > 0.58 ? mauve : y > 0.36 ? rose : null
})

const HORIZON = 0.42
const loom = (k: Rig, p: Pose) => {
  const [half, top] = [0.7, 1.62]
  const sun = 0.02 + wave(p, 0.03) - p.sad * 0.24 + p.joy * 0.16 + p.cast * 0.16 + p.special * 0.24
  const woven = 0.84 + p.special * 0.7
  const slack = p.hurt * 0.12 + p.sad * 0.05
  k.both(() => {
    k.box([half + 0.06, 0.82, 0], [0.06, 0.88, 0.07], 0.03, oak)
    k.ball([half + 0.06, 1.76, 0], 0.095, knob)
    k.ball([half + 0.2, top, 0], [0.07, 0.11, 0.11], knob)
    k.limb([half + 0.06, 0.3, -0.04], [0.3, -0.06, -0.12], 0.05, 0.05, oakDark)
  })
  if (k.skin) {
    k.at({ pos: [0, top + 0.05, 0] }, () => sunCrest(k, 0.18, 7))
    k.both((side) => {
      k.tube(curve([[0, top - 0.06, 0.12], [0.34, top - 0.25 + wave(p, 0.02, side * 0.2), 0.14], [half + 0.06, top + 0.02, 0.12]]), 0.06, 0.06, satin)
      k.ball([half + 0.06, top + 0.02, 0.15], 0.085, satin)
    })
  }
  k.limb([-half - 0.16, 0.12, 0], [half + 0.16, 0.12, 0], 0.075, 0.075, oakDark)
  k.limb([-half - 0.16, top, 0], [half + 0.16, top, 0], 0.085, 0.085, oak)
  for (const i of count(8)) {
    const x = (i / 3.5 - 1) * (half - 0.09)
    const bow = Math.sin(i * 2.4) * slack
    k.tube([[x, woven - 0.04, 0.01], [x + bow, (woven + top) / 2, 0.01 + slack], [x, top, 0.01]], 0.018, 0.018, i % 2 ? silkDeep : silk)
  }
  if (p.special) unrolled(k, p, sun, woven)
  else if (!p.sleep) k.plate([[-half + 0.05, 0.14 - HORIZON], [half - 0.05, 0.14 - HORIZON], [half - 0.05, woven - HORIZON], [-half + 0.05, woven - HORIZON]], 0.05, dawn(sun), { pos: [0, HORIZON, 0.02], round: 0.02 })
  const flight = wave(p, half - 0.24, 0.1)
  if (!p.special && !p.sleep) {
    k.limb([-half, woven + 0.02, 0.06], [half, woven + 0.02, 0.06], 0.03, 0.03, oakDark)
    k.tube([[-half + 0.06, woven + 0.02, 0.06], [flight, woven + 0.08, 0.1]], 0.02, 0.02, silkWhite)
    k.ball([flight, woven + 0.07, 0.12], [0.2, 0.075, 0.07], steel)
  }
}
// The dawn, let out like a scroll
const unrolled = (k: Rig, p: Pose, sun: number, woven: number) => {
  const wide = 0.6 + p.special * 0.62
  const edge = (y: number): V2[] => count(9).map((i) => {
    const x = (i / 4 - 1) * wide
    return [x, y + Math.sin(i * 1.4) * 0.05 * p.special]
  })
  k.plate([...edge(0.1 - HORIZON), ...edge(woven - HORIZON).reverse()], 0.05, dawn(sun), { pos: [0, HORIZON, 0.1], round: 0.02 })
  k.both(() => {
    k.limb([wide + 0.04, 0.06, 0.12], [wide + 0.04, woven + 0.06, 0.12], 0.09, 0.09, rose)
    k.ball([wide + 0.04, woven + 0.14, 0.12], 0.06, knob)
    k.ball([wide + 0.04, -0.02, 0.12], 0.06, knob)
  })
  if (p.special === 1) for (const [x, y, size] of [[-0.86, 1.44, 0.13], [0.8, 1.3, 0.16], [0.42, 1.72, 0.1], [-0.44, 1.7, 0.09]] as const) twinkle(k, [x, y, 0.24], size, silkWhite)
}
// Asleep, the cloth hangs over its brow
const quilt = (k: Rig) => {
  const fold: [number, number, Material][] = [[1.5, -0.1, night], [1.44, 0.34, mauve], [1.3, 0.66, rose], [1.04, 0.86, peach]]
  fold.slice(0, -1).forEach(([y, z, skin], i) => {
    const [nextY, nextZ] = fold[i + 1]!
    k.at({ pos: [0, y, z], rot: [-(Math.atan2(y - nextY, nextZ - z) * 360) / TAU, 0, 0] }, () => k.at({ rot: [90, 0, 0] }, () =>
      k.plate([[-0.64, 0], [0.64, 0], [0.64, Math.hypot(nextY - y, nextZ - z)], [-0.64, Math.hypot(nextY - y, nextZ - z)]], 0.05, skin, { round: 0.03 })))
  })
}
const weaverLegs = (k: Rig, p: Pose, crouch: number, tuck: number) => k.both((side) => {
  for (const [i, z] of [0.42, -0.1, -0.62].entries()) {
    const phase = (p.t + (i + (side === 1 ? 0 : 1)) * 0.5) * TAU
    const swing = p.walk * Math.cos(phase) * 0.2
    const lift = p.walk * Math.max(0, -Math.sin(phase)) * 0.22 + (i === 0 ? p.strike * 0.2 + p.special * 0.1 : 0)
    const wide = 1.2 - Math.abs(z) * 0.2 - tuck * 0.28 + p.hurt * 0.08
    const knee: V3 = [wide * 0.72, 1.3 - crouch * 0.7 + lift * 0.8 - tuck * 0.1, z * 0.9 + swing * 0.4]
    const ankle: V3 = [wide * 0.96, 0.5 - tuck * 0.1 + lift, z * 1.2 + swing * 0.8]
    k.tube([[0.2, 1.0 - crouch, z * 0.4], knee], 0.085, 0.08, slim)
    k.limb(knee, ankle, 0.08, 0.062, slim)
    k.limb(ankle, [wide, 0.05 + lift, z * 1.32 + swing], 0.062, 0.05, shin)
  }
})

const weaverHead = (k: Rig, p: Pose) => {
  k.ball([0, 1.16, 0.6], [0.46, 0.4, 0.42], weaverFace)
  k.wear([0, 1.18, 0.56], [0.46, 0.42, 0.43])
  k.both(() => {
    k.eye([0.18, 1.16, 0.97], [0.42, 0, 1], [0.135, 0.165], { style: 'bold', iris: '#5a2f9c', dark: '#150b2a' })
    k.eye([0.345, 1.36, 0.82], [0.8, 0.3, 1], [0.055, 0.065], { style: 'dot', dark: '#150b2a' })
    k.ball([0.17, 1.38, 0.9], [0.07, 0.03, 0.05], fuzzLight, [-30, 20, -22])
    k.ball([0.3, 1.0, 0.9], [0.07, 0.045, 0.04], blush)
    k.cone([0.34, 1.08, 0.5], [0.58, 0.96, 0.42], 0.12, fuzz)
    k.cone([0.32, 0.98, 0.56], [0.5, 0.82, 0.5], 0.11, fuzzLight)
  })
  const mouth = 1.0 + (p.sad ? -0.03 : 0.02)
  k.line([[-0.05, mouth, 1.02], [-0.02, 1.0, 1.03], [0.02, 1.0, 1.03], [0.05, mouth, 1.02]], '#4b2c66')
}

// Weaver with a loom on its back
const loominous: Creature = {
  id: 'loominous', size: 0.95, gait: 'drift', head: { at: [0, 1.46, 0], r: 0.94 },
  build(k, p) {
    const tuck = Math.min(1, p.sleep + p.rest * 0.8 + p.sad * 0.3)
    const crouch = tuck * 0.4 + p.wind * 0.14 + p.eat * 0.26 + p.sad * 0.14 - p.joy * 0.08 - p.special * 0.06
    const lunge = p.strike * 0.16 - p.wind * 0.1
    weaverLegs(k, p, crouch, tuck)
    k.at({ pos: [0, -crouch, lunge] }, () => {
      k.at({ pos: [0, 0.92, -0.6], rot: [-20 + wave(p, 3, 0.2) - p.cast * 8, 0, 0] }, () => {
        k.ball([0, 0, -0.12], [0.4, 0.38, 0.5], wound(p.t))
        k.ball([0, 0, -0.6], [0.2, 0.2, 0.08], oak)
        if (k.skin) k.at({ pos: [0, 0.12, -0.62], rot: [0, 180, 0] }, () => silkBow(k, p, [0, 0, 0], 0.6))
        else k.ball([0, 0, -0.68], 0.07, knob)
      })
      k.soft(0.1, () => {
        k.ball([0, 1.02, 0.02], [0.32, 0.25, 0.42], fuzz)
        k.ball([0, 1.04, 0.32], [0.26, 0.24, 0.24], fuzz)
      })
      k.at({ pos: [0, 1.14, -0.12], rot: [-9 + wave(p, 1.2, 0.2) + p.strike * 6 + p.hurt * 6, 0, wave(p, 1.2) + p.hurt * 6] }, () => loom(k, p))
      if (p.sleep) quilt(k)
    })
    k.at({ pos: [0, -crouch, lunge] }, () => tilted(k, [0, 1.06, 0.3], [bowOf(p), 0, 0], () => weaverHead(k, p)))
    k.at({ pos: [0, -crouch, lunge] }, () => {
      const hand = reach([0.24, 0.84, 1.16], [p.wind, [0.5, 1.0, 0.98]], [p.strike, [0.14, 0.96, 1.42]], [p.cast, [0.66, 1.72, 0.76]], [p.hurt, [0.3, 0.98, 1.1]],
        [p.eat, [0.1, 0.72, 1.12]], [p.joy, [0.66, 1.56, 0.8]], [p.sad, [0.16, 0.7, 1.02]], [Math.max(p.sleep, p.rest), [0.18, 0.7, 0.98]], [p.special, [0.78, 1.6, 0.72]])
      k.both(() => {
        k.tube([[0.2, 0.98, 0.7], [hand[0] * 0.6 + 0.32, (hand[1] + 0.98) / 2 - 0.08, (hand[2] + 0.7) / 2], hand], 0.07, 0.06, fuzzLight)
        k.ball(hand, 0.075, muzzle)
      })
      if (p.eat) k.ball([0, hand[1] + 0.02, 1.16], 0.11 - p.eat * 0.04, silkWhite)
      else if (!p.sleep && !p.special) catsCradle(k, p, hand)
      if (p.strike) k.at({ pos: [0, 0.98, 1.5 + p.strike * 0.12], rot: [0, 0, p.strike * 40] }, () => orbWeb(k, 0.24 + p.strike * 0.26, silk))
    })
  },
}

const petalShape = smooth([[-0.09, 0], [0.09, 0], [0.24, 0.2], [0.22, 0.37], [0.1, 0.44], [-0.1, 0.44], [-0.22, 0.37], [-0.24, 0.2]], 3)
interface BloomInk { outer: Material; petal: Material; heart: Material; core: Material }
// Flower along +y, open from 0 to 1
const hornBloom = (k: Rig, open: number, { outer, petal, heart, core }: BloomInk) => {
  k.limb([0, -0.08, 0], [0, 0.24, 0], 0.09, 0.15 + open * 0.05, outer)
  around(k, 6, (i) => k.plate(petalShape.map(([x, y]): V2 => [x * (0.55 + open * 0.5), y]), 0.05, petal, { pos: [0, 0.25 + (i % 2) * 0.015, 0.08 + open * 0.07], rot: [-16 + open * 78, 0, 0], round: 0.025 }))
  k.ball([0, 0.27, 0], [0.09 + open * 0.08, 0.06, 0.09 + open * 0.08], heart)
  if (open > 0.4) k.ball([0, 0.32, 0], [0.05, 0.1, 0.05], core)
}
// Sound that can be seen
const blare = (k: Rig, strength: number, light: Material) => {
  for (const i of count(3)) k.ring([0, 0.62 + i * 0.2 * strength, 0], 0.16 + i * 0.1 * strength, 0.022, light)
}

// Joints: still, limp, blaring, wound, raised, feeding
type Joint = [still: V3, limp: V3, loud: V3, back: V3, raised: V3, feed: V3]
const bentTrunk = (p: Pose, slack: number, joints: Joint[]) => joints.map(([still, limp, loud, back, raised, feed]) => reach(still, [slack, limp], [p.strike, loud],
  [p.wind + (p.special === 0.5 ? 1 : 0), back], [Math.max(p.cast, p.joy, p.special === 1 ? 1 : 0), raised], [p.eat, feed]))

interface Pillar { width: number; front: number; rear: number; skin: Material; cuff?: Material; march?: number }
// Four legs that walk one after the other
const pillars = (k: Rig, p: Pose, sink: number, { width, front, rear, skin, cuff, march = 0 }: Pillar) => k.both((side) => {
  for (const z of [front, rear]) {
    const leads = z === front
    const phase = (p.t + (leads ? 0.25 : 0) + (side === 1 ? 0 : 0.5)) * TAU
    const swing = p.walk * Math.cos(phase) * 0.13 * width + sink * (leads ? 0.4 : 0.2)
    const lift = p.walk * Math.max(0, -Math.sin(phase)) * 0.13 * width + (leads && side === 1 ? march + p.joy * 0.2 + p.strike * 0.12 : 0)
    const [x, hip] = [0.27 * width, 0.56 * width - sink * 0.9]
    k.limb([x, hip, z], [x * 1.04, 0.12 * width + lift, z + 0.03 + swing], 0.19 * width, 0.172 * width, skin)
    if (cuff) k.ring([x * 1.04, 0.2 * width + lift, z + 0.03 + swing], 0.18 * width, 0.03, cuff)
    for (const i of [-1, 0, 1]) k.ball([x * 1.04 + i * 0.1 * width, 0.055 + lift, z + 0.17 * width - Math.abs(i) * 0.03 + swing], [0.055 * width, 0.055, 0.045], toe)
  }
})
// Cloth over the back, hem trimmed
const blanket = (low: number, long: number, inside: () => Material, trim: () => Material) => ([, y, z]: V3) => {
  const edge = Math.min(y - low - Math.abs(Math.sin(z * 9)) * 0.06, long - Math.abs(z - 0.08))
  return edge < 0 ? null : edge < 0.1 ? trim() : inside()
}

const hide = paint('#8ea9d6', { grain: 0.03 })
const hideBack = paint('#8ea9d6', { grain: 0.03 }, blanket(0.16, 0.5, () => leafBack, () => brass))
const hideLight = paint('#c3d4ef')
const hideDeep = paint('#7690c4', { grain: 0.03 })
const toe = paint('#fdf1d3')
const leafEar = paint('#58ab5c', {}, ([x, y, z]) => {
  const off = Math.abs(y - x * 0.1)
  const veined = off < 0.02 || Math.abs((off - x * 0.5 + 1) % 0.2 - 0.1) < 0.018
  return z < 0 ? (veined ? leafEdge : leafBack) : veined ? vein : null
})
const leafBack = paint('#3f8a52')
const leafEdge = paint('#58ab5c')
const vein = paint('#a9dc74')
const stem = paint('#77b85a')
const brass = paint('#ffbf3f', { gloss: 0.45 })
const horn = paint('#ffad33', { gloss: 0.2 }, ([, y]) => (y < 0.2 ? stem : null))
const coral = paint('#ff7a5c', {}, ([x, y, z]) => (z > 0 ? hornOuter : y < 0.1 ? throatRed : Math.abs(x) < 0.02 && y < 0.3 ? pollen : null))
const coralLoose = paint('#ff7a5c')
const hornOuter = paint('#ffb63a')
const pollen = paint('#fff08a', { glow: true })
const throatRed = paint('#b8374f')
const fanfare: BloomInk = { outer: horn, petal: coral, heart: throatRed, core: pollen }
const earShape = smooth([[0, -0.2], [0.02, 0.2], [0.28, 0.42], [0.58, 0.34], [0.8, 0.02], [0.6, -0.3], [0.26, -0.38]], 3)

const loose = smooth([[0, -0.16], [0.11, 0], [0.06, 0.15], [-0.06, 0.15], [-0.11, 0]], 2)
const DRIFT: [x: number, y: number, z: number, turn: number][] = [
  [-0.62, 0.5, 0.2, 30], [-0.24, 0.86, 0, 80], [0.24, 0.72, 0.1, 10], [0.62, 0.8, -0.1, -40], [0.5, 0.42, 0.2, -80], [0.95, 0.4, -0.1, 50], [-0.78, 0.04, 0.2, -20], [0.72, 0.02, 0.3, 100], [1.24, -0.02, -0.2, 20],
]
const petalSong = (k: Rig, [x, y, z]: V3) => DRIFT.forEach(([u, v, w, turn], i) =>
  k.plate(loose, 0.06, i % 3 === 1 ? pollen : i % 2 ? hornOuter : coralLoose, { pos: [x + u, y + 0.1 + v, z + w], rot: [10, 30, turn], round: 0.02 }))

const flowerTrunk = (k: Rig, p: Pose, open: number) => {
  const sway = wave(p, 0.05, 0.15)
  const singing = p.special === 1 ? 1 : 0
  const limp = Math.min(1, p.sad + p.sleep + p.rest * 0.6)
  const path = bentTrunk(p, limp, [
    [[0, -0.16, 0.48], [0, -0.14, 0.46], [0, -0.14, 0.48], [0, -0.14, 0.48], [0, -0.1, 0.5], [0, -0.16, 0.46]],
    [[0, -0.22, 0.74], [0, -0.26, 0.6], [0, -0.14, 0.7], [0, -0.16, 0.7], [0, -0.06, 0.74], [0, -0.3, 0.58]],
    [[sway * 0.4, -0.04, 1.0], [0, -0.34, 0.76], [0, 0.04, 0.9], [0, 0.12, 0.88], [0, 0.18, 0.88], [0, -0.16, 0.8]],
    [[sway, 0.3, 1.1], [sway, -0.28, 0.9], [0, 0.22, 1.0], [0, 0.46, 0.84], [sway, 0.52, 0.94], [0, 0.06, 0.9]],
  ])
  const line = curve([[0, -0.08, 0.34], ...path], 3)
  k.tube(line.slice(0, 7), 0.17, 0.125, hide)
  k.tube(line.slice(6), 0.125, 0.09, stem)
  for (const i of [5, 7, 9]) {
    const [x, y, z] = line[i]!
    const press = Math.max(p.strike, p.cast, singing) * (i === 7 ? 0.02 : 0.05)
    k.limb([x, y, z], [x, y + 0.2 - press - limp * 0.02, z + 0.02], 0.035, 0.035, stem)
    k.ball([x, y + 0.22 - press, z + 0.02], [0.065, 0.045, 0.065], brass)
  }
  const tilt = 34 + wave(p, 5, 0.2) + limp * 42 + p.strike * 24 - p.wind * 52 + p.eat * 54 + p.hurt * 40 - singing * 4 - (p.special === 0.5 ? 50 : 0)
  k.at({ pos: path[3]!, rot: [tilt, 0, wave(p, 4, 0.3)], scale: 1.08 }, () => {
    k.ring([0, -0.02, 0], 0.1, 0.035, brass)
    k.at({ pos: [0, 0.04, 0] }, () => hornBloom(k, open, fanfare))
    if (p.strike) blare(k, p.strike, pollen)
    if (p.cast) twinkle(k, [0, 0.62, 0], 0.16 * p.cast, pollen, 20)
  })
  if (singing) petalSong(k, path[3]!)
}

const wool = paint('#d8324a', { grain: 0.08 }, ([, y]) => (Math.abs(((y * 5) % 1) - 0.5) < 0.16 ? woolPale : null))
const woolPale = paint('#fff6ee', { grain: 0.08 })
const snowcap = paint('#ffffff', { shade: '#6d8fd0' })
// Scarf with one loose end
const scarf = (k: Rig, p: Pose, pos: V3, size: number) => k.at({ pos, scale: size }, () => {
  const loop = count(13).map((i): V3 => [Math.sin((i / 12) * TAU) * 0.46, Math.cos((i / 12) * TAU) * -0.05, Math.cos((i / 12) * TAU) * 0.42])
  for (const i of count(12)) k.limb(loop[i]!, loop[i + 1]!, 0.12, 0.12, i % 3 ? wool : woolPale)
  const hang = Math.min(1, (pos[1] / size - 0.22) / 0.74)
  k.tube(curve([[0.3, -0.02, 0.36], [0.4, -0.22 * hang, 0.5], [0.42 + wave(p, 0.05), -0.5 * hang, 0.52 + wave(p, 0.04, 0.2)]]), 0.11, 0.12, wool)
  for (const x of [-0.07, 0, 0.07]) k.cone([0.42 + wave(p, 0.05) + x, -0.56 * hang, 0.52], [0.42 + wave(p, 0.08) + x, -0.74 * hang, 0.54], 0.04, woolPale)
})
const FAIRY = ['#ff5d6c', '#ffe066', '#6fd6ff', '#9af08a'].map((color) => paint(color, { glow: true }))
const fairyLights = (k: Rig, points: V3[]) => {
  k.tube(points, 0.018, 0.018, leafBack)
  points.forEach((point, i) => k.ball([point[0], point[1] - 0.05, point[2]], 0.055, FAIRY[i % 4]!))
}

// Elephant calf with a flower trunk
const trumpetal: Creature = {
  id: 'trumpetal', size: 0.94, gait: 'drift', head: { at: [0, 1.5, 0.46], r: 0.7 },
  build(k, p) {
    const low = Math.min(1, p.sleep + p.rest * 0.7)
    const sink = low * 0.3 + p.wind * 0.05
    const shut = p.sleep * 0.78 + p.sad * 0.45 + p.hurt * 0.4 + p.wind * 0.35 + p.rest * 0.15 + (p.special === 0.5 ? 0.35 : 0)
    const open = Math.max(0, 0.78 + wave(p, 0.1) - shut - p.eat * 0.2 + Math.max(p.strike, p.cast, p.joy * 0.7, p.special === 1 ? 1 : 0) * 0.3)
    pillars(k, p, sink, { width: 1, front: 0.14, rear: -0.56, skin: hideDeep, cuff: k.skin ? woolPale : undefined })
    if (k.skin) scarf(k, p, [0, 0.96 - sink, 0.26], 1)
    k.at({ pos: [0, -sink, 0] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.76, -0.34], [0.5, 0.45, 0.52], hideBack)
        k.ball([0, 0.82, 0.04], [0.42, 0.4, 0.4], hide)
      })
      if (k.skin) k.soft(0.08, () => {
        for (const [x, z, size] of [[0, -0.2, 0.3], [0.16, -0.46, 0.24], [-0.17, -0.42, 0.25], [0.02, -0.66, 0.2]] as const) k.ball([x, 1.17 - Math.abs(z + 0.3) * 0.2, z], [size, 0.1, size], snowcap)
      })
      const swish = wave(p, 0.12) * (1 + p.joy)
      k.tube(curve([[0, 0.92, -0.82], [swish * 0.4, 0.78, -1.02], [swish, 0.52, -1.06]]), 0.06, 0.035, hideDeep)
      k.ball([swish, 0.44, -1.06], [0.07, 0.11, 0.07], brass)
      k.cone([swish, 0.5, -1.06], [swish * 1.1, 0.26, -1.07], 0.07, stem)
    })
    k.at({ pos: [0, 1.3 - sink * 1.1 + p.cast * 0.03, 0.42], rot: [bowOf(p) - (p.strike + p.cast + p.special) * 8 + p.wind * 8, 0, wave(p, 1.5, 0.1) + p.hurt * 8] }, () => {
      k.soft(0.14, () => {
        k.ball([0, 0, 0], [0.46, 0.42, 0.42], hide)
        k.ball([0, 0.2, -0.06], [0.37, 0.32, 0.35], hide)
        k.limb([0, -0.06, 0.26], [0, -0.16, 0.5], 0.24, 0.17, hide)
      })
      k.wear([0, 0.12, -0.04], [0.44, 0.42, 0.42])
      k.both((side) => {
        k.eye([0.25, 0.06, 0.36], [0.55, 0, 1], [0.12, 0.15], { style: 'bold', iris: '#8a4a2c', dark: '#241433' })
        k.ball([0.33, -0.13, 0.31], [0.085, 0.05, 0.05], blush)
        k.ball([0.13, 0.36, 0.24], [0.045, 0.03, 0.03], hideLight)
        const flap = wave(p, 9, 0.1 + side * 0.03) + p.wind * 12 + p.hurt * 24 - p.strike * 26 - p.cast * 20 - p.joy * 22 - p.special * 18
        k.at({ pos: [0.36, 0.14, -0.08], rot: [0, 30 + flap, 6 - (p.sad + p.sleep) * 26 - p.hurt * 14 + p.joy * 14] }, () => k.plate(earShape, 0.06, leafEar, { round: 0.03 }))
      })
      if (k.skin) {
        k.both(() => k.ball([0.42, 0.12, -0.02], [0.14, 0.17, 0.17], woolPale))
        k.tube(curve([[0.44, 0.24, -0.02], [0.3, 0.5, -0.04], [0, 0.6, -0.05], [-0.3, 0.5, -0.04], [-0.44, 0.24, -0.02]]), 0.045, 0.045, brass)
      }
      flowerTrunk(k, p, open)
    })
  },
}

const royal = paint('#5f66ba', { grain: 0.03 })
const royalDeep = paint('#4c509e', { grain: 0.03 })
const royalBack = paint('#5f66ba', { grain: 0.03 }, blanket(-0.06, 0.62, () => cloth, () => brass))
const cloth = paint('#c93f63', { contrast: 0.8 })
const petalEar = paint('#ff7f8e', {}, ([x, y, z]) => (y < 0.16 ? throatRed : z > 0 && Math.abs(x) < 0.022 && y < 0.62 ? petalPale : y > 0.86 ? petalPale : null))
const petalPale = paint('#ffd3c4')
const fanShape = smooth([[-0.1, 0], [0.1, 0], [0.32, 0.4], [0.27, 0.78], [0.08, 0.94], [-0.08, 0.94], [-0.27, 0.78], [-0.32, 0.4]], 3)
const brassPetal = paint('#ffc24a', { gloss: 0.35 }, ([x, y, z]) => (z > 0 ? null : y < 0.13 ? throatRed : y > 0.36 ? brassEdge : Math.abs(x) < 0.02 ? pollen : amber))
const amber = paint('#ff9a3d')
const brassEdge = paint('#ffe08a')
const band: BloomInk = { outer: brass, petal: brassPetal, heart: throatRed, core: pollen }
const ivory = paint('#fff4dc', { gloss: 0.3 }, ([, y]) => (y < 0.22 ? brass : null))

type Player = [pipe: V3[], lean: V3, size: number]
const BRASS_SECTION: Player[] = [
  [[[0, 0.36, 0.22], [0, 0.62, 0.3], [0, 0.86, 0.16], [0, 1.1, 0.14]], [30, 0, 0], 0.98],
  [[[0.2, 0.36, 0.2], [0.34, 0.6, 0.26], [0.4, 0.82, 0.12]], [30, 0, -26], 0.8],
  [[[-0.2, 0.36, 0.2], [-0.34, 0.6, 0.26], [-0.4, 0.82, 0.12]], [30, 0, 26], 0.8],
  [[[0.32, 0.24, 0.16], [0.56, 0.38, 0.22], [0.72, 0.5, 0.18]], [42, 0, -52], 0.62],
  [[[-0.32, 0.24, 0.16], [-0.56, 0.38, 0.22], [-0.72, 0.5, 0.18]], [42, 0, 52], 0.62],
]
const brassSection = (k: Rig, p: Pose, open: number, raise: number) => BRASS_SECTION.forEach(([pipe, lean, size], i) => {
  const grown = pipe.map(([x, y, z], j): V3 => [x * (1 + raise * 0.12 * j), y * (1 + raise * 0.09 * j) + wave(p, 0.012 * j, i * 0.17), z])
  k.tube(curve(grown), 0.075, 0.06, brass)
  k.at({ pos: grown.at(-1)!, rot: [lean[0], 0, lean[2]], scale: size * (1 + raise * 0.12) }, () => {
    k.ring([0, 0, 0], 0.09, 0.035, brassEdge)
    hornBloom(k, Math.max(0, Math.min(1.06, open + wave(p, 0.12, i * 0.17))), band)
    if (p.special === 1) twinkle(k, [0.16, 0.66, 0], 0.2, pollen, i * 30)
  })
})

const sousaphone = (k: Rig, p: Pose, open: number) => {
  const sway = wave(p, 0.05, 0.15)
  const limp = Math.min(1, p.sad + p.sleep + p.rest * 0.5)
  const path = bentTrunk(p, limp, [
    [[0, -0.28, 0.62], [0, -0.24, 0.58], [0, -0.2, 0.62], [0, -0.22, 0.6], [0, -0.16, 0.64], [0, -0.24, 0.58]],
    [[0, -0.62, 0.78], [0, -0.46, 0.68], [0, -0.38, 0.84], [0, -0.3, 0.86], [0, -0.2, 0.92], [0, -0.46, 0.66]],
    [[sway * 0.4, -0.84, 1.0], [0, -0.62, 0.84], [0, -0.42, 1.0], [0, -0.06, 0.98], [0, 0.02, 1.08], [0, -0.6, 0.78]],
    [[sway, -0.66, 1.2], [sway, -0.6, 1.0], [0, -0.3, 1.08], [0, 0.22, 0.92], [sway, 0.32, 1.12], [0, -0.6, 0.92]],
  ])
  const line = curve([[0, -0.1, 0.4], ...path])
  k.tube(line.slice(0, 7), 0.22, 0.15, royal)
  k.tube(line.slice(6), 0.15, 0.12, brass)
  for (const i of [6, 8]) k.ball(line[i]!, i === 6 ? 0.19 : 0.17, brassEdge)
  const tilt = 36 + wave(p, 5, 0.2) + limp * 44 + p.strike * 30 - p.wind * 46 + p.eat * 62 + p.hurt * 30 - (p.special === 0.5 ? 36 : 0)
  k.at({ pos: path[3]!, rot: [tilt, 0, wave(p, 4, 0.3)], scale: 1.24 + (p.special === 1 ? 0.2 : 0) }, () => {
    k.ring([0, 0, 0], 0.1, 0.035, brassEdge)
    k.at({ pos: [0, 0.05, 0] }, () => hornBloom(k, open, fanfare))
    if (p.strike || p.special === 1) blare(k, Math.max(p.strike, 0.9), pollen)
  })
}

// Bull elephant with a brass section
const elephanfare: Creature = {
  id: 'elephanfare', size: 0.97, gait: 'drift', head: { at: [0, 2.14, 0.5], r: 0.92 },
  build(k, p) {
    const low = Math.min(1, p.sleep + p.rest * 0.7)
    const sink = low * 0.46 + p.wind * 0.08
    const raise = Math.max(p.cast, p.joy * 0.8, p.special === 1 ? 1 : 0)
    const shut = p.sleep * 0.9 + p.sad * 0.5 + p.hurt * 0.4 + p.wind * 0.4 + (p.special === 0.5 ? 0.7 : 0)
    const open = Math.max(0, 0.78 - shut + Math.max(raise, p.strike) * 0.26)
    const march = Math.max(0, wave(p, 0.12)) * (1 - low) * (1 - p.walk) + (raise > 0.9 ? 0.2 : 0)
    pillars(k, p, sink, { width: 1.44, front: 0.22, rear: -0.72, skin: royalDeep, cuff: brass, march })
    k.at({ pos: [0, -sink, 0] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 1.2, -0.44], [0.72, 0.64, 0.7], royalBack)
        k.ball([0, 1.26, 0.1], [0.62, 0.6, 0.52], royal)
      })
      if (k.skin) {
        scarf(k, p, [0, 1.52, 0.3], 1.2)
        k.both(() => fairyLights(k, curve([[0.5, 1.62, 0], [0.72, 1.24, -0.3], [0.7, 1.28, -0.6], [0.5, 1.52, -0.84]])))
      }
      const swish = wave(p, 0.14)
      k.tube(curve([[0, 1.36, -1.1], [swish * 0.4, 1.16, -1.32], [swish, 0.82, -1.34]]), 0.07, 0.045, royalDeep)
      k.at({ pos: [swish, 0.8, -1.34], rot: [180, 0, 0], scale: 0.56 }, () => hornBloom(k, 0.45, band))
    })
    k.at({ pos: [0, 1.98 - sink * 1.1 + p.cast * 0.03, 0.52], rot: [bowOf(p) - p.strike * 6 - raise * 8 + p.wind * 8 + (p.special === 0.5 ? 10 : 0), 0, wave(p, 1.5, 0.1) + p.hurt * 7] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0, 0], [0.56, 0.5, 0.5], royal)
        k.ball([0, 0.2, -0.06], [0.46, 0.38, 0.42], royal)
        k.limb([0, -0.08, 0.32], [0, -0.22, 0.58], 0.29, 0.22, royal)
      })
      k.wear([0.12, 0.2, 0.56], 0.45, [-8, 14, -14])
      k.both((side) => {
        k.eye([0.3, 0.04, 0.43], [0.55, 0, 1], [0.135, 0.17], { style: 'calm', iris: '#e8862e', dark: '#1d1440' })
        k.line([[0.16, 0.28, 0.44], [0.3, 0.29, 0.41], [0.44, 0.2, 0.32]], '#343675', [0.6, 0, 1], 2)
        k.ball([0.42, -0.14, 0.34], [0.09, 0.05, 0.05], blush)
        k.cone([0.24, -0.28, 0.42], [0.36, -0.46, 0.86], 0.1, ivory)
        const flap = wave(p, 7, 0.1 + side * 0.03) + p.wind * 10 + p.hurt * 22 - p.strike * 22 - raise * 22
        for (const [i, angle] of [-128, -96, -64].entries()) k.at({ pos: [0.42, 0.08 + i * 0.05, -0.12 - i * 0.05], rot: [0, 26 + flap + i * 5, angle - (p.sad + p.sleep) * 24 - p.hurt * 12 + raise * 12] }, () => k.plate(fanShape, 0.06, petalEar, { round: 0.03 }))
      })
      if (k.skin) fairyLights(k, curve([[-0.62, 0.42, 0.34], [-0.36, 0.5, 0.42], [-0.16, 0.66, 0.4], [0, 0.56, 0.46], [0.16, 0.66, 0.4], [0.36, 0.5, 0.42], [0.62, 0.42, 0.34]], 2))
      brassSection(k, p, open, raise)
      sousaphone(k, p, open)
    })
  },
}

const plum = paint('#8c3275', { gloss: 0.15 }, ([, , z]) => (z < 0 ? lining : null))
const plumLight = paint('#b14e95', { gloss: 0.15 }, ([, , z]) => (z < 0 ? liningPale : null))
const lining = paint('#c3ea54')
const liningPale = paint('#e2f98c')
const hem = paint('#f3d9ec', {}, ([, , z]) => (z < 0 ? liningPale : null))
const rib = paint('#d9b65a', { gloss: 0.5 })
const squid = paint('#4fc0bd', { gloss: 0.3 }, ([x, y, z]) => (Math.sin(x * 9 + 1) * Math.sin(y * 8) * Math.sin(z * 9 + 2) > 0.55 ? squidDeep : null))
const squidPale = paint('#a5ebdc', { gloss: 0.3 })
const squidDeep = paint('#2f8f9b', { gloss: 0.3 })
const squidFin = paint('#7ad9cf', { gloss: 0.3 }, ([x, y]) => (y + x * 1.25 > 0.24 ? squidPale : null))
const handle = paint('#c96f3d', { gloss: 0.55 })
const drop = paint('#8fe9ff', { glow: true })

interface Canopy { apex: V3; inner: number; lengths: [number, number]; panels: number; fold: (i: number) => [top: number, rim: number]; tip: number }
// Two hinges: 0 hangs, 90 flat, 180 up
const canopy = (k: Rig, { apex, inner, lengths: [upper, lower], panels, fold, tip }: Canopy) => {
  const widen = Math.tan(Math.PI / panels)
  const flat = (from: number, length: number) => [from * widen, (from + length) * widen] as const
  for (const i of count(panels)) k.at({ pos: apex, rot: [0, (i * 360) / panels, 0] }, () => {
    const [top, rim] = fold(i)
    const skin = i % 2 ? plumLight : plum
    const [a, b] = flat(inner, upper)
    const [c, d] = flat(inner + upper * 0.96, lower)
    k.at({ pos: [0, 0, inner], rot: [-top, 0, 0] }, () => {
      k.plate([[-a, 0.03], [a, 0.03], [b, -upper], [-b, -upper]], 0.03, skin, { round: 0.02 })
      k.limb([a, 0, 0.01], [b, -upper, 0.01], 0.028, 0.028, rib)
      k.at({ pos: [0, -upper, 0], rot: [top - rim, 0, 0] }, () => {
        k.plate([[-c, 0.03], [c, 0.03], [d, -lower], [d * 0.5, -lower * 0.86], [0, -lower * 0.8], [-d * 0.5, -lower * 0.86], [-d, -lower]], 0.03, skin, { round: 0.02 })
        k.tube([[-d, -lower, 0], [-d * 0.5, -lower * 0.86, 0], [0, -lower * 0.8, 0], [d * 0.5, -lower * 0.86, 0], [d, -lower, 0]], 0.032, 0.032, hem)
        k.limb([c, 0, 0.01], [d, -lower, 0.01], 0.028, 0.028, rib)
        k.ball([d, -lower - 0.04, 0], tip, rib)
      })
    })
  })
}
const finShape: V2[] = [[0, 0.34], [0.12, 0.2], [0.3, -0.04], [0.33, -0.12], [0.26, -0.17], [0.1, -0.13], [0, -0.16]]
const gust = (k: Rig, y: number, radius: number, turn: number, light: Material) => k.tube(count(9).map((i): V3 => {
  const angle = turn + (i / 8) * TAU * 0.62
  return [Math.sin(angle) * radius, y + i * 0.03, Math.cos(angle) * radius]
}), 0.012, 0.035, light)
const raindrop = (k: Rig, [x, y, z]: V3, size: number, light: Material = drop) => {
  k.ball([x, y, z], size, light)
  k.cone([x, y + size * 0.35, z], [x, y + size * 2, z], size * 0.82, light)
}

const cloud = paint('#ffffff', { shade: '#5f8fd8' })
const cloudPuff = (k: Rig, pos: V3, size: number) => k.at({ pos, scale: size }, () => k.soft(0.1, () => {
  for (const [x, y, z, r] of [[0, 0, 0, 0.34], [0.3, -0.06, 0.04, 0.24], [-0.3, -0.05, 0.02, 0.26], [0.1, 0.18, 0, 0.24]] as const) k.ball([x, y, z], r, cloud)
}))
const sunbeam = paint('#ff9a3c', { glow: true })
const sunTop = (k: Rig, p: Pose, pos: V3, size: number) => k.at({ pos, rot: facing(p), scale: size }, () => {
  k.plate(starShape(8, 0.62), 0.12, sunbeam, { rot: [0, 0, p.t * 45] })
  k.ball([0, 0, 0.1], 0.56, silk)
})

const squidIris = (k: Rig) => (k.skin ? '#3f86d8' : '#f2c63a')

// Umbrella squid, blown out before
const parasquall: Creature = {
  id: 'parasquall', size: 0.92, gait: 'drift', head: { at: [0, 1.44, 0.2], r: 0.74 },
  build(k, p) {
    const flipped = p.special === 1 ? 1 : 0
    const shut = Math.min(1, p.sleep + p.rest + p.wind * 0.6 + p.sad * 0.4)
    const wide = Math.max(p.cast, p.strike, p.joy * 0.7)
    const fold = (i: number): [number, number] => {
      const flutter = wave(p, 5, i * 0.13)
      const torn = i === 2 ? 1 : i === 3 ? 0.5 : 0
      const loose = torn * (1 - shut) * (1 - flipped)
      const caught = (i % 3 === 0 ? 1 : 0) * p.hurt
      const top = 60 - shut * 26 + wide * 10 + (p.special === 0.5 ? 20 : 0) + flipped * 62
      const rim = 40 - shut * 36 + wide * 20 + flutter + loose * (96 + flutter * 2) + caught * 80 + (p.special === 0.5 ? 58 : 0) + flipped * 106
      return [top + loose * 8, rim]
    }
    k.at({ pos: [0, wave(p, 0.05, 0.1) + p.joy * 0.12 - (p.sleep + p.rest) * 0.1 - p.sad * 0.06, p.strike * 0.16 - p.wind * 0.08], rot: [bowOf(p) * 0.5 + p.strike * 10, 0, wave(p, 2.5, 0.2)] }, () => {
      k.at({ pos: [0, 1.52 + shut * 0.18, 0], rot: [-12 - p.cast * 6 + p.strike * 22, p.cast * 22 + p.joy * 20, wave(p, 2) - 4 + p.hurt * 8] }, () => k.at({ pos: [0, -1.4, 0] }, () => {
        canopy(k, { apex: [0, 2.08, 0], inner: 0.16, lengths: [0.57, 0.55], panels: 8, fold, tip: 0.055 })
        k.soft(0.06, () => {
          k.limb([0, 2.04, 0], [0, 2.34, 0], 0.25, 0.2, squid)
          k.limb([0, 2.34, 0], [0, 2.82 - p.wind * 0.06, wave(p, 0.03)], 0.2, 0.045, squid)
        })
        if (k.skin) {
          sunTop(k, p, [0, 2.78, 0], 0.22)
          for (const [i, angle] of [34, 160, 262].entries()) k.at({ pos: [0, 2.02 + wave(p, 0.03, i * 0.3), 0], rot: [0, angle, 0] }, () => cloudPuff(k, [0, 0, 0.62 - shut * 0.2 + flipped * 0.14], 0.42 - i * 0.05))
        }
        k.both((side) => k.plate(finShape, 0.06, squidFin, { pos: [0.07, 2.56, 0], rot: [0, 16 + wave(p, 16, side * 0.1), -shut * 26], round: 0.03 }))
      }))
      k.limb([0, 1.4, 0], [0, 2.08 + shut * 0.18, -0.06], 0.3, 0.24, squid)
      k.soft(0.12, () => {
        k.ball([0, 1.2, 0.06], [0.47, 0.42, 0.43], squid)
        k.ball([0, 1.0, 0.04], [0.36, 0.3, 0.33], squid)
      })
      k.wear([0, 2.3 + shut * 0.18, -0.12], 0.44)
      const peek: V2 = [wave(p, 0.5), p.sad ? -0.4 : 0.1]
      k.eye([0.2, 1.2, 0.45], [0.4, 0, 1], [0.17, 0.19], { style: 'bold', iris: squidIris(k), dark: '#2a1238', look: peek })
      k.eye([-0.2, 1.2, 0.45], [-0.4, 0, 1], [0.15, 0.165], { style: 'bold', iris: squidIris(k), dark: '#2a1238', look: peek })
      k.both(() => k.ball([0.33, 1.02, 0.36], [0.08, 0.045, 0.04], blush))
      k.ball([0, 0.99, 0.41], [0.05, 0.035 + p.cast * 0.03 + (p.special ? 0.05 : 0), 0.04], hem)
      squidArms(k, p, shut)
      if (p.special === 1) for (const i of count(3)) gust(k, 0.7 + i * 0.5, 0.72 + (i % 2) * 0.14, i * 2.2, liningPale)
    })
  },
}
const squidArms = (k: Rig, p: Pose, shut: number) => {
  const fling = (p.special === 1 ? 1 : 0) + p.cast * 0.5 + p.joy * 0.4 + p.hurt * 0.4
  for (const [i, angle] of [36, 78, 130, 180, 230, 282, 324].entries()) {
    const [u, v] = [Math.sin((angle / 360) * TAU), Math.cos((angle / 360) * TAU)]
    const drift = wave(p, 0.06, i * 0.14)
    const out = 0.3 + fling * 0.3 - shut * 0.1
    k.tube(curve([[u * 0.2, 0.9, v * 0.18], [u * (out + 0.02), 0.62, v * out], [u * (out - 0.04) + drift * 0.6, 0.38 + fling * 0.16, v * (out - 0.04)], [u * (out + 0.14) + drift, 0.24 + fling * 0.4 + (i % 2) * 0.06, v * (out + 0.14)]], 2), 0.1, 0.035, i % 2 ? squidDeep : squid)
  }
  const swing = wave(p, 0.05, 0.3)
  k.tube(curve([[0, 0.86, 0.06], [swing * 0.4, 0.5, 0.08], [swing, 0.2, 0.08]]), 0.065, 0.055, squidPale)
  k.tube(curve([[swing, 0.24, 0.08], [swing, 0.02, 0.1], [swing, -0.12, 0.26], [swing, -0.04, 0.44], [swing, 0.12, 0.46]]), 0.075, 0.075, handle)
  k.both((side) => {
    const hand = reach([0.62, 0.86 + wave(p, 0.05, side * 0.2), 0.62], [p.wind, [0.42, 1.0, 0.3]], [p.strike, [0.2, 0.92, 1.34]], [p.cast, [0.95, 1.3, 0.5]], [p.hurt, [0.7, 1.1, 0.4]], [p.eat, [0.12, 0.88, 0.66]],
      [p.joy, [0.85, 1.36, 0.5]], [p.sad, [0.4, 0.45, 0.4]], [Math.max(p.sleep, p.rest), [0.2, 0.62, 0.42]], [p.special === 1 ? 1 : 0, [1.0, 1.1, 0.4]])
    k.tube(curve([[0.24, 0.94, 0.26], [hand[0] * 0.8 + 0.1, hand[1] - 0.24, hand[2] * 0.8], hand]), 0.06, 0.045, squidPale)
    k.ball([hand[0], hand[1] + 0.06, hand[2]], [0.085, 0.13, 0.06], lining)
  })
  if (p.eat) raindrop(k, [0, 0.92, 0.7], 0.09, drop)
}

const domeSkin = paint('#3aa7ac', { gloss: 0.3 }, ([x, y, z]) => (Math.sin(x * 8 + 1) * Math.sin(y * 7 + 0.5) * Math.sin(z * 8 + 2) > 0.6 ? squidDeep : null))
const lampGlass = (lit: number) => (lit > 0.6 ? lampBright : lit > 0.2 ? lampWarm : lampOut)
const lampBright = paint('#fff6b0', { glow: true })
const lampWarm = paint('#ffc65c', { glow: true })
const lampOut = paint('#5d5470')
const iron = paint('#4a3a62', { gloss: 0.4 })

const lantern = (k: Rig, p: Pose, lit: number) => {
  k.limb([0, 0.3, 0], [0, 0, 0], 0.025, 0.025, rib)
  k.cone([0, -0.06, 0], [0, 0.12, 0], 0.22, iron)
  k.ball([0, -0.24, 0], [0.15, 0.19, 0.15], lampGlass(lit))
  around(k, 4, () => k.limb([0.13, -0.08, 0.13], [0.13, -0.4, 0.13], 0.025, 0.025, rib))
  k.ball([0, -0.43, 0], [0.2, 0.05, 0.2], iron)
  if (lit > 0.6) k.at({ pos: [0, -0.24, 0], rot: facing(p) }, () => {
    k.at({ pos: [0, 0, 1.06], scale: lit * 0.5 }, () => {
      k.plate(starShape(4, 0.24), 0.03, lampBright)
      k.plate(starShape(4, 0.26).map(([x, y]): V2 => [x * 0.62, y * 0.62]), 0.03, lampBright, { rot: [0, 0, 45] })
      k.ball([0, 0, 0], 0.3, lampBright)
    })
  })
}

const flagShape: V2[] = [[-0.13, 0], [0.13, 0], [0, -0.24]]
// Little flags under the eaves
const bunting = (k: Rig, fold: Canopy['fold']) => {
  for (const i of count(8)) {
    const [top, rim] = fold(i).map((degrees) => (degrees * TAU) / 360) as [number, number]
    const [out, down] = [0.34 + Math.sin(top) * 0.66 + Math.sin(rim) * 0.48, 2 - Math.cos(top) * 0.66 - Math.cos(rim) * 0.48]
    k.at({ rot: [0, i * 45, 0] }, () => {
      for (const x of [-0.26, 0, 0.26]) k.plate(flagShape.map(([u, v]): V2 => [u * out * 0.72, v]), 0.03, x ? lining : liningPale, { pos: [x * out, down + 0.02 - Math.abs(x) * 0.12, out + 0.02], round: 0.015 })
    })
  }
}

// Kraken as wide as a bandstand
const krakenopy: Creature = {
  id: 'krakenopy', size: 1, gait: 'drift', head: { at: [0, 2.5, -0.06], r: 0.88 },
  build(k, p) {
    const shut = Math.min(1, p.sleep + p.rest * 0.8 + p.wind * 0.6 + p.sad * 0.3)
    const wide = Math.max(p.cast, p.special, p.joy * 0.5, p.strike * 0.4)
    const lit = Math.max(0.4 + wave(p, 0.15), p.cast, p.special) * (1 - p.sleep) - p.sad * 0.3
    const fold = (i: number): [number, number] => [50 - shut * 26 + wide * 28 + p.hurt * (i % 2 ? 12 : -10), 48 - shut * 40 + wide * 54 + wave(p, 5, i * 0.13) + p.hurt * (i % 3) * 14]
    k.at({ pos: [0, wave(p, 0.04, 0.1) - shut * 0.12 - p.joy * 0.16, p.strike * 0.12], rot: [p.strike * 6, 0, wave(p, 1.2, 0.2)] }, () => {
      const [top, rim] = fold(0)
      const bend = (degrees: number) => (degrees * TAU) / 360
      const [radius, eaves] = [0.34 + Math.sin(bend(top)) * 0.66 + Math.sin(bend(rim)) * 0.6, 2 - Math.cos(bend(top)) * 0.66 - Math.cos(bend(rim)) * 0.6]
      // Turned so that no arm hides the lantern
      k.at({ rot: [0, -11, 0] }, () => {
        canopy(k, { apex: [0, 2, 0], inner: 0.34, lengths: [0.66, 0.6], panels: 8, fold, tip: 0.07 })
        bunting(k, fold)
        around(k, 8, (i) => holdRain(k, p, i, radius * 1.05, eaves, shut, wide), 22.5)
        if (k.skin) around(k, 4, (i) => cloudPuff(k, [0, eaves + 0.36 + wave(p, 0.03, i * 0.25), radius * 0.78], 0.5))
      })
      k.at({ pos: [0, 1.0, 0], rot: [wave(p, 5, 0.1) - p.strike * 18, 0, wave(p, 7)], scale: 1.5 }, () => lantern(k, p, lit))
      k.at({ pos: [0, 2.2, 0.02], rot: [bowOf(p) * 0.7 - p.wind * 8 - p.cast * 6, 0, wave(p, 2) + p.hurt * 8] }, () => {
        k.soft(0.14, () => {
          k.ball([0, 0.04, 0], [0.6, 0.46, 0.54], domeSkin)
          k.limb([0, 0.3, -0.04], [0, 0.66, -0.1], 0.44, 0.27, domeSkin)
          k.limb([0, 0.68, -0.1], [0, 1.24, -0.16 + wave(p, 0.04)], 0.26, 0.06, domeSkin)
        })
        k.both((side) => k.at({ pos: [0.09, 0.9, -0.13], rot: [0, 18 + wave(p, 14, side * 0.1), -shut * 24], scale: [1.5, 1.35, 1] }, () => k.plate(finShape, 0.07, squidFin, { round: 0.03 })))
        if (k.skin) sunTop(k, p, [0, 1.2, -0.17], 0.22)
        else k.ball([0, 1.3, -0.17 + wave(p, 0.045)], [0.07, 0.1, 0.07], rib)
        k.wear([0, 0.2, 0], [0.56, 0.5, 0.52])
        k.both(() => {
          k.eye([0.28, 0.02, 0.48], [0.5, 0, 1], [0.16, 0.185], { style: 'bold', iris: squidIris(k), dark: '#2a1238', look: [wave(p, 0.4), 0] })
          k.ball([0.4, -0.18, 0.4], [0.08, 0.05, 0.04], blush)
        })
      })
    })
  },
}
// One arm of eight, holding rain
const holdRain = (k: Rig, p: Pose, i: number, radius: number, eaves: number, shut: number, wide: number) => {
  const sway = wave(p, 0.05, i * 0.17)
  const lash = i === 0 || i === 7 ? p.strike : 0
  const lift = p.cast * 0.3 + p.special * 0.24 + lash * 0.7 + p.joy * 0.2
  const foot = radius * (0.86 - shut * 0.2) + lash * 0.3
  const palm: V3 = [sway, 0.2 + lift, foot + 0.34 - shut * 0.1]
  k.tube(curve([[0, eaves, radius], [sway * 0.3, eaves * 0.62, radius * 0.92], [sway * 0.6, 0.3 + lift * 0.5, foot - 0.04], [sway * 0.8, 0.08 + lift, foot + 0.14], palm], 2), 0.1, 0.05, i % 2 ? squidDeep : domeSkin)
  if (!p.sleep) raindrop(k, [palm[0], palm[1] + 0.13 + wide * 0.04, palm[2] + 0.02], 0.09 + wide * 0.02)
}

const slug = paint('#9ed6b4', { gloss: 0.25 }, ([x, y, z]) => (Math.sin(x * 7 + 1) * Math.sin(y * 6) * Math.sin(z * 8 + 1) > 0.5 ? slugPale : null))
const slugPale = paint('#cdeccb', { gloss: 0.25 })
const sole = paint('#f2f3d4')
const standTrim = paint('#eebc62', { gloss: 0.5 })
const stand = paint('#a8604a', { gloss: 0.35 }, ([x, y, z]) => (Math.hypot((((Math.atan2(x, z) / TAU) * 11 + 11) % 1 - 0.5) * 0.4, y - 0.02) < 0.11 ? standTrim : null))
const glassRim = paint('#c9f1ff', { gloss: 0.4 })
const shine = paint('#f6feff', { glow: true })
const flake = paint('#ffffff', { glow: true })
const lamplight = paint('#ffd76e', { glow: true })

const [GLOBE, GLASS] = [[0, 1.3, -0.34] as V3, 0.95]
const DUSK = '#2b2a66'
// The little world keeps its own hours
const sky = (hour: 'day' | 'night' | 'storm') => {
  const [high, middle, low] = { day: ['#4fa3cf', '#83c8e0', '#c4ebec'], night: ['#1f1d4f', '#2f2f72', '#4a4c98'], storm: ['#3f7fb8', '#5c9fd2', '#9fd0ea'] }[hour] as [string, string, string]
  const [top, mid, bottom, star] = [high, middle, low, '#fff6c8'].map((color) => paint(color, { glow: true, contrast: 0.35 })) as [Material, Material, Material, Material]
  return paint(middle, { glow: true, contrast: 0.35 }, ([x, y]) => {
    if (hour === 'storm') return Math.sin(Math.atan2(y + 0.1, x) * 3 + Math.hypot(x, y + 0.1) * 11) > 0.15 ? bottom : mid
    if (hour === 'night' && (Math.hypot(x - 0.42, y - 0.46) < 0.13 && Math.hypot(x - 0.49, y - 0.5) > 0.12)) return star
    if (hour === 'night' && y > 0 && Math.sin(x * 23 + 2) * Math.sin(y * 19 + 1) > 0.93) return star
    return y > 0.42 + Math.sin(x * 4) * 0.05 ? top : y > 0.05 + Math.sin(x * 5 + 1) * 0.05 ? mid : bottom
  })
}
const SKIES = { day: sky('day'), night: sky('night'), storm: sky('storm') }

const daisy = paint('#fffaf0')
const sunflower = paint('#ffc62e')
const seeds = paint('#7a4428', { grain: 0.1 })
const flowerHead = (k: Rig, p: Pose, size: number, petal: Material, heart: Material) => k.at({ rot: facing(p), scale: size }, () => {
  k.plate(starShape(9, 0.66), 0.2, petal, { round: 0.08 })
  k.ball([0, 0, 0.12], [0.44, 0.44, 0.2], heart)
})
const summerGarden = (k: Rig, p: Pose) => {
  const dark = p.sleep > 0
  const under = (color: string) => paint(dark ? tint(color, DUSK, 0.5) : color)
  const [grass, meadow, stalk, petal, heart, hedge] = ['#86cf5c', '#b9e56f', '#4f9a4a', '#ffc62e', '#7a4428', '#4aa06a'].map(under) as [Material, Material, Material, Material, Material, Material]
  k.ball([0, -0.56, 0], [0.74, 0.34, 0.74], paint(grass.color, {}, ([x, y, z]) => (y > 0.2 && Math.sin(x * 5 + 1) * Math.sin(z * 6 + 2) > 0.25 ? meadow : null)))
  for (const [x, z, tall, size] of [[-0.24, 0.02, 0.62, 0.27], [0.3, -0.04, 0.42, 0.2], [0.06, 0.26, 0.24, 0.15]] as const) {
    const lean = wave(p, 0.02, x)
    k.tube([[x, -0.32, z], [x + 0.03, tall * 0.4 - 0.2, z], [x + lean, tall - 0.2, z]], 0.035, 0.03, stalk)
    k.both((side) => k.plate([[0, 0], [0.16, 0.08], [0.2, 0.02], [0.1, -0.04]], 0.03, stalk, { pos: [x * side, tall * 0.4 - 0.24, z] }))
    k.at({ pos: [x + lean, tall - 0.16, z + 0.03] }, () => flowerHead(k, p, size, petal, heart))
  }
  k.ball([-0.46, -0.24, 0.2], [0.14, 0.12, 0.14], hedge)
  k.ball([0.52, -0.28, 0.12], [0.12, 0.1, 0.12], hedge)
}
const garden = (k: Rig, dark: boolean) => {
  const under = (color: string, look: { gloss?: number } = {}) => paint(dark ? tint(color, DUSK, 0.58) : color, look)
  const [snow, moss, bark, blossom, blossomLight, box, post] = ['#f4fbff', '#8fcf83', '#8a5a4a', '#ff8fb4', '#ffc3d4', '#4f9f6a', '#4c4a6e'].map((color) => under(color)) as [Material, Material, Material, Material, Material, Material, Material]
  const ground = paint(snow.color, {}, ([x, y, z]) => (y > 0.2 && Math.sin(x * 5 + 1) * Math.sin(z * 6 + 2) > 0.25 ? moss : null))
  k.ball([0, -0.56, 0], [0.74, 0.34, 0.74], ground)
  k.at({ pos: [-0.2, -0.26, -0.02] }, () => {
    k.tube([[0, -0.04, 0], [0.04, 0.2, 0], [-0.02, 0.36, 0]], 0.065, 0.05, bark)
    k.limb([0.02, 0.2, 0], [0.18, 0.36, 0.04], 0.035, 0.03, bark)
    k.soft(0.06, () => {
      k.ball([-0.06, 0.52, 0], [0.24, 0.2, 0.22], blossom)
      k.ball([0.16, 0.46, 0.04], [0.17, 0.14, 0.16], blossom)
      k.ball([0.04, 0.66, -0.02], [0.17, 0.14, 0.16], blossomLight)
    })
  })
  k.cone([0.24, -0.3, -0.26], [0.24, 0.14, -0.26], 0.14, box)
  k.ball([-0.44, -0.24, 0.24], [0.13, 0.11, 0.13], box)
  k.ball([-0.44, -0.15, 0.24], [0.1, 0.045, 0.1], snow)
  k.limb([0.32, -0.32, 0.22], [0.32, 0.1, 0.22], 0.025, 0.025, post)
  k.ball([0.32, 0.17, 0.22], 0.095, lamplight)
  k.cone([0.32, 0.27, 0.22], [0.32, 0.38, 0.22], 0.08, post)
}
const HOVERING: V2[] = [[-0.3, 0.78], [0.06, 0.8], [0.34, 0.66], [0.6, 0.42], [0.42, 0.3], [-0.02, 0.62], [0.72, 0.1], [-0.72, 0.14]]
const snowfall = (k: Rig, p: Pose) => {
  const storm = p.special
  if (!storm) k.at({ rot: facing(p) }, () => HOVERING.forEach(([x, y], i) => k.ball([x, y + wave(p, 0.05, i * 0.17) - p.sad * 0.3, 0.3], 0.032, flake)))
  const whirl = Math.round(storm * 46 + (p.cast + p.strike) * 12)
  k.at({ rot: facing(p) }, () => count(whirl).forEach((i) => {
    const t = i / whirl
    const angle = i * 0.55 + storm * 2
    const out = 0.34 + t * 0.46
    k.ball([Math.sin(angle) * out, Math.cos(angle) * out * 0.92 + 0.04, 0.5 - (i % 2) * 0.16], 0.035 + (i % 3) * 0.02 + (storm === 1 ? 0.014 : 0), flake)
  }))
}
// Glass is only its edge and shine
const glass = (k: Rig, p: Pose) => k.at({ rot: facing(p) }, () => {
  const arc = (radius: number, from: number, to: number): V3[] => count(6).map((i) => {
    const angle = ((from + ((to - from) * i) / 5) * TAU) / 360
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0.62]
  })
  k.plate(disc(GLASS - 0.02, 32), 0.02, SKIES[p.sleep ? 'night' : p.special === 1 ? 'storm' : 'day'], { pos: [0, 0, -0.24] })
  k.ring([0, 0, 0], GLASS, 0.045, glassRim, [90, 0, 0])
  k.tube(arc(0.76, 118, 158), 0.03, 0.045, shine)
  k.ball([Math.cos(1.85) * 0.76, Math.sin(1.85) * 0.76, 0.62], 0.04, shine)
  if (p.hurt) for (const crack of CRACKS) k.tube(crack.map(([x, y]): V3 => [x, y, 0.7]), 0.022, 0.016, shine)
})
const CRACKS: V2[][] = [[[0.2, 0.9], [0.1, 0.6], [0.24, 0.4], [0.06, 0.12]], [[0.1, 0.6], [-0.12, 0.46]], [[0.24, 0.4], [0.5, 0.34], [0.62, 0.12]]]

const snailHead = (k: Rig, p: Pose, nose: V3) => {
  const [x, y, z] = nose
  const up = 0.5 - p.sleep * 0.34 - p.sad * 0.16 - p.hurt * 0.2 - p.wind * 0.14 - p.rest * 0.12 + p.joy * 0.04 + p.cast * 0.08 + p.special * 0.08
  k.both((side) => {
    const eye: V3 = [x + 0.23 + wave(p, 0.03, side * 0.15) + p.sad * 0.1 + p.sleep * 0.08, y + up, z + 0.12 + p.sad * 0.12 + p.sleep * 0.1]
    k.limb([x + 0.12, y + 0.12, z], eye, 0.07, 0.06, slug)
    k.ball(eye, 0.17, slugPale)
    k.eye([eye[0] + 0.03, eye[1], eye[2] + 0.15], [0.16, 0, 1], [0.13, 0.145], { style: p.special || p.joy ? 'bold' : 'calm', iris: '#4a90c0', dark: '#27405c', tilt: -30 })
    k.ball([x + 0.2, y - 0.08, z + 0.22], [0.07, 0.045, 0.04], blush)
    k.cone([x + 0.1, y - 0.16, z + 0.2], [x + 0.17, y - 0.3 + wave(p, 0.02, side * 0.2), z + 0.34], 0.055, slugPale)
  })
  k.line([[x - 0.06, y - 0.06, z + 0.3], [x - 0.02, y - 0.09, z + 0.3], [x + 0.03, y - 0.09, z + 0.3], [x + 0.07, y - 0.06, z + 0.3]], '#3d6f66')
}

// Snail with a snow globe shell
const glasshush: Creature = {
  id: 'glasshush', size: 0.98, gait: 'drift', head: { at: [0, 1.1, -0.06], r: 1.48 },
  build(k, p) {
    const hide = p.sleep * 0.5 + p.hurt * 0.4 + p.wind * 0.3 + p.rest * 0.2
    const crawl = p.walk * Math.sin(p.t * TAU)
    const nose: V3 = [0, 0.92 - hide * 0.5 - bowOf(p) * 0.028 + wave(p, 0.02), 1.42 - hide * 0.4 + p.strike * 0.2 + crawl * 0.06]
    k.soft(0.16, () => {
      k.ball([0, 0.2, 0.05], [0.44, 0.2, 0.95], slug)
      k.tube(curve([[0, 0.2, 0.7], [0, 0.34, 1.02 - hide * 0.3], [0, (nose[1] + 0.3) / 2, nose[2] - 0.08], nose]), 0.27, 0.22, slug)
      k.ball(nose, [0.28, 0.25, 0.28], slug)
      k.limb([0, 0.16, -0.7], [wave(p, 0.06, 0.2), 0.06, -1.42 - crawl * 0.08], 0.22, 0.05, slug)
    })
    k.soft(0.05, () => {
      k.ball([0, 0.07, 0.06], [0.5, 0.075, 1.12 + crawl * 0.05], sole)
      for (const i of count(5)) k.both(() => k.ball([0.42 - Math.abs(i - 2) * 0.05, 0.06, 0.72 - i * 0.36 + crawl * 0.05], [0.13, 0.07, 0.17], sole))
    })
    snailHead(k, p, nose)
    const [x, y, z] = GLOBE
    k.at({ pos: [x, y - p.wind * 0.06 - p.sleep * 0.04, z], rot: [0, 0, wave(p, 1)], scale: stiff(p) }, () => {
      k.ball([0, -0.82, 0], [0.72, 0.24, 0.72], stand)
      k.ring([0, -0.62, 0], 0.72, 0.075, standTrim)
      if (k.skin) {
        summerGarden(k, p)
        around(k, 9, (i) => k.at({ pos: [0, -0.62, 0.78] }, () => flowerHead(k, p, i % 3 ? 0.11 : 0.14, i % 3 ? daisy : sunflower, i % 3 ? sunflower : seeds)), 14)
      } else garden(k, p.sleep > 0)
      snowfall(k, p)
      glass(k, p)
      k.wear([0.47, 0.48, -0.31], 0.27, [0, 34, -50])
    })
  },
}

export const NEW_C: Creature[] = [threadle, loominous, trumpetal, elephanfare, parasquall, krakenopy, glasshush].map(bowsAlone)
