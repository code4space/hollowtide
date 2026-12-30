import type { V2, V3 } from '../kit/math.ts'
import { paint, smooth, wave, type Creature, type Material, type Pose, type Rig } from '../kit/rig.ts'
import { beats, ownBow, stride, toward } from '../kit/poses.ts'
import { comet } from './spark.ts'
import { lids, stallLantern } from './venom.ts'
import { follow, icicle, snowCap } from './lumen.ts'

const phaseOf = (p: Pose, delay: number) => (p.t + delay) % 1

// Open curve through every point
const bend = (points: V3[], steps = 3): V3[] => points.slice(0, -1).flatMap((_, i) => Array.from({ length: steps }, (_, s): V3 => {
  const [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!]
  const t = s / steps
  const along = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
  return [along(0), along(1), along(2)]
})).concat([points.at(-1)!])

const ember = paint('#ff8a2b', { glow: true })
const charge = paint('#ffe95e', { glow: true })
const soot = paint('#2a263c')
const scorch = paint('#3d3954')
const ash = paint('#d8c6b4')
const copper = paint('#cf7038', { gloss: 0.4 })
const smoke = paint('#8f83b4')
const burntLimb = paint('#3d3954', {}, ([x, y, z]) => (y > 0.86 ? soot : Math.abs(((y * 2.2 + Math.atan2(x, z) * 0.24 + 9) % 1) - 0.5) < 0.05 ? ember : null))
const burntCoat = paint('#3d3954', {}, ([x, y, z]) => (x > -0.2 && Math.abs(z * 0.9 + Math.sin(y * 8 + x * 3) * 0.2) < 0.09 ? ember : null))
const hareFace = paint('#3d3954', {}, ([x, y, z]) => (Math.hypot(Math.abs(x) - 0.66, y - 0.24, z - 0.66) < 0.58 ? ash : null))
const fuseWire = paint('#cf7038', { gloss: 0.3 }, ([x, y, z]) => (Math.sin(y * 14 + Math.atan2(x, z) * 2) > 0.35 ? soot : null))
const grin = paint('#d8c6b4', {}, ([x, y, z]) => {
  const gape = 0.34 * (1 - Math.abs(x) ** 3)
  const off = Math.abs(y + 0.42 - x * x * 0.95)
  if (z < 0 || Math.abs(x) > 0.93 || off > gape + 0.1) return null
  return off > gape || Math.abs(((x * 3.6 + 9) % 1) - 0.5) < 0.09 ? gum : tooth
})
const tooth = paint('#fff6dc', { contrast: 0.6 })
const gum = paint('#3a2140')

const sparkle = (k: Rig, pos: V3, size: number, light: Material, turn = 0) => k.at({ pos, rot: [0, 34, turn], scale: size }, () => {
  const star: V2[] = [[0, 1], [0.2, 0.2], [1, 0], [0.2, -0.2], [0, -1], [-0.2, -0.2], [-1, 0], [-0.2, 0.2]]
  k.plate(star, 0.12, light, { round: 0.04 })
  k.ball([0, 0, 0], 0.36, light)
})
// Ribbon of smoke that climbs without a seam
const wisp = (k: Rig, p: Pose, [x, y, z]: V3, height: number) => {
  const curl = Array.from({ length: 6 }, (_, i): V3 => [x + Math.sin((i / 3 - p.t) * Math.PI * 2) * 0.035 * i, y + (height * i) / 5, z - i * 0.02])
  k.tube(curl, 0.055, 0.012, smoke)
}

const stub: V2[] = [[-0.07, 0], [0.07, 0], [0.15, 0.28], [0.13, 0.5], [0.06, 0.4], [0.01, 0.58], [-0.05, 0.42], [-0.11, 0.48], [-0.14, 0.26]]
const burntEar = paint('#3d3954', {}, ([, y]) => (y > 0.4 ? ember : y > 0.31 ? soot : null))
const earLining = paint('#87404a', {}, ([, y]) => (y > 0.36 ? charge : null))
const burntSpine = paint('#3d3954', {}, ([x, y, z]) => (z < 0 && Math.abs(x + Math.abs(((y * 3) % 1) - 0.5) * 0.7 - 0.18) < 0.13 ? ember : null))
const bomb = paint('#4a4670', { gloss: 0.5, contrast: 1.2 })

const prongs = (k: Rig, side: 1 | -1, short: V3[], long: V3[]) => k.at({ pos: [0.085 * side, 0.2, 0.04], rot: [10, 0, side * -9], scale: 0.94 }, () => {
  k.limb([0, 0, 0], [0, 0.2, 0], 0.045, 0.04, copper)
  k.limb([-0.07, 0.22, 0], [0.07, 0.22, 0], 0.05, 0.05, soot)
  k.tube(short, 0.045, 0.04, copper)
  k.tube(long, 0.045, 0.04, copper)
})

const deadFuse = paint('#8a4a34')
const litBomb = (k: Rig, p: Pose, [x, y, z]: V3, turn: number) => {
  k.ball([x, y, z], 0.16, bomb)
  k.limb([x, y, z], [x + 0.05, y + 0.23, z], 0.04, 0.03, copper)
  sparkle(k, [x + 0.06, y + 0.27, z + 0.02], 0.17, charge, p.t * 90 + turn)
}
// All of them in the air, and none of them its problem
function juggled(k: Rig, p: Pose, from: V3, to: V3) {
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5
    litBomb(k, p, [from[0] + (to[0] - from[0]) * t, from[1] + 0.2 + Math.sin(t * Math.PI) * 1.54, from[2] - Math.sin(t * Math.PI) * 0.5], i * 50)
  }
}

// Scorched hare perched like an imp, tossing a lit bomb
const shortfuse: Creature = {
  id: 'shortfuse', size: 1, gait: 'hop', head: { at: [0, 1.75, 0.25], r: 0.86 },
  build(k, p) {
    const ready = p.special === 0.5
    const juggling = p.special === 1
    const idle = p.sleep || p.sad || p.rest || p.special
    const toss = p.strike || p.wind || p.cast || idle ? 0 : p.t * (1 - p.t) * 4
    const leap = p.strike
    // The bomb lies in its lap when it has gone quiet
    const lap = Math.min(1, p.sleep + p.sad + p.rest)
    k.at({ pos: [0, leap * 0.3 - p.wind * 0.1 + p.joy * 0.08 + p.walk * 0.1, leap * 0.15], rot: [leap * 6, p.wind * 16 - leap * 14, 0] }, () => {
      k.soft(0.12, () => {
        k.ball([0, 0.48, -0.3], [0.28, 0.27, 0.28], burntCoat)
        k.tube([[0, 0.52, -0.32], [0, 0.94, -0.3], [0, 1.26, -0.04]], 0.21, 0.19, burntSpine)
        k.ball([0, 1.26, -0.02], [0.3, 0.17, 0.2], scorch)
      })
      k.soft(0.05, () => {
        k.ball([0, 1.1, 0.12], [0.16, 0.18, 0.1], ash)
        k.ball([0, 0.92, 0.02], [0.1, 0.16, 0.1], ash)
      })
      k.both((side) => {
        const kick = leap * (side === 1 ? 0.5 : 0.2)
        k.limb([0.2, 0.46, -0.24], [0.52, 0.94 - kick * 0.4, 0.24 - kick * 0.4], 0.2, 0.13, burntLimb)
        k.limb([0.52, 0.94 - kick * 0.4, 0.24 - kick * 0.4], [0.46, 0.16 - kick * 0.1, -0.1 - kick * 1.2], 0.1, 0.075, soot)
        k.limb([0.46, 0.1 - kick * 0.1, -0.12 - kick * 1.2], [0.52, 0.07 - kick * 0.4, 0.56 - kick * 1.6], 0.08, 0.105, copper)
      })
      const rest = p.cast * 0.9
      const elbow: V3 = p.special ? [0.68, 0.98, 0.26] : [0.66 + rest * 0.2 - lap * 0.1, 1.06 + rest * 0.3 - lap * 0.1, 0.3 - rest * 0.2]
      const hand: V3 = p.special ? [0.84, 1.1, 0.62] : [0.56 + rest * 0.6 - lap * 0.38, 0.56 + rest * 1.3 + wave(p, 0.02) + lap * 0.12, 0.62 - rest * 0.3]
      k.limb([0.3, 1.26, 0], elbow, 0.1, 0.075, scorch)
      k.limb(elbow, p.special || lap ? hand : [0.56 + rest * 0.6, 0.62 + rest * 1.2 + wave(p, 0.02), 0.6 - rest * 0.3], 0.075, 0.07, burntLimb)
      k.ball(hand, [0.1, 0.12, 0.09], copper)
      const palm: V3 = [-0.82 + leap * 0.16 - p.cast * 0.14 + lap * 0.62, 1.12 - toss * 0.05 + p.cast * 0.42 - leap * 0.16 - p.wind * 0.3 - lap * 0.48, 0.62 + leap * 0.5 - p.wind * 0.7 + lap * 0.02]
      k.limb([-0.3, 1.26, 0], [-0.66, 0.96 + leap * 0.2 + p.cast * 0.3, 0.26 + leap * 0.2 - p.wind * 0.4], 0.1, 0.075, scorch)
      k.limb([-0.66, 0.96 + leap * 0.2 + p.cast * 0.3, 0.26 + leap * 0.2 - p.wind * 0.4], palm, 0.075, 0.07, burntLimb)
      k.ball(palm, [0.12, 0.08, 0.12], copper)
      const held: V3 = [palm[0] + lap * 0.14, palm[1] + 0.21 + toss * 0.45 - lap * 0.02, palm[2] + 0.02 + lap * 0.06]
      const cold = p.sleep || p.sad
      if (juggling) juggled(k, p, palm, hand)
      if (ready) litBomb(k, p, [hand[0], hand[1] + 0.24, hand[2]], 40)
      if (!leap && !juggling) k.ball(held, 0.16, bomb)
      if (!leap && !juggling) k.limb(held, [held[0] + 0.05, held[1] + 0.23, held[2]], 0.04, 0.03, cold ? deadFuse : copper)
      if (!cold && !juggling) sparkle(k, leap ? held : [held[0] + 0.06, held[1] + 0.27, held[2] + 0.02], leap ? 0.5 : 0.15 + p.cast * 0.22, charge, leap ? 20 : p.t * 90)
      const droop = p.sleep * 0.34 + p.sad * 0.4
      const tail: V3[] = [[0, 0.52, -0.52], [0.02, 0.66 - droop * 0.5, -0.76], [0.06, 0.88 - droop, -0.84 - droop * 0.2]]
      k.tube(tail, 0.075, 0.06, fuseWire)
      const sputter = [1, 0.7, 1.15, 0.8, 1.25, 0.6][Math.round(p.t * 6) % 6]! * (1 - p.sleep * 0.6 - p.sad * 0.5) + p.cast * 0.8 + p.wind * 0.3
      sparkle(k, [0.06, 1.0 - droop, -0.86 - droop * 0.2], 0.27 * sputter, charge, p.t * 180)
      wisp(k, p, [0.07, 1.16 - droop, -0.9], 0.6)
      if (k.skin) comet(k, p, [0.06, 1.0 - droop, -0.88], 0.66, 30)
      const sunk = p.sleep * 0.16 + p.rest * 0.06
      const face: { pos: V3; rot: V3 } = {
        pos: [0, 1.62 - p.wind * 0.12 - sunk, 0.2 + sunk],
        rot: [wave(p, 2) + 4 - p.wind * 4 - p.cast * 16 - leap * 8 - (p.special ? 12 : 0), 0, wave(p, 3, 0.2) + 5 + p.sleep * 9 - p.rest * 12 - (ready ? 8 : 0)],
      }
      k.at({ ...face, scale: 1.42 }, () => {
        k.soft(0.1, () => {
          k.ball([0, 0.02, 0], [0.28, 0.25, 0.29], hareFace)
          k.ball([0, -0.09, 0.13], [0.27, 0.2, 0.31], grin)
        })
        k.ball([0, 0.03, 0.41], [0.055, 0.04, 0.045], soot)
        k.both((side) => {
          k.eye([0.17, 0.09, 0.22], [0.75, 0.05, 1], [0.125, 0.135], { style: side === 1 ? 'sly' : 'round', iris: k.skin ? '#5aa8f0' : '#ffb12e', white: k.skin ? '#eaf6ff' : '#fff3b8' })
          k.at({ pos: [0.22, 0.14, -0.12], rot: [-26 - p.hurt * 30 + wave(p, 3), 0, (side === 1 ? -48 : -56) - leap * 12 + wave(p, 4, side * 0.2) - p.sad * 34 - p.sleep * 26 + p.joy * 16 + (p.special ? 10 : 0)] }, () => {
            k.plate(stub, 0.07, burntEar, { round: 0.03 })
            k.plate(stub.map(([x, y]): V2 => [x * 0.5, 0.05 + y * 0.72]), 0.05, earLining, { pos: [0, 0, 0.045], round: 0.01 })
          })
        })
        prongs(k, -1, [[-0.08, 0.25, 0], [-0.08, 0.42, 0], [-0.25, 0.5, 0]], [[0.08, 0.25, 0], [0.08, 0.58, 0]])
        prongs(k, 1, [[-0.08, 0.25, 0], [-0.08, 0.4, 0]], [[0.08, 0.25, 0], [0.08, 0.54, 0], [0.21, 0.6, 0], [0.27, 0.42, 0]])
        k.wear([0, 0.03, 0.02], [0.3, 0.27, 0.31])
      })
    })
  },
}

const midnight = paint('#33449c', { gloss: 0.15 })
const rime = paint('#cfe2f8', { shade: '#4468c8' })
const frost = paint('#f2f7ff', { shade: '#5a7ad0' })
const frostMask = paint('#33449c', { gloss: 0.15 }, ([x, y, z]) => (z > 0.05 && y < 0.1 + Math.abs(x) * 0.75 ? frost : null))
const shadow = paint('#231a4a', { contrast: 0.8 }, ([, y]) => (y < -0.86 ? wispEdge : null))
const shadowFold = paint('#30246a', { contrast: 0.8 }, ([, y]) => (y < -0.86 ? wispEdge : null))
const wispEdge = paint('#7a63d8')
const lapel = paint('#30246a', {}, ([, y]) => (y > 0.36 ? wispEdge : null))
const wax = paint('#d8324a', { gloss: 0.4 })
const waxDark = paint('#9a1f3c')
const stiletto = paint('#a8ecff', { glow: true }, ([, y]) => (y > 0.72 ? glint : null))
const glint = paint('#f4fdff', { glow: true })
const hilt = paint('#5fa8e0', { gloss: 0.6 })
const card = paint('#fbf6ea')
const rag = (length: number, i: number): V2[] => [[-0.07, 0], [0.07, 0], [0.2, -length * 0.72], [0.13, -length * (0.92 + (i % 3) * 0.05)], [0.03, -length * 0.8], [-0.06, -length * (1.04 - (i % 2) * 0.08)], [-0.2, -length * 0.74]]

const flap = paint('#e4d9c2')
const envelope = (k: Rig, half: 0 | 1 | -1) => {
  const [from, to] = [half === 1 ? 0 : -0.34, half === -1 ? 0 : 0.34]
  // Cut on a slant, corner to corner
  k.plate(half ? [[from + (half === 1 ? -0.07 : 0), -0.21], [to + (half === -1 ? -0.07 : 0), -0.21], [to + (half === -1 ? 0.07 : 0), 0.21], [from + (half === 1 ? 0.07 : 0), 0.21]] : [[from, -0.21], [to, -0.21], [to, 0.21], [from, 0.21]], 0.04, card)
  if (half !== 1) k.limb([-0.32, 0.18, 0.03], [half ? -0.06 : -0.02, -0.02, 0.04], 0.018, 0.018, flap)
  if (half !== -1) k.limb([0.32, 0.18, 0.03], [half ? 0.04 : 0.02, -0.02, 0.04], 0.018, 0.018, flap)
  if (half !== 1) k.ball([half ? -0.08 : 0, -0.02, 0.05], [0.08, 0.08, 0.035], wax)
}
const SLASH: V2[] = [...Array.from({ length: 13 }, (_, i): V2 => [Math.cos((i / 12) * Math.PI) * 1.02, Math.sin((i / 12) * Math.PI) * 0.62]), ...Array.from({ length: 11 }, (_, i): V2 => [-Math.cos(((i + 1) / 12) * Math.PI) * 0.94, Math.sin(((i + 1) / 12) * Math.PI) * 0.47])]

// Midnight stoat with a needle of ice, on the way out of the window
const stoatiletto: Creature = {
  id: 'stoatiletto', size: 1, head: { at: [0.02, 2.2, 0.24], r: 0.62 },
  build(k, p) {
    const tossed = p.special === 0.5
    const cut = p.special === 1
    // Leans on the needle like a cane
    const leaning = p.sleep + p.rest
    const [hit, load] = [p.strike, p.wind]
    const sway = wave(p, 0.02)
    const spine: V3[] = [[0, 0.62, -0.42], [0.05, 0.94, -0.34], [0.08, 1.26, -0.08], [sway, 1.6, 0.14], [sway, 1.92, 0.1], [sway, 2.12, 0.18]]
    k.soft(0.14, () => {
      k.ball([0, 0.58, -0.36], [0.27, 0.26, 0.32], midnight)
      k.tube(bend(spine, 2), 0.24, 0.17, midnight)
      k.ball([sway, 1.62, 0.1], [0.25, 0.2, 0.2], midnight)
    })
    k.soft(0.1, () => k.tube(bend(spine.slice(1, 5).map(([x, y, z], i): V3 => [x - 0.02, y, z + 0.13 + (i === 1 ? 0.02 : 0)]), 2), 0.13, 0.11, rime))
    k.both((side) => {
      const lead = side === -1 ? 0.42 + hit * 0.35 : -0.16 - hit * 0.4
      k.ball([0.18, 0.52, -0.32 + lead * 0.2], [0.15, 0.24, 0.24], midnight)
      k.tube([[0.22, 0.44, -0.2 + lead * 0.4], [0.27, 0.32, 0.06 + lead], [0.27, 0.18, -0.14 + lead]], 0.13, 0.065, midnight)
      k.limb([0.27, 0.18, -0.14 + lead], [0.29, 0.07, 0.02 + lead], 0.065, 0.07, frost)
      k.limb([0.29, 0.06, 0.02 + lead], [0.3, 0.05, 0.2 + lead], 0.08, 0.06, frost)
    })
    const flick = wave(p, 0.1, 0.15)
    const tail = bend([[0, 0.56, -0.6], [0.14, 0.4, -0.98], [0.34, 0.5, -1.34], [0.44 + flick * 0.5, 0.92, -1.5], [0.34 + flick, 1.36, -1.42], [0.22 + flick * 1.6, 1.74, -1.42]])
    k.tube(tail.slice(0, 11), 0.13, 0.1, midnight)
    k.tube(tail.slice(10), 0.125, 0.02, frost)
    const angles = [80, 104, 128, 152, 180, 208, 232, 256, 280]
    angles.forEach((angle, i) => k.at({ pos: [sway, 1.74, 0.08], rot: [0, angle, 0] }, () => {
      const billow = Math.max(0, Math.cos(((angle - 116) * Math.PI) / 180))
      const lift = (-26 - billow * 24 - wave(p, 11, i / 9)) * (1 - p.sleep * 0.6 - p.rest * 0.3 - p.sad * 0.5) - hit * 30 - load * 6 - p.walk * 10 - (cut ? 34 : 0)
      k.plate(rag(0.95, i), 0.04, i % 2 ? shadow : shadowFold, { pos: [0, 0, 0.13], rot: [lift, 0, 0], round: 0.02 })
    }))
    for (const [angle, tall] of [[112, 0.44], [146, 0.5], [180, 0.52], [214, 0.5], [248, 0.44]] as const) k.at({ pos: [sway, 1.78, 0.1], rot: [0, angle, 0] }, () =>
      k.plate([[-0.1, 0], [0.1, 0], [0.17, tall], [-0.17, tall]], 0.04, lapel, { pos: [0, 0, 0.17], rot: [26, 0, 0], round: 0.02 }))
    k.soft(0.05, () => {
      k.ball([sway, 1.74, 0.3], [0.13, 0.09, 0.08], frost)
      k.ball([sway, 1.6, 0.33], [0.1, 0.12, 0.06], frost)
    })
    k.ball([sway, 1.75, 0.41], [0.115, 0.11, 0.05], wax)
    k.ball([sway, 1.75, 0.455], [0.05, 0.05, 0.02], waxDark)
    const grip: V3 = cut ? [-0.62, 1.52, 0.52] : tossed ? [-0.5, 1.3, 0.42] : leaning ? [-0.46, 1.36, 0.56] : [-0.58 + hit * 0.26, 1.42 + hit * 0.2 + load * 0.42 + p.cast * 0.02 + sway, 0.74 + hit * 0.42 - load * 0.56 - p.cast * 0.1]
    const elbow: V3 = [-0.56, 1.24 + hit * 0.2 + load * 0.14, 0.36 + hit * 0.3 - load * 0.4]
    k.tube([[-0.2, 1.58, 0.1], elbow, grip], 0.1, 0.07, midnight)
    k.ball(grip, [0.095, 0.09, 0.1], frost)
    const aim: V3 = cut ? [48, -58, 0] : tossed ? [150, -30, 0] : leaning ? [176, 0, 6] : [112 + wave(p, 2) - hit * 42 - load * 16 - p.cast * 92 + p.sad * 34, -14 + hit * 10 - p.cast * 24, 0]
    k.at({ pos: grip, rot: aim }, () => {
      k.limb([0, -0.24, 0], [0, 0.1, 0], 0.045, 0.05, hilt)
      k.ball([0, -0.28, 0], 0.075, hilt)
      k.limb([-0.13, 0.13, 0], [0.13, 0.13, 0], 0.045, 0.045, hilt)
      k.limb([0, 0.16, 0], [0, 1.45, 0], 0.058, 0.012, stiletto)
      const gleam = hit || load || cut ? 1.4 : 0.25 + p.t * 1.1
      k.at({ pos: [0, gleam, 0.03], rot: [90, 0, p.t * 90], scale: 0.05 + Math.sin(p.t * Math.PI) * 0.1 + (hit + p.cast + (cut ? 1 : 0)) * 0.12 }, () => k.plate([[0, 1], [0.16, 0.16], [1, 0], [0.16, -0.16], [0, -1], [-0.16, -0.16], [-1, 0], [-0.16, 0.16]], 0.2, glint, { round: 0.05 }))
    })
    if (p.cast) {
      k.tube([[0.2, 1.62, 0.1], [0.5, 1.5, 0.36], [0.24, 1.94, 0.62]], 0.1, 0.07, midnight)
      k.ball([0.22, 1.98, 0.66], [0.09, 0.1, 0.09], frost)
      for (const [i, x] of [-0.4, -0.2, 0, 0.2, 0.38].entries()) k.plate(rag(1.1, i), 0.04, i % 2 ? shadow : shadowFold, { pos: [x, 1.94 - Math.abs(x) * 0.1, 0.72 - Math.abs(x + 0.05) * 0.5], rot: [-4, x * 60, x * 16], round: 0.02 })
    } else if (p.special) {
      const palm: V3 = tossed ? [0.66, 1.86, 0.5] : [0.52, 1.36, 0.42]
      k.tube([[0.2, 1.6, 0.06], [0.54, 1.44, 0.16], palm], 0.1, 0.07, midnight)
      k.ball(palm, [0.09, 0.09, 0.1], frost)
      if (tossed) k.at({ pos: [0.98, 2.3 + wave(p, 0.04), 0.3], rot: [-8, 24, 16] }, () => envelope(k, 0))
      else {
        k.at({ pos: [0.62, 1.28, 0.9], rot: [-14, 30, -20] }, () => k.plate(SLASH, 0.03, stiletto))
        k.at({ pos: [1.04, 2.34, 0.34], rot: [-6, 24, 34] }, () => envelope(k, -1))
        k.at({ pos: [1.36, 1.5, 0.34], rot: [-6, 24, -30] }, () => envelope(k, 1))
      }
    } else {
      k.tube([[0.2, 1.6, 0.06], [0.46, 1.24, -0.1], [0.3, 0.96, -0.4]], 0.1, 0.07, midnight)
      k.ball([0.28, 0.94, -0.44], [0.09, 0.09, 0.1], frost)
      k.at({ pos: [0.22, 1.0, -0.6], rot: [14, 176, 18] }, () => {
        k.plate([[-0.2, -0.13], [0.2, -0.13], [0.2, 0.13], [-0.2, 0.13]], 0.03, card)
        k.ball([0, 0, 0.04], [0.06, 0.06, 0.03], wax)
      })
    }
    k.at({ pos: [sway, 2.2, 0.24], rot: [2 + hit * 6 - load * 4 + p.cast * 8 - (tossed ? 14 : 0), tossed ? 16 : 0, wave(p, 2, 0.1) + p.sleep * 7 - p.rest * 6] }, () => {
      const laid = p.sad * 30 + p.sleep * 16 - p.joy * 10
      k.soft(0.1, () => {
        k.ball([0, 0.04, 0], [0.3, 0.27, 0.31], frostMask)
        k.ball([0, -0.05, 0.27], [0.14, 0.11, 0.17], frost)
      })
      k.both(() => {
        k.ball([0.23, 0.28, -0.08], [0.12, 0.17, 0.06], midnight, [0, 20, -30 - p.hurt * 30 - laid])
        k.ball([0.235, 0.27, -0.035], [0.065, 0.1, 0.04], rime, [0, 20, -30 - p.hurt * 30 - laid])
        k.eye([0.16, 0.05, 0.27], [0.5, 0.02, 1], [0.12, 0.115], { style: 'calm', iris: k.skin ? '#5fd09a' : '#26c4f0', dark: '#141a52', tilt: 16 - p.sad * 24, look: [0, tossed ? 0.5 : p.sad * -0.5] })
      })
      k.ball([0, 0, 0.43], [0.05, 0.035, 0.035], soot)
      k.line([[-0.02, -0.1, 0.42], [0.06, -0.1, 0.41], [0.12, -0.06, 0.37]], '#33306a')
      k.wear([0, 0.05, 0], [0.31, 0.28, 0.32])
    })
  },
}

const slug = paint('#6a3cb8', { gloss: 0.25 })
const FLANK_SPOTS = [78, 104, 132, 160, 190, 220, 250, 278].map((angle, i): V3 => [Math.sin((angle * Math.PI) / 180), 0.12 + (i % 2) * 0.22, Math.cos((angle * Math.PI) / 180)])
const flank = paint('#6a3cb8', { gloss: 0.25 }, (u) => (FLANK_SPOTS.some(([x, y, z]) => Math.hypot(u[0] - x, (u[1] - y) * 0.62, (u[2] - z) * 1.15) < 0.12) ? sun : null))
const slugHem = paint('#6a3cb8', {}, ([, y]) => (y > 0.8 ? sun : null))
const sun = paint('#ffd23f')
const squall = paint('#4fb8e8')
const fist = paint('#ff6f4a', { gloss: 0.3 })
const feeler = paint('#ff6f4a', {}, ([, y]) => (Math.sin(y * 20) > 0.3 ? rib : null))
const rib = paint('#ffd9a0')
const lip = paint('#4b2690')
const belly = paint('#e9d3f2')
const kelp = paint('#5f9a78', { grain: 0.12 })
const reef = paint('#a99db8', { grain: 0.12, shade: '#3a2c78' }, ([x, y, z]) => (y > 0.5 + Math.sin(x * 6 + z * 5) * 0.25 ? kelp : null))
const block = paint('#c3b4c4', { grain: 0.08, shade: '#3a2c78' }, ([x, y, z]) => {
  const course = Math.floor(y * 3 + 9)
  const joint = (((Math.atan2(x, z) * 1.6 + course * 0.37) % 1) + 1) % 1
  return (y * 3 + 9) % 1 < 0.14 || joint < 0.1 ? mortar : null
})
const merlon = paint('#d6c8d2', { grain: 0.08, shade: '#3a2c78' })
const mortar = paint('#8577a0')
const sponge = paint('#f08fb0', { grain: 0.06 }, ([x, y, z]) => (Math.hypot((((Math.atan2(x, z) * 1.3 + 9) % 1) - 0.5) * 0.9, ((y * 3 + 9) % 1) - 0.5) < 0.17 ? spongeDark : null))
const spongeDark = paint('#b0568c')
const coral = paint('#ff8f7a', { gloss: 0.2 })
const bellBrass = paint('#e2ac3e', { gloss: 0.45 }, ([x, y, z]) => (z < 0 && Math.abs(x - 0.2 + Math.abs(((y * 1.7 + 4) % 1) - 0.5) * 0.7) < 0.09 && y > 0.05 ? night : null))
const night = paint('#33205c')
const lit = paint('#d59bff', { glow: true })
const litDeep = paint('#a65cf5', { glow: true })
const dark = paint('#3b2768')
const hearth = paint('#ffcf6b', { glow: true })

const ring = (count: number, build: (angle: number, i: number) => void, from = 0, sweep = 360) => {
  for (let i = 0; i < count; i++) build(from + (sweep * i) / count, i)
}
const flag = (length: number, tall: number, phase: number): V2[] => {
  const line = Array.from({ length: 6 }, (_, i): V2 => [(i / 5) * length, Math.sin((i / 5) * 5 - phase * Math.PI * 2) * 0.05 * (i / 5)])
  return [...line.map(([x, y]): V2 => [x, y + tall]), [length * 0.72, line[4]![1] + tall * 0.5], ...line.reverse().map(([x, y]): V2 => [x, y])]
}

const spray = paint('#dff6ff', { glow: true })
const lodgerEye = (k: Rig, x: number, y: number, z: number) => k.eye([x, y, z], [0.56, 0.1, 0.83], [0.07, 0.1], { style: 'round', iris: '#33205c' })
// Up in the air, and used to it
const tossedLodger = (k: Rig, pos: V3) => k.at({ pos, rot: [0, 20, -16] }, () => {
  k.ball([0, 0, 0], [0.22, 0.17, 0.19], fist)
  k.both(() => {
    k.tube([[0.18, 0.04, 0.04], [0.34, 0.12, 0.06], [0.36, 0.26, 0.06]], 0.05, 0.05, fist)
    k.ball([0.37, 0.34, 0.06], [0.1, 0.12, 0.08], fist)
    for (const drop of [-0.04, -0.12]) k.limb([0.16, drop, 0.02], [0.34, drop - 0.12, 0.04], 0.035, 0.025, fist)
    k.ball([0.08, 0.18, 0.12], 0.07, fist)
  })
  lodgerEye(k, -0.07, 0.2, 0.2)
  lodgerEye(k, 0.11, 0.2, 0.18)
})
const AWNING: V2[] = [[-0.5, 0], [0.5, 0], [0.62, -0.42], [0.46, -0.5], [0.31, -0.42], [0.155, -0.5], [0, -0.42], [-0.155, -0.5], [-0.31, -0.42], [-0.46, -0.5], [-0.62, -0.42]]
const awningCloth = paint('#ff9430', {}, ([x]) => (Math.floor(x * 5 + 20) % 2 ? stallStripe : null))
const stallStripe = paint('#fff0d6')
// Open late, on every side
const nightStall = (k: Rig, p: Pose) => {
  k.at({ pos: [0.28, 0.72, 0.62], rot: [-52, 16, 0], scale: 0.86 }, () => k.plate(AWNING, 0.06, awningCloth, { round: 0.02 }))
  k.at({ pos: [0.04, 0.86, -0.72], rot: [-52, 180, 0], scale: 0.9 }, () => k.plate(AWNING, 0.06, awningCloth, { round: 0.02 }))
  const strand: V3[] = [[-0.36, 1.34, 0.14], [-0.02, 1.16, 0.42], [0.36, 1.12, 0.42], [0.72, 1.16, 0.26], [0.96, 1.0, -0.04]]
  k.tube(strand, 0.022, 0.022, night)
  strand.slice(1, 4).forEach((pos, i) => stallLantern(k, pos, 0.56, wave(p, 7, i * 0.21)))
}

const reefFort = (k: Rig, p: Pose) => {
  const [warning, sneeze] = beats(p)
  const window = (i: number) => (p.sleep ? (i % 4 === 1 ? litDeep : dark) : p.wind || p.hurt || p.sad || warning ? dark : p.cast || p.strike ? lit : (Math.round(p.t * 6) + i) % 5 === 0 ? litDeep : lit)
  k.box([0, 0.12, 0], [0.92, 0.26, 0.86], 0.22, reef, [0, 12, 0])
  k.box([0.1, 0.24, 0.3], [0.66, 0.24, 0.56], 0.18, reef, [0, -16, 3])
  const tower = (x: number, z: number, radius: number, base: number, top: number, teeth: number) => {
    k.limb([x, base, z], [x, top, z], radius * 1.08, radius, block)
    k.ball([x, top + radius * 0.75, z], [radius * 1.25, 0.08, radius * 1.25], merlon)
    ring(teeth, (angle) => k.at({ pos: [x, top + radius * 0.75, z], rot: [0, angle, 0] }, () => k.box([0, 0.12, radius * 1.05], [radius * 0.3, 0.12, 0.06], 0.02, merlon)), 12)
  }
  tower(0, -0.18, 0.4, 0.4, 1.0, 8)
  for (const [x, z, radius, tall] of [[-0.66, 0.3, 0.17, 0.86], [-0.42, 0.42, 0.13, 0.62], [-0.72, 0.0, 0.14, 1.1], [-0.84, 0.44, 0.1, 0.5]] as const) {
    const sway = wave(p, 0.015, x)
    k.limb([x, 0.1, z], [x * 1.08 + sway, tall, z], radius * 0.85, radius, sponge)
    k.ring([x * 1.08 + sway, tall + radius * 0.75, z], radius * 0.72, 0.045, sponge)
    k.ball([x * 1.08 + sway, tall + radius * 0.86, z], [radius * 0.62, 0.04 + p.cast * 0.12, radius * 0.62], window(3))
    if (sneeze) {
      k.limb([x * 1.08, tall + radius, z], [x * 1.3, tall + 0.46, z + 0.06], radius * 0.5, radius * 0.95, spray)
      ring(4, (angle) => k.ball([x * 1.36 + Math.sin(angle) * 0.2, tall + 0.62 + (angle % 7) * 0.03, z + 0.06 + Math.cos(angle) * 0.2], 0.06, spray), x * 200)
    }
  }
  tower(0.62, 0.02, 0.28, 0.3, 0.84, 6)
  k.at({ pos: [0, 1.46 + sneeze * 0.12, -0.18], rot: [6, 30, 10 + wave(p, 1.5) + p.joy * wave(p, 14) - sneeze * 34 + p.sad * 8] }, () => {
    k.ring([0, -0.06, 0], 0.32, 0.06, bellBrass)
    k.limb([0, 0, 0], [0, 0.3, 0], 0.31, 0.2, bellBrass)
    k.ball([0, 0.54, 0], 0.08, sun)
  })
  const holes: [number, number, number, number, number][] = [[0.12, 0.9, 0.2, 14, 0.1], [-0.2, 0.64, 0.2, -26, 0.08], [0.33, 1.12, 0.04, 56, 0.075], [0.7, 0.82, 0.3, 18, 0.085], [0.36, 0.4, 0.72, 18, 0.085], [0.9, 0.56, 0.12, 74, 0.075], [0.28, 0.98, -0.5, 146, 0.09], [-0.28, 0.84, -0.48, 212, 0.085], [0.7, 0.72, -0.27, 164, 0.08], [0.0, 1.16, -0.6, 180, 0.07]]
  holes.forEach(([x, y, z, turn, size], i) => k.at({ pos: [x, y, z], rot: [0, turn, 0] }, () => {
    k.ball([0, 0.01, -0.015], [size * 1.45, size * 1.9, 0.05], night)
    k.ball([0, 0, 0.015], [size, size * 1.45, 0.05], window(i))
  }))
  k.at({ pos: [0.04, 0.36, -0.86], rot: [6, 180, 0] }, () => {
    k.tube([[-0.24, -0.2, 0], [-0.24, 0.14, 0], [-0.12, 0.34, 0], [0.12, 0.34, 0], [0.24, 0.14, 0], [0.24, -0.2, 0]], 0.075, 0.075, merlon)
    k.box([0, 0.02, -0.02], [0.2, 0.3, 0.04], 0.03, night)
    for (const x of [-0.08, 0.1]) k.eye([x, 0.02, 0.05], [0, 0, 1], [0.055, 0.075], { style: 'glow', iris: '#ffb52e', white: '#ffe98a' })
  })
  const peek = Math.max(0, wave(p, 1, 0.08)) * (1 - p.hurt) * (1 - p.sleep) * (1 - p.sad) * (1 - warning)
  if (sneeze) tossedLodger(k, [1.02, 1.6, -0.04])
  else k.ball([0.62, 0.92 + peek * 0.48, 0.06], [0.18, 0.16, 0.18], fist)
  if (peek > 0.5 && !sneeze) for (const x of [0.65, 0.79]) k.eye([x, 1.0 + peek * 0.46, 0.24 - (x - 0.65) * 0.65], [0.56, 0.1, 0.83], [0.05, 0.07], { style: 'dot' })
  const branch = (x: number, y: number, z: number, lean: number, size: number) => k.at({ pos: [x, y, z], rot: [0, 0, lean], scale: size }, () => {
    k.tube([[0, 0, 0], [0.02, 0.3, 0], [-0.1, 0.62, 0.03]], 0.09, 0.05, coral)
    k.tube([[0.02, 0.26, 0], [0.2, 0.42, 0.04], [0.22, 0.62, 0]], 0.07, 0.045, coral)
    k.tube([[-0.04, 0.44, 0], [-0.24, 0.52, 0.02]], 0.055, 0.045, coral)
  })
  branch(0.9, 0.24, 0.26, -30, 0.86)
  branch(0.5, 0.3, -0.66, -18, 0.8)
  const banner = (x: number, y: number, z: number, tall: number, color: Material, size: number, delay: number) => {
    k.limb([x, y, z], [x, y + tall, z], 0.035, 0.03, night)
    k.ball([x, y + tall, z], 0.05, sun)
    k.plate(flag(0.5 * size, 0.24 * size, p.t + delay), 0.035, color, { pos: [x + 0.03, y + tall - 0.3 * size, z], rot: [0, 24, -4] })
  }
  banner(-0.78, 1.16, 0.0, 0.5, sun, 0.76, 0)
  banner(0.6, 0.94, -0.18, 1.02, fist, 1.0, 0.3)
  // Small and blue: get behind something
  banner(0.02, 1.9, -0.22, 0.42, squall, 0.8 + warning * 0.75, 0.6)
  if (k.skin) nightStall(k, p)
}

// Sea slug under a whole reef fort, lights on for the lodgers
const lateHem = paint('#6a3cb8', {}, ([, y]) => (y > 0.7 ? hearthOrange : null))
const hearthOrange = paint('#ff9430', { glow: true })
const maw = paint('#2a1240')
const soupBowl = paint('#8d5a3c', { grain: 0.12 })
const nudibastion: Creature = ownBow({
  id: 'nudibastion', size: 1, gait: 'drift', head: { at: [0, 1.15, 1.0], r: 0.95 },
  build(k, p) {
    const [hit, load] = [p.strike, p.wind]
    const [filling, sneeze] = beats(p)
    const low = p.sleep * 0.24 + p.sad * 0.14 + p.rest * 0.1 + p.eat * 0.12 - sneeze * 0.06
    const breath = wave(p, 0.025) - low + filling * 0.12 + p.joy * 0.06 + p.walk * wave(p, 0.04, 0.2)
    k.at({ pos: [0, hit * 0.12 - p.joy * 0.12 - p.walk * 0.03, hit * 0.1], rot: [-hit * 22 - filling * 7 + sneeze * 2, 0, p.walk * wave(p, 1.5) + p.joy * wave(p, 4)] }, () => {
      k.soft(0.24, () => {
        k.ball([0, 0.6, -0.4], [1.0, 0.62, 1.15], flank)
        k.ball([0, 0.76, 0.6], [0.74 + filling * 0.1, 0.52 + filling * 0.08, 0.6], slug)
        k.ball([0, 1.12 + breath, 0.98], [0.5, 0.38, 0.42], slug)
        k.ball([0, 0.94 + breath, 1.12], [0.52 + filling * 0.08, 0.28, 0.36], slug)
      })
      k.wear([0, 1.12 + breath, 0.98], [0.5, 0.38, 0.42])
      k.ball([0, 0.56, 1.0], [0.42, 0.36, 0.3], belly)
      k.soft(0.1, () => ring(30, (angle, i) => {
        const h = (angle * Math.PI) / 180
        const fold = Math.sin(i * 1.9 + p.t * Math.PI * 2) * (0.07 + p.walk * 0.03)
        k.limb([Math.sin(h) * 0.86, 0.42, Math.cos(h) * 1.0 - 0.35], [Math.sin(h) * (1.24 + fold), 0.12 + Math.abs(fold), Math.cos(h) * (1.4 + fold) - 0.35], 0.12, 0.13, k.skin ? lateHem : slugHem)
      }, 42, 276))
      k.both((side) => {
        const jab = side === -1 ? hit : hit * 0.2
        const [ahead, up] = stride(p, side === 1 ? 0 : 0.5)
        const plant = toward([0.98 - jab * 0.16, 0.32 + jab * 0.66 + p.cast * 0.25 + up * 0.2 + p.walk * 0.07, 1.18 + jab * 0.66 - load * 0.24 + (ahead - p.walk) * 0.1],
          [p.sleep, [0.6, 0.3, 1.3]], [p.joy, [1.1, side === 1 ? 1.24 : 0.9, 1.0]], [p.eat, side === 1 ? [0.44, 0.62 + p.eat * 0.12, 1.5] : [0.98, 0.32, 1.18]], [filling, [1.04, 0.36, 1.0]], [sneeze, [1.02, 0.44, 1.12]])
        k.soft(0.12, () => k.tube([[0.66, 0.92, 0.5], [1.14, 0.78 + jab * 0.1, 0.78], plant], 0.32, 0.24, slug))
        for (const [x, y, z, size] of [[0.8, 1.16, 0.56, 0.11], [0.98, 1.05, 0.4, 0.09], [0.62, 1.18, 0.34, 0.09]] as const) k.ball([x, y, z], size, sun)
        k.ball(plant, [0.36, 0.33, 0.35], fist)
        k.ball([plant[0] - 0.22, plant[1] + 0.12, plant[2] + 0.12], [0.13, 0.15, 0.14], fist)
        for (const [x, y, z] of [[0.02, 0.28, 0.12], [0.2, 0.22, 0], [-0.1, 0.3, -0.08]] as const) k.cone([plant[0] + x, plant[1] + y - 0.05, plant[2] + z], [plant[0] + x * 1.3, plant[1] + y + 0.12, plant[2] + z * 1.3], 0.09, merlon)
        k.at({ pos: [0.3, 1.38 + breath, 0.9], rot: [-20 - p.hurt * 24 + wave(p, 4, side * 0.1) + p.sad * 70 - sneeze * 40 + p.sleep * 30, 0, -34 - p.sad * 30 - p.sleep * 24 - filling * 14] }, () => k.tube([[0, 0, 0], [0, 0.3, 0], [-0.06, 0.56, 0.12]], 0.13, 0.05, feeler))
        if (sneeze) k.line([[0.12, 1.25 + breath, 1.42], [0.29, 1.17 + breath, 1.38], [0.12, 1.1 + breath, 1.44]], k.skin ? '#d6ee8e' : '#1f0d3d', [0.4, 0, 1], 2)
        else k.eye([0.23, 1.16 + breath, 1.35], [0.45, 0, 1], [0.16, 0.155], { style: p.sad ? 'sleepy' : 'calm', iris: '#ffb52e', look: [0, filling * 0.8 - p.sad * 0.5], ...lids(k, p) })
      })
      if (sneeze || filling) {
        k.ball([0, 0.84 + breath, 1.46], [0.14 + sneeze * 0.16, 0.08 + sneeze * 0.1, 0.12], maw)
        if (sneeze) for (const [x, y, z, size] of [[-0.02, 0.76, 1.7, 0.13], [-0.16, 0.66, 1.92, 0.1], [0.18, 0.62, 1.9, 0.11], [0.0, 0.5, 2.06, 0.08], [0.42, 0.78, 1.78, 0.06], [-0.44, 0.8, 1.78, 0.06], [0.3, 0.42, 2.0, 0.05]] as const) k.ball([x, y, z], size, spray)
      }
      if (p.eat) {
        k.limb([0.06, 0.62 + p.eat * 0.12, 1.66], [0.06, 0.78 + p.eat * 0.12, 1.66], 0.11, 0.17, soupBowl)
        k.ball([0.06, 0.93 + p.eat * 0.12, 1.66], [0.15, 0.04, 0.15], hearth)
      }
      const gape = sneeze * 0.2
      k.tube([[-0.38, 0.86 + breath, 1.32], [0, 0.88 + breath + gape * 0.6, 1.48], [0.38, 0.86 + breath, 1.32]], 0.11, 0.11, lip)
      if (!sneeze && !filling) k.line([[-0.3, 0.94 + breath, 1.46], [0, 0.98 + breath, 1.58], [0.3, 0.94 + breath, 1.46]], '#1f0d3d')
      k.at({ pos: [0, 1.0 + breath * 0.5, -0.5], rot: [-4 + hit * 4, 0, 0] }, () => reefFort(k, p))
    })
  },
})

const dusk = ['#3d3a8c', '#6a55b8', '#b070c0', '#f0a0a0', '#ffd9a0'].map((color) => paint(color))
const lid = paint('#5c52b0')
const lash = paint('#ffe7a3', { glow: true })
const moon = paint('#ffe08a', { glow: true })
const crust = paint('#6b3418')
// Painted eye, shut, with lashes
const shutEye = (cx: number, cy: number, size: number, reach: number, edge: Material): Material => paint('#6a55b8', {}, ([x, y]) => {
  const [u, v] = [(x - cx) / size, (y - cy) / size]
  const r = Math.hypot(u, v)
  const arc = -0.42 * Math.sqrt(Math.max(0, 1 - u * u))
  if (Math.abs(u) < 0.92 && Math.abs(v - arc) < 0.13) return lash
  const spoke = Math.atan2(u, -v)
  if (r > 0.45 && r < 0.95 && v < arc && Math.abs(((spoke * 2.2 + 10.5) % 1) - 0.5) < 0.13 && Math.abs(spoke) < 1.25) return lash
  if (r < 1.12) return lid
  const out = Math.hypot(x, y) / reach
  return out < 0.94 ? dusk[out < 0.42 ? 0 : out < 0.66 ? 1 : out < 0.82 ? 2 : 3]! : edge
})
const iris = paint('#ffb52e', { glow: true })
const pupil = paint('#2c2360')
const eyeShine = paint('#fffdf0', { glow: true })
const wideEye = (cx: number, cy: number, size: number, reach: number, edge: Material): Material => paint('#6a55b8', {}, ([x, y]) => {
  const [u, v] = [(x - cx) / size, (y - cy) / size]
  const r = Math.hypot(u, v)
  if (Math.hypot(u + 0.22, v - 0.26) < 0.17) return eyeShine
  if (r < 0.42) return pupil
  if (r < 0.78) return iris
  if (r < 1) return eyeShine
  if (r < 1.2) return pupil
  if (r < 1.5 && Math.abs(((Math.atan2(v, u) * 2.6 + 10) % 1) - 0.5) < 0.16) return lash
  const out = Math.hypot(x, y) / reach
  return out < 0.94 ? dusk[out < 0.42 ? 0 : out < 0.66 ? 1 : out < 0.82 ? 2 : 3]! : edge
})
const lowerWingOf = (edge: Material) => paint('#6a55b8', {}, ([x, y]) => {
  const out = Math.hypot(x, y) / 1.2
  return out < 0.91 ? dusk[out < 0.45 ? 0 : out < 0.66 ? 1 : out < 0.8 ? 2 : 3]! : edge
})
const paintedWings = (edge: Material) => ({ shut: shutEye(0.86, 0.26, 0.4, 1.56, edge), open: wideEye(0.86, 0.26, 0.42, 1.56, edge), lower: lowerWingOf(edge) })
const duskWings = paintedWings(dusk[4]!)
const toastWings = paintedWings(crust)
const down = paint('#efe2f4', { grain: 0.08, shade: '#6a55b8' })
const crumb = paint('#fff0cf', { grain: 0.08, shade: '#b5692a' })
const fluff = paint('#cbb6ea', { grain: 0.06, shade: '#5a46a8' })
const bakedFluff = paint('#ffe08c', { grain: 0.06, shade: '#c47a32' })
const wick = paint('#fff4e2')
const hem = paint('#ffd9a0')
const blush = paint('#f4a9b4')
const cap = paint('#4a45a0', {}, ([x, y, z]) => (Math.hypot((((Math.atan2(x, z) + 6.6) * 1.6) % 1) - 0.5, (((y * 2 + 9) % 1) - 0.5) * 0.8) < 0.13 ? lash : null))
const capTail = paint('#4a45a0', {}, ([, y]) => (Math.abs(((y * 2 + 9) % 1) - 0.5) < 0.12 ? dusk[1]! : null))
const arc = (from: number, to: number, radius: number, cx: number): V2[] => Array.from({ length: 11 }, (_, i): V2 => {
  const a = ((from + ((to - from) * i) / 10) * Math.PI) / 180
  return [cx + Math.cos(a) * radius, Math.sin(a) * radius]
})
const crescent = [...arc(58, 302, 1, 0), ...arc(276, 84, 0.85, 0.45)]
const quilted = (shade: string) => paint('#a48fdc', { shade }, ([x, y, z]) => {
  const around = Math.atan2(x, z) * 1.6
  const [a, b] = [(((around + y * 1.5) % 1) + 1) % 1, (((around - y * 1.5) % 1) + 1) % 1]
  if (y > 0.42 && y < 0.6) return hem
  return a < 0.13 || b < 0.13 ? quiltSeam : Math.hypot(a - 0.56, b - 0.56) < 0.16 ? lash : null
})
const quilt = quilted('#4a3a98')
const toastQuilt = quilted('#a35c26')
const quiltPlain = paint('#a48fdc', { shade: '#4a3a98' })
const toastPlain = paint('#a48fdc', { shade: '#a35c26' })
const pat = paint('#ffe34d', { gloss: 0.5 })
const teacup = paint('#fdf6ec', { gloss: 0.4 })
const yawn = paint('#4a2f60')
// It does not mind. It is comfortable
const butterPat = (k: Rig) => {
  k.ball([0.02, 0.62, 0.12], [0.28, 0.07, 0.24], pat, [22, 0, -10])
  k.box([0.03, 0.7, 0.08], [0.16, 0.08, 0.14], 0.03, pat, [20, 24, -10])
  for (const [x, y, z, length] of [[-0.2, 0.56, 0.24, 0.14], [0.08, 0.52, 0.34, 0.2], [0.26, 0.52, 0.2, 0.12]] as const) {
    k.limb([x, y, z], [x * 1.1, y - length, z * 1.12], 0.05, 0.04, pat)
    k.ball([x * 1.1, y - length, z * 1.12], [0.065, 0.08, 0.065], pat)
  }
}
const quiltSeam = paint('#7d68c0')

// Round moth in a nightcap, tucked into a quilt
const lullamoth: Creature = ownBow({
  id: 'lullamoth', size: 1, gait: 'drift', head: { at: [0, 1.95, 0.2], r: 0.86 },
  build(k, p) {
    const [yawning, watching] = beats(p)
    const folded = p.sleep * 54 + p.rest * 24 + yawning * 34 - watching * 26
    const { shut, open, lower } = k.skin ? toastWings : duskWings
    const beat = wave(p, 12) + p.wind * 20 - p.cast * 12 + p.hurt * 20 - p.strike * 30 + p.walk * wave(p, 16) + p.joy * wave(p, 20)
    k.at({ pos: [0, 0.4 + wave(p, 0.05, 0.1) + p.cast * 0.08 - p.sleep * 0.16 - p.rest * 0.14 - p.sad * 0.12, p.strike * 0.2], rot: [p.walk * 6, 0, wave(p, 1.5, 0.3) + p.walk * wave(p, 3)] }, () => {
      k.both(() => {
        k.at({ pos: [0.3, 1.1, -0.26], rot: [-4, 16 + beat + folded, 9 + wave(p, 4, 0.1) + p.cast * 12 + watching * 6 + p.joy * 10 - p.sad * 30 - p.sleep * 2] }, () => {
          k.plate(smooth([[-0.1, -0.1], [0.14, 0.2], [0.52, 0.7], [1.04, 0.9], [1.44, 0.58], [1.42, 0.02], [1.02, -0.34], [0.4, -0.34]]), 0.06, watching ? open : shut)
          k.plate(smooth([[0, 0.06], [0.56, -0.1], [1.04, -0.38], [1.06, -0.82], [0.7, -1.06], [0.3, -0.92], [0.04, -0.5]]), 0.06, lower, { pos: [0, 0, -0.08], rot: [0, 0, -16] })
        })
      })
      k.soft(0.2, () => {
        k.ball([0, 0.62, 0.02], [0.58, 0.56, 0.54], k.skin ? toastQuilt : quilt)
        k.limb([0, 0.24, -0.06], [0, 0.0, -0.26 + wave(p, 0.04)], 0.26, 0.07, k.skin ? toastPlain : quiltPlain)
      })
      k.soft(0.06, () => ring(10, (angle, i) => k.at({ pos: [0, 1.0, 0.0], rot: [0, angle, 0] }, () => {
        k.ball([0, 0, 0.38], [0.2, 0.14, 0.16], k.skin ? bakedFluff : fluff)
        k.cone([0, -0.02, 0.42], [0, -0.2 - (i % 2) * 0.05, 0.54], 0.12, k.skin ? bakedFluff : fluff)
      })))
      k.at({ pos: [0, 1.5, 0.14], rot: [wave(p, 2, 0.2) - p.cast * 8 + p.strike * 8 + p.sleep * 14 + p.eat * 8 + p.sad * 14 - p.joy * 8 - yawning * 16 + watching * 10, 0, wave(p, 2) + 3 + p.sleep * 9 + watching * 5] }, () => {
        k.ball([0, 0, 0], [0.5, 0.42, 0.42], k.skin ? crumb : down)
        k.wear([0, 0.02, 0], 0.5)
        k.soft(0.16, () => {
          k.ball([0, 0.26, -0.16], [0.55, 0.42, 0.5], cap)
          k.tube(bend([[0, 0.5, -0.16], [0.2, 0.78, -0.24], [0.54, 0.76, -0.3], [0.8 + wave(p, 0.03), 0.44, -0.26]], 2), 0.32, 0.1, capTail)
        })
        k.ring([0, 0.13, -0.05], 0.5, 0.075, hem, [-20, 0, 0])
        k.at({ pos: [0.82 + wave(p, 0.05), 0.32, -0.24], rot: [0, 34, wave(p, 10, 0.2)] }, () => {
          k.ball([0, 0, 0], [0.13, 0.09, 0.13], hem)
          k.plate([[-0.07, 0], [0.07, 0], [0.12, -0.22], [0.05, -0.2], [0.02, -0.3], [-0.04, -0.21], [-0.12, -0.26]], 0.08, wick, { pos: [0, -0.03, 0], round: 0.02 })
        })
        k.both((side) => {
          const hang = p.sad * 0.12 + p.sleep * 0.08
          k.tube([[0.2, 0.52, 0.26], [0.3, 0.76 - hang * 0.5, 0.34], [0.42 + hang, 0.92 + wave(p, 0.02, side * 0.1) - hang, 0.36]], 0.04, 0.03, dusk[1]!)
          k.plate(crescent.map(([x, y]): V2 => [x * 0.25, y * 0.25]), 0.08, moon, { pos: [0.52 + hang * 1.4, 1.12 + wave(p, 0.02, side * 0.1) - hang * 1.4, 0.36], rot: [0, side * 30, side === 1 ? 20 : 150], round: 0.015 })
          if (yawning || watching) k.line([[0.08, -0.1, 0.42], [0.21, -0.14 + yawning * 0.09, 0.42], [0.34, -0.1, 0.34]], '#2c2360', [0.3, 0, 1], 2)
          else k.eye([0.21, -0.07, 0.38], [0.4, -0.02, 1], [0.15, 0.18], { style: p.sad || p.rest ? 'sleepy' : 'bold', iris: '#f0a030', dark: '#2c2360', look: [0, -0.1 - p.sad * 0.5] })
          k.line([[0.08, 0.1, 0.42], [0.2, 0.135, 0.42], [0.34, 0.07, 0.33]], '#2c2360', [0.3, 0, 1], 2)
          k.ball([0.34, -0.21, 0.24], [0.09, 0.055, 0.05], blush)
        })
        if (yawning) k.ball([0, -0.25, 0.38], [0.1, 0.12, 0.06], yawn)
        else k.line([[-0.08, -0.24, 0.4], [-0.03, -0.28, 0.4], [0.04, -0.28, 0.4], [0.09, -0.24, 0.39]], '#4a3670')
        if (k.skin) butterPat(k)
      })
      k.both((side) => {
        const hush = side === -1 ? p.cast + yawning : 0
        const holding = p.eat ? 1 : 0
        const palm = toward([0.24 - hush * 0.14, 0.8 + hush * 0.3, 0.6 + hush * 0.1], [holding, [0.13, 0.98 + p.eat * 0.1, 0.66]], [watching, [0.3, 0.7, 0.56]], [p.joy, [0.62, 1.12, 0.56]])
        k.tube([[0.4, 0.96, 0.2], [0.46, 0.84 + hush * 0.14, 0.44 + hush * 0.1], palm], 0.12, 0.1, k.skin ? crumb : down)
        if (side === -1 && p.cast) k.limb([0.1, 1.1, 0.7], [0.05, 1.32, 0.68], 0.06, 0.05, k.skin ? crumb : down)
      })
      if (p.eat) k.at({ pos: [0, 1.02 + p.eat * 0.1, 0.72], rot: [p.eat * -16, 0, 0] }, () => {
        k.limb([0, -0.06, 0], [0, 0.07, 0], 0.09, 0.14, teacup)
        k.ball([0, 0.18, 0], [0.12, 0.035, 0.12], iris)
      })
      if (p.strike > 0.5) for (const [x, y, z, size] of [[-0.95, 0.95, 1.0, 0.3], [-0.3, 0.45, 1.4, 0.24], [-1.0, 0.4, 0.7, 0.18], [0.3, 0.3, 1.2, 0.15]] as const) sparkle(k, [x, y, z], size, moon)
      for (let i = 0; i < 8; i++) {
        const t = phaseOf(p, i / 8)
        const side = i % 2 ? 1 : -1
        k.ball([side * (0.44 + (i % 4) * 0.24), 1.2 - t * 1.1, 0.3 + (i % 3) * 0.12], 0.015 + Math.sin(t * Math.PI) * 0.05, moon)
      }
    })
  },
})

const drowned = paint('#983850', { gloss: 0.25, grain: 0.04 }, ([, y, z]) => (y < -0.45 && z > -0.5 ? bone : null))
const drownedLimb = paint('#983850', { gloss: 0.25 })
const bone = paint('#e6cfa4')
const plankA = paint('#8f6850', { grain: 0.03 })
const plankB = paint('#6f4f45', { grain: 0.03 })
const plankTeal = paint('#3d9096', { grain: 0.05 })
const rail = paint('#b08462', { grain: 0.04 })
const hold = paint('#2a1d33')
const canvasSail = paint('#ddd3bd', { shade: '#4a4480' }, ([x, y]) => (Math.abs(((x * 2.2 + 9) % 1) - 0.5) < 0.05 ? seam : Math.hypot(x - 0.02, y + 0.42) < 0.17 && Math.hypot(x - 0.02, y + 0.42) > 0.1 ? plankTeal : null))
const canvasPlain = paint('#ddd3bd', { shade: '#4a4480' })
const canvasFull = paint('#ddd3bd', { shade: '#4a4480' }, ([x, y]) => (Math.abs(((x * 1.6 + 9) % 1) - 0.5) < 0.05 ? seam : Math.hypot(x, y) < 0.34 && Math.hypot(x, y) > 0.2 ? plankTeal : null))
const seam = paint('#b3a68f')
const rope = paint('#c9a874')
const iron = paint('#5c6b92', { gloss: 0.35, grain: 0.06 }, ([x, y, z]) => (Math.sin(x * 2 + z * 2) * Math.sin(y * 5 + x) > 0.7 ? rust : null))
const rust = paint('#b8623a')
const ghost = paint('#8dffc8', { glow: true, light: '#f4fff4' })
const barnacle = paint('#d9d2c4', { grain: 0.1 })
const ghostLow = paint('#3f7a68')
const mugClay = paint('#c9ab84', { gloss: 0.3 })
const CREW = [[-0.2, 1], [0.0, 1], [0.2, 1], [0.4, 1], [0.6, 1], [0.79, 1], [0.79, -1], [0.55, -1], [0.3, -1], [0.05, -1], [-0.2, -1]] as const

const brokenBow = (k: Rig, p: Pose) => {
  const [hiding, lit] = beats(p)
  const wide = (t: number) => 0.74 * (1 - Math.max(0, t) ** 2.4) ** 0.6
  const at = (f: number, t: number): V3 => {
    const [keel, gun] = [0.4 * t ** 3, 1.0 + 0.24 * t * t]
    return [wide(t) * (0.2 + 0.8 * Math.sqrt(f)), keel + (gun - keel) * f, -0.55 + t * 1.85]
  }
  const stations = [0.26, 0.5, 0.72, 0.88, 1]
  k.ball([0, 0.66, 0.16], [0.52, 0.42, 0.7], hold)
  k.ball([0.1, 0.72, -0.42], [0.1, 0.12, 0.08], hearth)
  k.tube([[-0.5, 0.78, -0.4], [-0.24, 0.52, -0.46], [0.2, 0.46, -0.46], [0.5, 0.74, -0.4]], 0.06, 0.06, canvasPlain)
  k.both((side) => {
    for (let j = 0; j <= 7; j++) {
      const start = [0.06, -0.06, 0.1, 0.0, 0.14, -0.04, 0.05, -0.1][(j + (side === 1 ? 0 : 3)) % 8]!
      k.tube([start, ...stations].map((t) => at(j / 7, t)), j === 7 ? 0.085 : 0.095, j === 7 ? 0.085 : 0.08, j === 7 ? rail : j === 5 ? plankTeal : j % 2 ? plankA : plankB)
    }
  })
  k.tube([[0, 0.3, 1.24], [0, 0.6, 1.36], [0, 1.0, 1.38], [0, 1.36, 1.42]], 0.09, 0.1, rail)
  k.plate([[-0.66, -0.4], [-0.66, 0.4], [-0.44, 0.9], [0, 1.24], [0.44, 0.9], [0.66, 0.4], [0.66, -0.4]], 0.05, plankA, { pos: [0, 0.94, 0], rot: [90, 0, 0] })
  k.limb([0, 1.16, 1.2], [0, 1.64, 2.1], 0.075, 0.05, rail)
  k.limb([0, 0.9, 0.05], [0.04, 2.62, -0.02], 0.09, 0.06, rail)
  k.at({ pos: [0.03, 2.36, 0.02], rot: [0, 38 + wave(p, 3), 7], scale: 1.16 }, () => {
    k.limb([-0.62, 0, 0], [0.62, 0, 0], 0.05, 0.05, rail)
    const f = (i: number) => wave(p, 0.08, i * 0.13) * (1 + p.walk) - (p.sad + p.sleep) * 0.05
    if (lit) k.ball([0, -0.46, 0.2], [0.58, 0.46, 0.34], canvasFull)
    k.plate([[-0.56, 0], [0.56, 0], [0.6 + f(0), -0.4], [0.5 + f(1), -0.78], [0.36 + f(1), -0.6], [0.26 + f(2), -0.92], [0.06 + f(2), -0.72], [-0.1 + f(3), -1.0], [-0.22 + f(3), -0.66], [-0.44 + f(4), -0.84], [-0.52 + f(4), -0.4]], 0.04, canvasSail, { pos: [0, -0.03, 0.07], rot: [-8 - wave(p, 4) - p.walk * 10 - p.joy * 12 - lit * 8 + p.sad * 6, 0, 0] })
  })
  // One light for each of them
  if (lit) for (const [t, side] of CREW) {
    const [x, y, z] = at(1, t)
    k.ball([x * side, y + 0.2 + wave(p, 0.03, t), z], 0.085, ghost)
    k.cone([x * side, y + 0.26 + wave(p, 0.03, t), z], [x * side, y + 0.44 + wave(p, 0.05, t), z], 0.055, ghost)
  }
  k.limb([0.04, 2.56, 0], [0, 1.6, 2.02], 0.03, 0.03, rope)
  k.both(() => {
    const [x, y, z] = at(0.56, 0.4)
    k.ring([x + 0.09, y, z], 0.1, 0.035, rail, [0, 0, 84])
    k.ball([x + 0.07, y, z], [0.05, 0.1, 0.1], hearth)
  })
  for (const [f, t, side, size] of [[0.35, 0.62, 1, 0.1], [0.22, 0.7, 1, 0.075], [0.42, 0.74, 1, 0.07], [0.3, 0.3, 1, 0.085], [0.3, 0.6, -1, 0.1], [0.5, 0.3, -1, 0.08]] as const) {
    const [x, y, z] = at(f, t)
    k.cone([x * side, y, z], [(x + 0.16) * side, y + 0.02, z + 0.04], size, barnacle)
  }
  for (const [t, side, drop, delay] of [[0.12, 1, 0.46, 0], [0.62, 1, 0.3, 0.3], [0.3, -1, 0.46, 0.2], [0.7, -1, 0.36, 0.5]] as const) {
    const [x, y, z] = at(1, t)
    k.plate([[-0.06, 0.06], [0.06, 0.06], [0.07, -drop * 0.6], [0.01, -drop], [-0.05, -drop * 0.7]], 0.04, kelp, { pos: [(x + 0.09) * side, y, z], rot: [0, side * (90 - t * 30), wave(p, 6, delay)] })
  }
  k.at({ pos: [0, 1.62, 2.08], rot: [16, 0, wave(p, 12) + p.strike * 20], scale: 1.3 }, () => {
    k.limb([0, 0, 0], [0, -0.2, 0], 0.025, 0.025, rope)
    k.cone([0, -0.34, 0], [0, -0.16, 0], 0.2, iron)
    k.box([0, -0.54, 0], [0.13, 0.17, 0.13], 0.04, hiding || p.sleep || p.sad ? ghostLow : ghost)
    if (p.cast) sparkle(k, [0, -0.54, 0], 0.62, ghost, 45)
    if (lit) for (const [turn, size] of [[0, 0.82], [45, 0.54]] as const) sparkle(k, [0, -0.54, 0.05], size, ghost, turn)
    if (hiding) coveringClaw(k)
    for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) k.limb([x, -0.36, z], [x, -0.72, z], 0.028, 0.028, iron)
    k.box([0, -0.74, 0], [0.19, 0.045, 0.19], 0.03, iron)
    if (k.skin) snowCap(k, [0, -0.14, 0], [0.17, 0.08, 0.17])
  })
  if (k.skin) for (const [i, [t, side]] of CREW.entries()) {
    if (t < 0.02) continue
    const [x, y, z] = at(1, t)
    snowCap(k, [x * side, y + 0.07, z], [0.13, 0.08, 0.17])
    icicle(k, [(x + 0.1) * side, y - 0.04, z], 0.2 + (i % 3) * 0.1)
  }
}

const LANTERN_REACH: V3 = [-0.92, 2.18, 0.96]
// Until the boat is out of sight, however long that is
const coveringClaw = (k: Rig) => k.at({ pos: [0.02, -0.4, 0.0], rot: [58, 20, 0], scale: 1.05 }, () => {
  k.ball([0, 0.02, -0.04], [0.27, 0.26, 0.26], drownedLimb)
  for (const x of [-0.13, 0.13]) k.tube([[x, 0.06, 0.1], [x * 1.5, 0.12, 0.34], [x * 1.1, -0.04, 0.52]], 0.13, 0.05, bone)
})

// Hermit crab under the bow of the ship it misled
const wreckluse: Creature = ownBow({
  id: 'wreckluse', size: 1, head: { at: [-0.1, 1.22, 1.0], r: 0.8 },
  build(k, p) {
    const [hiding, lit] = beats(p)
    const nap = p.sleep + p.rest * 0.7
    const settle = nap * 0.2 + p.sad * 0.1 + hiding * 0.08 - lit * 0.04
    const crouch = p.wind * 0.1 + p.hurt * 0.1 + settle
    const droop = p.sad * 0.12 + p.sleep * 0.08 + hiding * 0.06
    const [hit, load] = [p.strike, p.wind]
    k.soft(0.12, () => {
      k.ball([0, 0.6 - crouch, 0.3], [0.86, 0.38, 0.62], drowned)
      k.ball([0, 0.7 - crouch, 0.68], [0.54, 0.3, 0.42], drowned)
    })
    k.both((side) => {
      for (const [i, z] of [0.26, -0.14, -0.54].entries()) {
        const lift = side === -1 ? hit * 0.12 : load * 0.1
        k.limb([0.6, 0.5 - crouch, z], [1.08, 0.74 + lift - crouch, z - i * 0.1], 0.18, 0.15, drownedLimb)
        k.limb([1.08, 0.74 + lift - crouch, z - i * 0.1], [1.28, 0.05, z + 0.04 - i * 0.18], 0.15, 0.055, drownedLimb)
      }
      k.limb([0.2, 0.86 - crouch, 0.9], [0.27, 1.14 - crouch - droop, 1.02], 0.09, 0.085, drownedLimb)
      k.ball([0.29, 1.24 - crouch - droop, 1.02], [0.23, 0.21, 0.19], bone)
      k.eye([0.31, 1.22 - crouch - droop, 1.19], [0.28, -0.02, 1], [0.18, 0.18], { style: lit || p.joy ? 'calm' : 'sleepy', iris: k.skin ? '#e2574a' : '#4fcfa4', white: '#eafff4', dark: '#2a1d33', tilt: -10, look: [hiding * 0.7, lit * 0.4 - (p.sad + hiding) * 0.7] })
      k.limb([0.1, 0.56 - crouch, 1.06], [0.14, 0.36 - crouch, 1.12], 0.08, 0.05, bone)
    })
    k.wear([0, 1.2 - crouch - droop, 0.96], [0.6, 0.4, 0.38])
    k.at({ pos: [0.06, 0.72 - crouch, -0.3], rot: [-21 + hit * 20 - load * 6, -30 + hit * 8, 5 + wave(p, 1.2) + p.joy * wave(p, 4)], scale: 1.1 }, () => brokenBow(k, p))
    const clawHome: V3 = [0.98, 0.5 + p.cast * 0.3 + wave(p, 0.03, 0.4), 1.06]
    const claw = toward(clawHome, [nap, [0.7, 0.32, 1.14]], [p.sad, [0.76, 0.26, 1.1]], [p.eat, [0.5, 0.66 + p.eat * 0.05, 1.2]], [p.joy, [1.14, 1.2, 0.86]], [lit, [1.1, 0.94, 0.94]], [hiding, [0.6, 0.3, 1.18]])
    k.tube([[0.74, 0.54 - settle * 0.7, 0.44], toward([1.12, 0.52, 0.7], [nap, [1.06, 0.3, 0.74]], [p.joy, [1.22, 0.8, 0.66]], [lit, [1.2, 0.7, 0.68]]), follow([1.02, 0.5, 0.96], clawHome, claw)], 0.17, 0.15, drownedLimb)
    if (p.eat) k.at({ pos: [0.24, 0.72 + p.eat * 0.05, 1.42], rot: [p.eat * -16, 0, 0], scale: 1.2 }, () => {
      k.limb([0, -0.1, 0], [0, 0.08, 0], 0.11, 0.12, mugClay)
      k.ring([0.15, 0, 0.02], 0.07, 0.03, mugClay, [90, 0, 0])
      k.ball([0, 0.19, 0], [0.1, 0.03, 0.1], bone)
    })
    k.at({ pos: claw, rot: [-8 - p.cast * 30 - (p.joy + lit) * 40, -30 - p.eat * 34, 0] }, () => {
      k.ball([0, 0, 0.06], [0.25, 0.28, 0.28], drownedLimb)
      k.at({ pos: [0, 0.08, 0.2], rot: [-14 - load * 14, 0, 0] }, () => k.tube([[0, 0.06, 0], [0, 0.14, 0.22], [0, 0.03, 0.44]], 0.16, 0.05, bone))
      k.tube([[0, -0.14, 0.2], [0, -0.17, 0.38], [0, -0.07, 0.54]], 0.12, 0.045, bone)
    })
    const swing = hit * 0.52 - load * 0.3
    const aground = Math.max(nap, p.sad, hiding)
    const holding = toward([-1.48, 1.14 + p.cast * 0.3 + load * 0.34 + hit * 0.02 + wave(p, 0.03), 0.92 + swing], [aground, [-1.36, 0.42, 0.72]], [p.joy, [-1.4, 1.52, 0.8]], [lit, [-1.5, 1.34, 0.6]])
    const wrist = hiding ? LANTERN_REACH : holding
    k.tube([[-0.7, 0.6 - crouch, 0.42], toward([-1.3, 0.82, 0.46 + swing * 0.4], [hiding, [-1.42, 1.28, 0.66]], [nap, [-1.2, 0.5, 0.5]]), wrist], 0.18, 0.15, drownedLimb)
    k.at({ pos: holding, rot: [-hit * 50 + load * 26 - p.cast * 20 - aground * 74, 34, wave(p, 3) - hit * 20 + p.joy * wave(p, 12)], scale: 1.16 }, () => {
      k.ring([0, 0, 0], 0.14, 0.045, iron, [90, 0, 0])
      k.limb([-0.26, -0.18, 0], [0.26, -0.18, 0], 0.05, 0.05, iron)
      k.limb([0, -0.12, 0], [0, -0.86, 0], 0.075, 0.1, iron)
      k.both(() => {
        k.tube([[0, -0.88, 0], [0.24, -0.8, 0], [0.42, -0.6, 0], [0.48, -0.38, 0]], 0.1, 0.07, iron)
        k.plate([[-0.16, -0.06], [0.04, 0.22], [0.16, -0.1]], 0.07, iron, { pos: [0.48, -0.36, 0] })
      })
    })
    for (const [x, y, z, size] of [[0.6, 0.78, 0.66, 0.1], [0.74, 0.7, 0.5, 0.08], [-0.6, 0.78, 0.66, 0.09]] as const) k.cone([x, y - crouch - 0.04, z], [x * 1.1, y - crouch + 0.12, z + 0.04], size, barnacle)
  },
})

export const HIDDEN_B: Creature[] = [shortfuse, stoatiletto, nudibastion, lullamoth, wreckluse]
