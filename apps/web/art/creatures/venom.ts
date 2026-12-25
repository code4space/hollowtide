import type { V2, V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Material, type Rig } from '../kit/rig.ts'

const TAU = Math.PI * 2
const around = (count: number, build: (angle: number, index: number) => void, from = 0, sweep = 360) => {
  for (let i = 0; i < count; i++) build(from + (sweep * i) / count, i)
}
const spin = (heading: number, reach: V3, center: V3): V3 => {
  const h = (heading / 360) * TAU
  return [center[0] + Math.sin(h) * reach[0], center[1] + reach[1], center[2] + Math.cos(h) * reach[2]]
}
const dome = (heading: number, height: number, [rx, ry, rz]: V3, center: V3): V3 => {
  const flat = Math.cos((height / 360) * TAU)
  return spin(heading, [rx * flat, ry * Math.sin((height / 360) * TAU), rz * flat], center)
}
type Spot = readonly [heading: number, height: number, size: number]
function spots(k: Rig, center: V3, reach: V3, material: Material, list: readonly Spot[]) {
  for (const [heading, height, size] of list) k.ball(dome(heading, height, reach, center), [size, size, 0.05], material, [-height, heading, 0])
}

const sun = paint('#ffd23f')
const slug = paint('#8a55d6', { gloss: 0.25 })
const slugBelly = paint('#e9d3f2')
const hem = paint('#8a55d6', {}, ([, y]) => (y > 0.78 ? sun : null))
const gillRib = paint('#ffd9a0')
const gillPlume = paint('#ff6f4a', {}, ([x, y]) => (Math.abs(x) < 0.035 || y > 0.8 ? gillRib : null))
const feeler = paint('#ff6f4a', {}, ([, y]) => (Math.sin(y * 20) > 0.3 ? gillRib : null))
const tongue = paint('#e8416f')

const FEATHER: V2[] = [[-0.05, 0], [0.05, 0], [0.17, 0.24], [0.13, 0.3], [0.23, 0.5], [0.16, 0.56], [0.19, 0.76], [0, 1], [-0.19, 0.76], [-0.16, 0.56], [-0.23, 0.5], [-0.13, 0.3], [-0.17, 0.24]]
function gills(k: Rig, pos: V3, rot: V3, size: number, lean: number, count: number, material = gillPlume) {
  k.at({ pos, rot, scale: size }, () => around(count, (a, i) => k.at({ rot: [0, a, 0] }, () => k.plate(FEATHER, 0.05, material, { pos: [0, 0, 0.1], rot: [lean + (i % 2) * 8, 0, 0] })), 180 / count))
}
interface Cloth { inner: V3; outer: V3; center: V3; count: number; ruffle: number; radius: number; from?: number; sweep?: number }
function ruffles(k: Rig, t: number, { inner, outer, center, count, ruffle, radius, from, sweep }: Cloth, material: Material) {
  k.soft(0.1, () => around(count, (h, i) => {
    const fold = Math.sin(i * 1.9 + t * TAU) * ruffle
    k.limb(spin(h, inner, center), spin(h, [outer[0] + fold, outer[1] + Math.abs(fold), outer[2] + fold], center), radius * 0.8, radius, material)
  }, from, sweep))
}

// Cheeky sea slug pup, tongue out and gills up
const nudibrat: Creature = {
  id: 'nudibrat', size: 0.82, head: { at: [0, 1.0, 0.65], r: 0.74 },
  build(k, p) {
    const tail = wave(p, 0.1)
    const rear = p.strike * 0.12 + p.wind * 0.06 + wave(p, 0.02)
    k.soft(0.18, () => {
      k.ball([0, 0.98 + rear, 0.5], [0.44, 0.38, 0.4], slug)
      k.ball([0, 0.86 + rear, 0.6], [0.48, 0.28, 0.36], slug)
      k.ball([0, 0.52, 0.16], [0.38, 0.42, 0.42], slug)
      k.ball([0, 0.44, -0.42], [0.42, 0.36, 0.56], slug)
      k.tube([[0, 0.3, -0.85], [tail * 0.5, 0.26, -1.2], [tail, 0.46, -1.5]], 0.24, 0.07, slug)
    })
    k.ball([0, 0.5, 0.4], [0.3, 0.32, 0.24], slugBelly)
    ruffles(k, p.t, { inner: [0.3, 0.2, 0.62], outer: [0.62, 0.09, 0.98], center: [0, 0, -0.22], count: 26, ruffle: 0.06, radius: 0.085 }, hem)
    spots(k, [0, 0.44, -0.42], [0.42, 0.36, 0.56], sun, [[70, 28, 0.13], [112, 40, 0.1], [140, 16, 0.12], [178, 42, 0.13], [218, 18, 0.12], [250, 40, 0.1], [290, 28, 0.13]])
    spots(k, [0, 0.98 + rear, 0.5], [0.44, 0.38, 0.4], sun, [[100, 30, 0.09], [150, 20, 0.12], [205, 34, 0.1], [260, 22, 0.09]])
    k.both((side) => {
      k.at({ pos: [0.2, 1.24 + rear, 0.46], rot: [-14 + wave(p, 6, side * 0.12) + p.wind * 18 - p.hurt * 30 + p.strike * 14, 0, -24] }, () => k.tube([[0, 0, 0], [0, 0.34, 0], [0.04, 0.62, 0.08]], 0.13, 0.05, feeler))
      if (side === 1 && p.t > 0.45 && p.t < 0.8) k.line([[0.1, 1.04 + rear, 0.92], [0.22, 0.98 + rear, 0.9], [0.34, 1.06 + rear, 0.82]], '#1b1330', [0.45, 0.05, 1], 2)
      else k.eye([0.21, 1.03 + rear, 0.87], [0.45, 0.05, 1], [0.155, 0.17], { style: 'sly', iris: '#e8416f' })
      k.limb([0.38, 0.82 + rear, 0.76], [0.55, 0.76 + rear + wave(p, 0.04, side * 0.2), 0.78], 0.075, 0.05, fistSkin)
    })
    k.line([[-0.2, 0.84 + rear, 0.93], [-0.08, 0.77 + rear, 0.97], [0.1, 0.77 + rear, 0.97], [0.24, 0.88 + rear, 0.9]], '#3a1c55')
    k.ball([0.1, 0.71 + rear - p.strike * 0.05, 0.97 + p.strike * 0.12], [0.09, 0.11 + p.strike * 0.04, 0.06], tongue)
    gills(k, [0, 0.72, -0.46], [-10 - p.strike * 10, 0, wave(p, 3)], 0.78 + p.cast * 0.14, 30 + wave(p, 7, 0.2) + p.cast * 26 - p.wind * 20 - p.hurt * 18, 7)
  },
}

const brute = paint('#6a3cb8', { gloss: 0.25 })
const bruteHem = paint('#6a3cb8', {}, ([, y]) => (y > 0.82 ? sun : null))
const fistSkin = paint('#ff6f4a', { gloss: 0.3 })
const lip = paint('#4b2690')

// Heavy sea slug reared up in a boxer's guard
const nudibrute: Creature = {
  id: 'nudibrute', size: 0.93, head: { at: [0, 1.95, 0.5], r: 0.78 },
  build(k, p) {
    const bob = wave(p, 0.04)
    const [hit, load] = [p.strike, p.wind]
    k.soft(0.2, () => {
      k.ball([0, 0.38, -0.2], [0.6, 0.36, 0.74], brute)
      k.tube([[0, 0.3, -0.8], [wave(p, 0.08), 0.24, -1.2], [wave(p, 0.14), 0.42, -1.5]], 0.28, 0.09, brute)
      k.ball([0, 0.85, 0], [0.56, 0.5, 0.48], brute)
      k.ball([0, 1.42, 0.06], [0.76, 0.48, 0.52], brute)
      k.ball([0, 1.92 + bob, 0.34], [0.44, 0.36, 0.4], brute)
      k.ball([0, 1.72 + bob, 0.52], [0.46, 0.24, 0.32], brute)
    })
    k.soft(0.1, () => {
      k.ball([0, 1.3, 0.36], [0.46, 0.34, 0.26], slugBelly)
      k.ball([0, 0.86, 0.28], [0.38, 0.38, 0.24], slugBelly)
    })
    k.tube([[-0.34, 1.6 + bob, 0.62], [0, 1.65 + bob, 0.76], [0.34, 1.6 + bob, 0.62]], 0.13, 0.13, lip)
    k.line([[-0.32, 1.7 + bob, 0.74], [-0.12, 1.79 + bob, 0.86], [0.12, 1.79 + bob, 0.86], [0.32, 1.7 + bob, 0.74]], '#1f0d3d')
    for (const y of [1.2, 0.98]) k.line([[-0.2, y, 0.6], [0, y - 0.03, 0.62], [0.2, y, 0.6]], '#b48fcb')
    spots(k, [0, 1.42, 0.06], [0.76, 0.48, 0.52], sun, [[88, 34, 0.12], [118, 6, 0.14], [150, -20, 0.12], [212, -16, 0.14], [240, 14, 0.13], [272, 34, 0.12]])
    spots(k, [0, 0.85, 0], [0.56, 0.5, 0.48], sun, [[88, 4, 0.12], [180, 8, 0.13]])
    spots(k, [0, 1.92 + bob, 0.34], [0.44, 0.36, 0.4], sun, [[108, 20, 0.09], [165, 40, 0.1], [250, 20, 0.09]])
    ruffles(k, p.t, { inner: [0.5, 0.58, 0.54], outer: [0.94 + p.cast * 0.12, 0.13 + p.cast * 0.14, 1.0 + p.cast * 0.12], center: [0, 0, -0.14], count: 22, ruffle: 0.09, radius: 0.12 }, bruteHem)
    k.both((side) => {
      const jab = side === 1 ? hit : hit * -0.3
      const punch = Math.max(0, jab)
      const fist: V3 = [0.64 - punch * 0.3, 1.38 + bob * side + punch * 0.12, 0.82 + jab * 0.6 - load * (side === 1 ? 0.3 : 0.06)]
      k.soft(0.12, () => k.tube([[0.64, 1.56, 0.04], [1.02 - punch * 0.34, 1.12, 0.36 + jab * 0.2], fist], 0.24, 0.17, brute))
      k.ball(fist, [0.3, 0.29, 0.28], fistSkin)
      k.ball([fist[0] - 0.2, fist[1] + 0.16, fist[2] - 0.02], [0.12, 0.14, 0.13], fistSkin)
      k.at({ pos: [0.3, 2.14 + bob, 0.26], rot: [-24 - p.hurt * 26 + wave(p, 3), 0, -36] }, () => k.tube([[0, 0, 0], [0, 0.32, 0], [-0.1, 0.6, 0.14]], 0.14, 0.05, feeler))
      k.limb([0.38, 1.66 + bob, 0.66], [0.6, 1.56 + bob, 0.7], 0.09, 0.06, feeler)
      k.eye([0.2, 1.96 + bob, 0.73], [0.5, 0, 1], [0.14, 0.13], { style: 'angry', iris: '#ffb52e' })
    })
    gills(k, [0, 1.62, -0.36], [-30 - hit * 14, 0, wave(p, 3)], 0.92 + p.cast * 0.14, 26 + wave(p, 6, 0.2) + p.cast * 28 - load * 16, 8)
  },
}

const baron = paint('#4a35a8', { gloss: 0.3 })
const lagoon = paint('#2fb5c0')
const cape = paint('#5b2f9e', {}, ([, y]) => (y > 0.9 ? sun : y > 0.8 ? capeDark : y > 0.62 ? lagoon : null))
const capeDark = paint('#38207a')
const collar = paint('#2fb5c0', {}, ([, y]) => (y > 0.8 ? sun : null))
const grandPlume = paint('#ff6f4a', {}, ([x, y]) => (Math.abs(x) < 0.03 || y > 0.86 ? gillRib : null))

// Moustached sea slug lord in a ruffled cape
const nudibaron: Creature = {
  id: 'nudibaron', size: 1, head: { at: [0, 2.35, 0.35], r: 0.86 },
  build(k, p) {
    const bow = wave(p, 0.03)
    const open = p.strike * 0.2 + p.cast * 0.28
    k.soft(0.16, () => {
      k.ball([0, 0.4, 0.1], [0.46, 0.42, 0.5], baron)
      k.ball([0, 1.05, 0.08], [0.36, 0.56, 0.32], baron)
      k.ball([0, 1.62, 0.1], [0.4, 0.4, 0.32], baron)
      k.limb([0, 1.8, 0.1], [0, 2.15 + bow, 0.16], 0.22, 0.2, baron)
      k.ball([0, 2.38 + bow, 0.24], [0.38, 0.38, 0.38], baron)
      k.ball([0, 2.22 + bow, 0.42], [0.3, 0.2, 0.26], baron)
    })
    k.soft(0.1, () => {
      k.ball([0, 1.52, 0.3], [0.26, 0.36, 0.18], slugBelly)
      k.ball([0, 0.95, 0.28], [0.26, 0.46, 0.18], slugBelly)
      k.ball([0, 0.4, 0.42], [0.34, 0.34, 0.24], slugBelly)
    })
    for (const y of [1.62, 1.34, 1.06]) k.ball([0, y, 0.48], 0.055, sun)
    ruffles(k, p.t, { inner: [0.36, 1.72, 0.3], outer: [1.0 + open, 0.16 + open * 0.8, 0.98 + open * 0.5], center: [0, 0, -0.02], count: 22, ruffle: 0.1, radius: 0.13, from: 62, sweep: 247 }, cape)
    ruffles(k, p.t, { inner: [0.32, 1.76, 0.28], outer: [0.66, 2.24, 0.6], center: [0, 0, 0], count: 14, ruffle: 0.05, radius: 0.09, from: 74, sweep: 230 }, collar)
    k.both((side) => {
      const lash = side === 1 ? p.strike : 0
      const hand: V3 = side === 1 ? [0.5 - lash * 0.1, 1.3 + lash * 0.35 + p.cast * 0.6, 0.62 + lash * 0.7] : [0.2, 1.24 + p.cast * 0.7, 0.62]
      k.tube([[0.36, 1.66, 0.14], [0.62, 1.3 + lash * 0.2, 0.36 + lash * 0.3], hand], 0.13, 0.08, baron)
      k.ball(hand, [0.13, 0.12, 0.13], fistSkin)
      k.at({ pos: [0.22, 2.64 + bow, 0.2], rot: [-34 - p.hurt * 20 + wave(p, 4), 0, -30] }, () => k.tube([[0, 0, 0], [0, 0.34, 0], [0.02, 0.62, -0.1], [0.06, 0.8, -0.28]], 0.11, 0.04, feeler))
      const curl = wave(p, 0.03, side * 0.1)
      k.tube([[0.05, 2.2 + bow, 0.68], [0.28, 2.1 + bow, 0.7], [0.52, 2.14 + bow + curl, 0.62], [0.66, 2.3 + bow + curl, 0.54], [0.58, 2.42 + bow + curl, 0.52]], 0.1, 0.04, fistSkin)
      k.eye([0.19, 2.44 + bow, 0.58], [0.5, 0.05, 1], [0.12, 0.13], { style: 'calm', iris: '#2fb5c0' })
    })
    k.line([[-0.07, 2.08 + bow, 0.66], [0.07, 2.08 + bow, 0.66]], '#1d1245')
    k.at({ pos: [0, 2.62 + bow, -0.02], rot: [-16 + wave(p, 3) - p.strike * 14, 0, 0] }, () => {
      for (const [z, turn, size] of [[-38, 24, 0.8], [38, -24, 0.8], [-19, 12, 1.04], [19, -12, 1.04], [0, 0, 1.28]] as const) {
        k.at({ pos: [0, 0, Math.abs(z) * -0.003], rot: [-6 - p.cast * 10, turn, z * (1 + p.cast * 0.5)], scale: size }, () => k.plate(FEATHER, 0.05, grandPlume))
      }
    })
  },
}

const lilac = paint('#cdb4dc')
const plum = paint('#5a3870')
const muzzle = paint('#f6e8e2')
const rosy = paint('#e58a9c')
const cork = paint('#c08a52', { grain: 0.12 })
const glass = paint('#d6f0dc', { gloss: 0.6 })
const tonic = paint('#93e23e', { glow: true })
const spectacled = (rim: number): Material['mark'] => ([x, y, z]) => {
  const side = Math.abs(x)
  const lens = Math.hypot(side - 0.42, y - 0.06)
  const bridge = side < 0.16 && Math.abs(y - 0.12) < 0.07
  const arm = side > 0.7 && Math.abs(y - 0.12) < 0.08 && z > -0.5
  return z > -0.5 && (Math.abs(lens - rim) < 0.075 && z > 0 || (bridge && z > 0) || arm) ? plum : null
}
const scholar = paint('#cdb4dc', {}, spectacled(0.36))
const flask = paint('#93e23e', { glow: true }, ([, y]) => (y > 0.42 ? glass : null))

function bottle(k: Rig, pos: V3, size: number, rock: number, glow: number) {
  k.at({ pos, rot: [0, 0, rock], scale: size }, () => {
    k.ball([0, 0.34, 0], [0.36 + glow * 0.04, 0.34 + glow * 0.04, 0.36 + glow * 0.04], flask)
    k.limb([0, 0.6, 0], [0, 0.86, 0], 0.13, 0.12, glass)
    k.ring([0, 0.88, 0], 0.12, 0.05, glass)
    k.limb([0, 0.9, 0], [0, 1.04, 0], 0.1, 0.12, cork)
    k.ball([-0.13, 0.46, 0.27], [0.06, 0.08, 0.05], glass)
  })
}

// Clever kitten with a corked bottle tail
const tonicat: Creature = {
  id: 'tonicat', size: 0.86, head: { at: [0, 1.38, 0.2], r: 0.76 },
  build(k, p) {
    const tilt = wave(p, 3) + p.hurt * 8
    const swing = wave(p, 0.05, 0.2)
    k.soft(0.14, () => {
      k.ball([0, 0.42, -0.12], [0.44, 0.4, 0.44], lilac)
      k.ball([0, 0.78, 0.08], [0.32, 0.38, 0.3], lilac)
      k.both(() => k.ball([0.32, 0.28, -0.02], [0.2, 0.26, 0.34], lilac))
    })
    k.ball([0, 0.76, 0.24], [0.22, 0.32, 0.18], muzzle)
    k.both((side) => {
      const swipe = side === 1 ? p.strike : 0
      k.limb([0.17, 0.66, 0.24], [0.18 + swipe * 0.1, 0.18 + swipe * 0.62, 0.42 + swipe * 0.36], 0.13, 0.11, lilac)
      k.ball([0.18 + swipe * 0.1, 0.1 + swipe * 0.68, 0.48 + swipe * 0.42], [0.14, 0.1, 0.17], plum)
      k.ball([0.36, 0.08, 0.26], [0.13, 0.08, 0.2], plum)
    })
    k.at({ pos: [0, 1.3, 0.14], rot: [-p.wind * 8, 0, tilt] }, () => {
      k.ball([0, 0, 0], [0.5, 0.42, 0.43], scholar)
      k.both((side) => {
        const flick = side === 1 ? wave(p, 4, 0.3) : 0
        k.at({ pos: [0.3, 0.28, -0.02], rot: [-6 - p.hurt * 26, -14, -18 - flick] }, () => {
          k.plate([[-0.2, 0], [0.2, 0], [0.1, 0.34], [0.02, 0.5], [-0.08, 0.34]], 0.1, plum, { round: 0.04 })
          k.plate([[-0.1, 0.02], [0.1, 0.02], [0.02, 0.32]], 0.1, rosy, { pos: [0, 0.02, 0.06] })
        })
        k.eye([0.21, 0.03, 0.38], [0.42, 0.02, 1], [0.125, 0.14], { style: 'round', iris: '#5fae2c' })
        k.ball([0.08, -0.17, 0.4], [0.11, 0.08, 0.08], muzzle)
        k.line([[0.2, -0.16, 0.42], [0.52, -0.1, 0.34]], '#fff4ea', [0.7, 0, 1])
      })
      k.ball([0, -0.1, 0.47], [0.06, 0.04, 0.04], rosy)
      k.line([[-0.12, -0.17, 0.47], [-0.06, -0.22, 0.49], [0, -0.17, 0.5], [0.06, -0.22, 0.49], [0.12, -0.17, 0.47]], '#4a2a5c')
    })
    const tip: V3 = [0.92 + swing, 0.92 + p.strike * 0.2 - p.wind * 0.1, -0.3 + p.strike * 0.16]
    k.soft(0.08, () => k.tube([[0.1, 0.2, -0.45], [0.38, 0.13, -0.58], [0.66, 0.15, -0.6], [0.88, 0.28, -0.52], [0.99 + swing * 0.3, 0.48, -0.42], [0.99 + swing * 0.6, 0.7, -0.34], tip], 0.12, 0.09, lilac))
    k.ball([tip[0], tip[1] + 0.02, tip[2]], [0.15, 0.09, 0.15], plum)
    bottle(k, tip, 0.86, wave(p, 7, 0.2) + p.strike * -24 + p.hurt * 18, p.cast)
    if (p.cast) for (const [x, y, z] of [[1.0, 2.0, -0.2], [0.75, 2.2, -0.3], [1.15, 2.3, -0.3]] as const) k.ball([x, y, z], 0.07, tonic)
  },
}

const robe = paint('#2f6e5b', {}, ([x, y, z]) => (y > 0.89 ? trim : y > 0.6 + Math.abs(x) * 0.22 && z > 0 ? trimDark : null))
const robePlain = paint('#2f6e5b')
const sleeve = paint('#2f6e5b', {}, ([, y]) => (y > 0.84 ? trim : null))
const trim = paint('#f0c95a')
const trimDark = paint('#1f4f49')
const wood = paint('#8d5a3c', { grain: 0.14 })
const pestle = paint('#e9e4da', { gloss: 0.3 })
const vials = [tonic, paint('#c26bff', { glow: true }), paint('#ff6f4a', { glow: true }), paint('#ffc93c', { glow: true }), tonic, paint('#ff6f4a', { glow: true })]
const elder = paint('#cdb4dc', {}, spectacled(0.34))

// Robed cat with a vial rack and pestle
const apothecat: Creature = {
  id: 'apothecat', size: 0.96, head: { at: [0, 2.32, 0.25], r: 0.78 },
  build(k, p) {
    const bow = wave(p, 0.03)
    const [hit, load] = [p.strike, p.wind]
    k.soft(0.1, () => {
      around(12, (h) => k.limb(spin(h, [0.16, 1.62, 0.12], [0, 0, 0]), spin(h, [0.52, 0.14, 0.5], [0, 0, 0]), 0.17, 0.12, robe))
      k.ball([0, 1.58, 0.02], [0.4, 0.28, 0.3], robePlain)
    })
    k.both(() => k.ball([0.18, 0.08, 0.5], [0.14, 0.08, 0.2], plum))
    k.tube([[-0.24, 1.78, 0.2], [-0.05, 1.4, 0.36], [0.16, 1.12, 0.38]], 0.07, 0.07, trim)
    k.tube([[0.24, 1.78, 0.2], [0.05, 1.4, 0.36], [-0.16, 1.12, 0.38]], 0.07, 0.07, trim)
    k.ball([0, 1.38, 0.4], [0.1, 0.1, 0.07], tonic)
    k.box([0, 1.46, -0.4], [1.12, 0.06, 0.19], 0.03, wood)
    k.box([0, 1.94, -0.4], [1.12, 0.05, 0.17], 0.03, wood)
    k.both(() => {
      k.box([1.08, 1.68, -0.4], [0.05, 0.34, 0.14], 0.03, wood)
      k.tube([[0.3, 1.76, 0.16], [0.36, 1.92, -0.1], [0.36, 1.94, -0.3]], 0.05, 0.05, wood)
    })
    vials.forEach((fill, i) => {
      const rattle = wave(p, 0.02, i * 0.17)
      const x = (i - 2.5) * 0.36
      k.ball([x, 1.67, -0.4 + rattle], [0.15 + p.cast * 0.02, 0.16 + p.cast * 0.02, 0.15], fill)
      k.limb([x, 1.82, -0.4 + rattle], [x, 2.1 + rattle, -0.4], 0.075, 0.07, glass)
      k.ball([x, 2.16 + rattle + p.cast * 0.12, -0.4], [0.09, 0.08, 0.09], cork)
    })
    const grip: V3 = [0.84 - hit * 0.3, 1.42 + load * 0.4 - hit * 0.2 + bow, 0.5 + hit * 0.42 - load * 0.2]
    k.limb([0.34, 1.62, 0.06], grip, 0.15, 0.22, sleeve)
    k.at({ pos: grip, rot: [14 + hit * 74 - load * 30, 0, -10 + wave(p, 2)] }, () => {
      k.ball([0, 0, 0.02], [0.13, 0.13, 0.13], plum)
      k.limb([0, -0.26, 0], [0, 0.42, 0], 0.08, 0.09, pestle)
      k.ball([0, 0.58, 0], [0.21, 0.27, 0.21], pestle)
      k.ring([0, 0.34, 0], 0.09, 0.045, plum)
    })
    const palm: V3 = [-0.58, 1.26 + bow + p.cast * 0.5, 0.62]
    k.limb([-0.34, 1.62, 0.06], palm, 0.15, 0.21, sleeve)
    k.ball([palm[0], palm[1] - 0.02, palm[2] + 0.14], [0.13, 0.1, 0.13], plum)
    k.at({ pos: [0, 2.28 + bow, 0.22], rot: [p.hurt * -8, 0, wave(p, 2, 0.1)], scale: 1.16 }, () => {
      k.soft(0.1, () => {
        k.limb([0, -0.46, -0.1], [0, -0.1, 0], 0.17, 0.2, lilac)
        k.ball([0, 0, 0], [0.42, 0.38, 0.38], elder)
        k.both(() => k.cone([0.26, -0.14, 0.02], [0.6, -0.3, 0.02], 0.14, lilac))
      })
      k.both(() => {
        k.at({ pos: [0.24, 0.26, -0.04], rot: [-8 - p.hurt * 10, -14, -16 - p.hurt * 8 + wave(p, 3, 0.3)] }, () => {
          k.plate([[-0.17, 0], [0.17, 0], [0.12, 0.4], [0.06, 0.78], [-0.06, 0.42]], 0.09, plum, { round: 0.04 })
          k.plate([[-0.08, 0.04], [0.09, 0.04], [0.04, 0.5]], 0.09, rosy, { pos: [0, 0.02, 0.06] })
        })
        k.eye([0.175, 0.02, 0.33], [0.42, 0, 1], [0.115, 0.125], { style: 'calm', iris: '#5fae2c' })
        k.ball([0.075, -0.16, 0.36], [0.1, 0.08, 0.09], muzzle)
      })
      k.ball([0, -0.09, 0.43], [0.055, 0.04, 0.04], rosy)
      k.cone([0, -0.26, 0.3], [0, -0.52, 0.4], 0.1, muzzle)
    })
    const tip: V3 = [0.98 + wave(p, 0.04), 0.24, -0.42]
    k.tube([[0.2, 0.3, -0.4], [0.5, 0.14, -0.66], [0.84, 0.12, -0.6], tip], 0.12, 0.09, lilac)
    bottle(k, tip, 0.72, wave(p, 5, 0.2) - 6, p.cast)
  },
}

const peatMoss = paint('#7f9c45', { grain: 0.16 })
const bog = paint('#85705a', { grain: 0.1 }, ([x, y, z]) => (y > 0.05 + Math.sin(Math.atan2(x, z) * 7) * 0.22 + Math.sin(Math.atan2(x, z) * 3) * 0.1 ? peatMoss : null))
const bogPlain = paint('#85705a', { grain: 0.1 })
const bulb = paint('#b57a6a', { gloss: 0.25 })
const mud = paint('#4d3a44', { grain: 0.1 })
const paunch = paint('#cdb88a', {}, ([x, y]) => (y < -0.45 + Math.sin(x * 9) * 0.08 ? mud : null))
const bogArm = paint('#85705a', { grain: 0.1 }, (u) => (u[1] > 0.7 + Math.sin(u[0] * 4) * 0.08 ? mud : null))
const reed = paint('#9cb552')
const reedDark = paint('#5f8a4a')
const cattail = paint('#7b4630', { grain: 0.1 })
const ivory = paint('#fbeec9', { gloss: 0.4 })
const frogSkin = paint('#ff9a2e', { gloss: 0.5 })
const frogSpot = paint('#6d2f8f')
const blister = paint('#a85fc4', { gloss: 0.5 })

const REEDS = [
  [-0.55, -0.3, 16, 0.95, true], [-0.28, -0.42, 8, 1.25, true], [0.05, -0.46, -4, 1.05, false], [0.34, -0.44, -12, 1.35, true],
  [-0.1, -0.2, 5, 0.75, false], [-0.42, -0.1, 22, 0.7, false], [0.62, -0.42, -24, 0.9, false],
] as const

// Pot-bellied ogre of bog and reeds with a frog for company
const bogre: Creature = {
  id: 'bogre', size: 0.98, head: { at: [0.1, 1.95, 0.55], r: 0.86 },
  build(k, p) {
    const heave = wave(p, 0.03)
    const [hit, load] = [p.strike, p.wind]
    k.soft(0.2, () => {
      k.ball([0, 0.98, 0.06], [0.84 + heave, 0.76, 0.74 + heave], bogPlain)
      k.ball([0, 1.62, -0.16], [0.86, 0.5, 0.54], bog)
      k.both(() => k.ball([0.76, 1.7, -0.06], [0.36, 0.36, 0.36], bog))
    })
    k.ball([0, 0.92, 0.28], [0.68 + heave, 0.62, 0.6 + heave], paunch)
    k.ball([0.02, 0.86, 0.89 + heave], [0.05, 0.07, 0.03], mud)
    k.both((side) => {
      k.limb([0.42, 0.5, 0.05], [0.48, 0.2, 0.12], 0.32, 0.28, mud)
      k.ball([0.5, 0.12, 0.28], [0.28, 0.14, 0.32], mud)
      const slam = side === 1 ? hit : 0
      const raise = side === 1 ? load : 0
      const wrist: V3 = [1.16 - slam * 0.35, 0.62 + slam * 0.3 + raise * 0.9 + wave(p, 0.03, side * 0.1), 0.42 + slam * 0.7 - raise * 0.1]
      k.soft(0.14, () => {
        k.tube([[0.82, 1.68, -0.04], [1.18, 1.16 + raise * 0.5 + slam * 0.2, 0.08 + slam * 0.3], wrist], 0.27, 0.24, bogArm)
        k.ball([wrist[0], wrist[1] - 0.12, wrist[2] + 0.06], [0.29, 0.25, 0.28], mud)
        for (const f of [-0.16, 0, 0.16]) k.ball([wrist[0] + f, wrist[1] - 0.3, wrist[2] + 0.2], [0.09, 0.13, 0.1], mud)
      })
    })
    const nod = heave * 0.6
    k.soft(0.12, () => {
      k.ball([0, 1.94 + nod, 0.4], [0.44, 0.38, 0.37], bogPlain)
      k.ball([0, 1.7 + nod, 0.56], [0.5, 0.24, 0.34], bogPlain)
      k.limb([-0.3, 2.06 + nod, 0.68], [0.3, 2.06 + nod, 0.68], 0.1, 0.1, bogPlain)
    })
    k.ball([0, 1.86 + nod, 0.84], [0.2, 0.15, 0.16], bulb)
    k.both(() => k.eye([0.22, 1.99 + nod, 0.75], [0.4, 0, 1], [0.12, 0.105], { style: 'calm', iris: '#ffb52e' }))
    k.tube([[-0.36, 1.66 + nod, 0.78], [0, 1.68 + nod, 0.9], [0.36, 1.66 + nod, 0.78]], 0.05, 0.05, mud)
    k.limb([0.3, 1.64 + nod, 0.82], [0.38, 1.8 + nod, 0.86], 0.09, 0.05, ivory)
    for (const [x, z, lean, tall, tail] of REEDS) {
      k.at({ pos: [x, 1.86, z], rot: [-10 - hit * 14 + load * 8, 0, lean + wave(p, 4, x)] }, () => {
        if (tail) {
          k.limb([0, 0, 0], [0, tall, 0], 0.045, 0.035, reedDark)
          k.limb([0, tall - 0.34, 0], [0, tall - 0.1, 0], 0.095, 0.095, cattail)
        } else k.plate([[-0.09, 0], [0.09, 0], [0.07, tall * 0.6], [0, tall], [-0.07, tall * 0.6]], 0.05, reed)
      })
    }
    for (const [x, z] of [[-0.3, 0.42], [-0.1, 0.5], [0.12, 0.5], [0.32, 0.42]] as const) k.plate([[-0.12, 0], [0.12, 0], [0.09, 0.22], [0.02, 0.36], [-0.06, 0.2]], 0.06, peatMoss, { pos: [x, 2.2 + nod, z], rot: [26, 0, -x * 80] })
    k.both((side) => {
      for (const [x, y, drop] of [[0.5, 1.5, 0.42], [0.74, 1.46, 0.3]] as const) {
        k.plate([[-0.08, 0], [0.08, 0], [0.05, -drop * 0.6], [0, -drop], [-0.05, -drop * 0.6]], 0.05, peatMoss, { pos: [x, y, 0.4 - x * 0.12], rot: [0, 30, wave(p, 4, side * 0.2)] })
      }
    })
    spots(k, [0, 1.62, -0.16], [0.86, 0.5, 0.54], blister, [[160, 6, 0.13], [200, 24, 0.1], [215, -8, 0.12]])
    k.at({ pos: [0.8, 2.02 + hit * 0.3 + p.hurt * 0.12, 0.04], rot: [0, 16, wave(p, 3)], scale: 1.1 }, () => {
      k.ball([0, 0.12, 0], [0.2, 0.15, 0.22], frogSkin)
      k.ball([0, 0.1, 0.17], [0.13 + p.cast * 0.06, 0.08 + p.cast * 0.06, 0.08 + p.cast * 0.05], ivory)
      spots(k, [0, 0.12, 0], [0.2, 0.15, 0.22], frogSpot, [[90, 30, 0.06], [150, 40, 0.07], [210, 34, 0.07], [270, 30, 0.06]])
      k.both(() => {
        k.ball([0.1, 0.27, 0.1], 0.08, frogSkin)
        k.eye([0.12, 0.28, 0.16], [0.5, 0.1, 1], [0.065, 0.065], { style: 'dot' })
        k.ball([0.19, 0.03, 0.08], [0.09, 0.05, 0.13], frogSkin)
      })
    })
  },
}

const lilyTip = paint('#8a4fc0')
const lily = paint('#2d2146', { gloss: 0.3 }, ([x, y]) => (y > 0.9 || Math.abs(x) < 0.02 ? lilyTip : null))
const lilyPad = paint('#2f5a4a', {}, ([x, , z]) => (Math.sin(Math.atan2(x, z) * 9) > 0.93 ? padVein : null))
const padVein = paint('#5f8f5c')
const toadWart = paint('#8f5fa3', { gloss: 0.3 })
const toad = paint('#5b6a4c', { grain: 0.1 }, ([x, y, z]) => (Math.sin(x * 6 + z * 4) * Math.sin(z * 6 - y * 4) > 0.55 ? toadDark : null))
const toadDark = paint('#41503f')
const toadPlain = paint('#5b6a4c', { grain: 0.1 })
const toadLip = paint('#a3a068')
const lamp = paint('#ffc14a', { glow: true })
const mote = paint('#ffe07a', { glow: true })
const sac = paint('#4b3266', { gloss: 0.4 })
const THROAT_LIGHTS = [
  [-52, -8, 0.06], [-40, -34, 0.045], [-30, 4, 0.05], [-22, -20, 0.08], [-8, -42, 0.055], [-4, -2, 0.055], [8, -22, 0.06],
  [20, -6, 0.085], [26, -40, 0.05], [38, -20, 0.055], [50, 0, 0.06], [54, -34, 0.07], [70, -14, 0.055], [84, -30, 0.045],
] as const
const PETAL: V2[] = [[-0.1, 0], [0.1, 0], [0.25, 0.4], [0.2, 0.7], [0, 1.02], [-0.2, 0.7], [-0.25, 0.4]]

// Vast toad mother under a black water lily
const murkmother: Creature = {
  id: 'murkmother', size: 1, head: { at: [0, 1.2, 0.95], r: 1.3 },
  build(k, p) {
    const breath = wave(p, 0.04)
    const [hit, load] = [p.strike, p.wind]
    k.soft(0.24, () => {
      k.ball([0, 0.92, -0.35], [1.32, 0.88, 1.15], toad)
      k.ball([0, 1.06, 0.62], [1.12, 0.66, 0.74], toad)
      k.both(() => {
        k.ball([0.62, 1.58, 0.92], [0.34, 0.32, 0.32], toadPlain)
        k.ball([1.18, 0.56, -0.7], [0.46, 0.54, 0.68], toad)
      })
    })
    const throat: V3 = [0.84 + breath + p.cast * 0.16 + load * 0.08, 0.46 + p.cast * 0.1, 0.46 + breath + p.cast * 0.22]
    k.ball([0, 0.64 + breath * 0.3, 0.98], throat, sac)
    spots(k, [0, 0.64 + breath * 0.3, 0.98], throat, mote, THROAT_LIGHTS.map(([heading, height, size], i): Spot => [heading, height, size * (0.8 + wave(p, 0.35, i * 0.37) + p.cast * 0.6)]))
    k.tube([[-1.02, 1.16, 0.86], [-0.6, 0.98, 1.22], [0, 0.94, 1.36], [0.6, 0.98, 1.22], [1.02, 1.16, 0.86]], 0.1, 0.1, toadLip)
    k.both((side) => {
      const slap = side === 1 ? hit : 0
      k.soft(0.14, () => {
        k.tube([[1.0, 0.86, 0.35], [1.36, 0.5 + slap * 0.4 + load * 0.1, 0.7 + slap * 0.2], [1.2 - slap * 0.2, 0.14 + slap * 0.4, 1.12 + slap * 0.4]], 0.3, 0.19, toadPlain)
        for (const [dx, dz] of [[-0.26, 0.22], [0, 0.32], [0.24, 0.2]] as const) k.limb([1.2 - slap * 0.2, 0.1 + slap * 0.4, 1.12 + slap * 0.4], [1.2 - slap * 0.2 + dx, 0.07 + slap * 0.46, 1.16 + slap * 0.4 + dz], 0.1, 0.09, toadPlain)
      })
      for (const [x, z] of [[1.34, 0.02], [1.56, -0.06], [1.72, -0.26]] as const) k.limb([1.3, 0.12, -0.4], [x, 0.08, z], 0.14, 0.09, toadPlain)
      k.eye([0.72, 1.62, 1.16], [0.5, 0.08, 1], [0.21, 0.2], { style: 'sleepy', iris: '#ffc14a', white: '#ffeeb0' })
      k.ball([0.16, 1.4, 1.26], [0.05, 0.04, 0.04], toadDark)
    })
    spots(k, [0, 0.92, -0.35], [1.36, 0.9, 1.18], toadWart, [[70, 10, 0.16], [92, 34, 0.13], [112, 6, 0.18], [138, 26, 0.15], [160, 2, 0.17], [186, 24, 0.15], [206, 0, 0.18], [232, 26, 0.14], [252, 6, 0.17], [280, 26, 0.14]])
    spots(k, [0, 1.06, 0.62], [1.14, 0.68, 0.76], toadWart, [[52, 30, 0.1], [70, 12, 0.13], [300, 24, 0.12]])
    k.at({ pos: [0, 1.72, -0.5], rot: [-6 + hit * 6, 0, wave(p, 1.5)] }, () => {
      k.ball([0, 0, 0], [1.25, 0.1, 1.15], lilyPad)
      const bloom = wave(p, 3, 0.2) + p.cast * 14 - load * 10
      for (const [count, lean, size, lift, from] of [[10, 66, 1.12, 0.06, 0], [8, 44, 1.02, 0.1, 20], [6, 20, 0.86, 0.14, 0]] as const) {
        around(count, (a) => k.at({ rot: [0, a, 0] }, () => k.plate(PETAL.map(([x, y]): V2 => [x * size * 1.15, y * size]), 0.07, lily, { pos: [0, lift, 0.16], rot: [lean + bloom, 0, 0], round: 0.03 })), from)
      }
      k.ball([0, 0.34, 0], [0.24, 0.2, 0.24], lamp)
    })
    const stalks = [
      [[-0.5, 1.7, -0.3], [-1.2, 2.5, 0.0], [-1.5, 2.75, 0.42], [-1.62, 2.5, 0.72]],
      [[0.5, 1.7, -0.3], [1.15, 2.55, -0.2], [1.55, 2.8, 0.1], [1.75, 2.55, 0.3]],
      [[-0.1, 1.8, -1.0], [-0.3, 3.0, -1.25], [-0.6, 3.55, -1.0], [-0.95, 3.4, -0.72]],
    ] as [V3, V3, V3, V3][]
    stalks.forEach((path, i) => {
      const drift = wave(p, 0.05, i * 0.3)
      const bent = path.map(([x, y, z], j): V3 => [x + drift * j * 0.5, y + p.cast * j * 0.03, z + hit * j * 0.05]) as [V3, V3, V3, V3]
      k.tube(bent, 0.085, 0.05, padVein)
      k.at({ pos: bent[3], rot: [hit * 24 - load * 14, 0, wave(p, 10, i * 0.3) + p.hurt * 20] }, () => {
        k.limb([0, 0, 0], [0, -0.18, 0], 0.03, 0.03, lily)
        k.cone([0, -0.26, 0], [0, -0.08, 0], 0.2, lily)
        k.ball([0, -0.46, 0], [0.2 + p.cast * 0.05, 0.24 + p.cast * 0.04, 0.2 + p.cast * 0.05], lamp)
        around(4, (h) => k.limb(spin(h, [0.2, -0.3, 0.2], [0, 0, 0]), spin(h, [0.13, -0.7, 0.13], [0, 0, 0]), 0.03, 0.03, lily), 45)
        k.ball([0, -0.72, 0], [0.13, 0.05, 0.13], lily)
      })
    })
    if (p.cast) for (const [x, y, z] of [[-0.9, 2.2, 0.9], [0.9, 2.1, 0.9], [0.2, 2.5, 0.6], [-1.6, 1.5, 0.6], [1.7, 1.6, 0.4]] as const) k.ball([x, y, z], 0.08, mote)
  },
}

export const VENOM: Creature[] = [nudibrat, nudibrute, nudibaron, tonicat, apothecat, bogre, murkmother]
