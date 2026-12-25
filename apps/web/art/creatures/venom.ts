import { enliven } from '../kit/living.ts'
import { apply, invert, multiply, turn, type M34, type V2, type V3 } from '../kit/math.ts'
import { paint, Rig, tint, wave, type Creature, type Material, type Pose } from '../kit/rig.ts'

const TAU = Math.PI * 2
export const around = (count: number, build: (angle: number, index: number) => void, from = 0, sweep = 360) => {
  for (let i = 0; i < count; i++) build(from + (sweep * i) / count, i)
}
export const spin = (heading: number, reach: V3, center: V3): V3 => {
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

type Goal<T> = [strength: number, goal: T]
// Pulls a spot towards each active goal
export const toward = (home: V3, ...goals: Goal<V3>[]): V3 =>
  goals.reduce<V3>((spot, [strength, goal]) => [0, 1, 2].map((i) => spot[i]! + (goal[i]! - home[i]!) * strength) as V3, home)
export const along = (home: V3[], ...goals: Goal<V3[]>[]): V3[] =>
  home.map((point, i) => toward(point, ...goals.map(([strength, path]): Goal<V3> => [strength, path[i]!])))
export const tilted = (k: Rig, [x, y, z]: V3, rot: V3, build: () => void) => k.at({ pos: [x, y, z], rot }, () => k.at({ pos: [-x, -y, -z] }, build))
const slant = (degrees: number) => Math.sin((degrees / 360) * TAU)
// Tilts a head about its neck. Exact when nothing tilts
export const bowed = (k: Rig, neck: number, rot: V3, sink: number, build: () => void) =>
  k.at({ pos: [neck * slant(rot[2]), neck * slant(rot[0] / 2) ** 2 * 2 - sink, -neck * slant(rot[0])], rot }, build)
// Half way and at the height of its own move
export const beats = (p: Pose) => [p.special === 0.5 ? 1 : 0, p.special === 1 ? 1 : 0] as const
// Swing and lift of one foot
export const stride = (p: Pose, delay: number) => {
  const phase = (p.t + delay) * TAU
  return [Math.cos(phase) * p.walk, Math.max(0, -Math.sin(phase)) * p.walk] as const
}

const unbuilt = { height: 1, legs: new Set<number>(), middle: 0, fourLegged: false }
const probe = paint('#ffffff')
function kitNod(self: Creature, p: Pose): M34 {
  const rig = new Rig()
  rig.ball(self.head.at, 1, probe)
  const before = rig.prims[0]!.matrix
  enliven(rig, self, p, unbuilt)
  return multiply(rig.prims[0]!.matrix, invert(before))
}
// Cancels the kit nod, for bodies that bow in their own way
export const ownBow = (self: Creature): Creature => ({
  ...self,
  build(k, p) {
    self.build(k, p)
    if (!p.sleep && !p.eat && !p.sad && !p.joy) return
    const still = { ...p, walk: 0 }
    const undo = invert(kitNod(self, still))
    // The kit bends all that is worn, but only part of the rest
    const dressed = k.prims.some((prim) => prim.worn)
    const worn = !dressed
    const [prims, eyes, marks] = [
      k.prims.map((prim) => ({ matrix: multiply(undo, prim.matrix), worn: worn || prim.worn })),
      k.eyes.map((eye) => ({ at: apply(undo, eye.at), right: turn(undo, eye.right), up: turn(undo, eye.up), worn: worn || eye.worn })),
      k.marks.map((mark) => ({ points: mark.points.map((point) => apply(undo, point)), normal: turn(undo, mark.normal), worn: worn || mark.worn })),
    ]
    const tried = new Rig()
    tried.prims.push(...k.prims.map((prim, i) => ({ ...prim, ...prims[i] })))
    tried.eyes.push(...k.eyes.map((eye, i) => ({ ...eye, ...eyes[i] })))
    tried.marks.push(...k.marks.map((mark, i) => ({ ...mark, ...marks[i] })))
    enliven(tried, self, still, unbuilt)
    k.prims.forEach((prim, i) => { if (tried.prims[i]!.matrix !== prims[i]!.matrix) Object.assign(prim, prims[i]) })
    k.eyes.forEach((eye, i) => { if (tried.eyes[i]!.at !== eyes[i]!.at) Object.assign(eye, eyes[i]) })
    k.marks.forEach((mark, i) => { if (tried.marks[i]!.normal !== marks[i]!.normal) Object.assign(mark, marks[i]) })
  },
})

const sun = paint('#ffd23f')
const slug = paint('#8a55d6', { gloss: 0.25 })
const slugBelly = paint('#e9d3f2')
const hem = paint('#8a55d6', {}, ([, y]) => (y > 0.78 ? sun : null))
const gillRib = paint('#ffd9a0')
const gillPlume = paint('#ff6f4a', {}, ([x, y]) => (Math.abs(x) < 0.035 || y > 0.8 ? gillRib : null))
const feeler = paint('#ff6f4a', {}, ([, y]) => (Math.sin(y * 20) > 0.3 ? gillRib : null))
const tongue = paint('#e8416f')
const gullet = paint('#3a1c55')

// Lit for anyone who comes late
const lateLight = paint('#ff9430', { glow: true })
const lanternRib = paint('#e06a1c', { glow: true })
const lanternPaper = paint('#ff9430', { glow: true }, ([, y]) => (Math.abs(((y * 2.5 + 9) % 1) - 0.5) < 0.12 ? lanternRib : null))
const stallCap = paint('#a6e02e')
const stallCord = paint('#17142a')
export function stallLantern(k: Rig, pos: V3, size: number, sway: number) {
  k.at({ pos, rot: [0, 0, sway], scale: size }, () => {
    k.limb([0, 0, 0], [0, -0.1, 0], 0.03, 0.03, stallCord)
    k.limb([0, -0.12, 0], [0, -0.16, 0], 0.1, 0.13, stallCap)
    k.ball([0, -0.36, 0], [0.22, 0.2, 0.22], lanternPaper)
    k.ball([0, -0.56, 0], [0.11, 0.04, 0.11], stallCap)
    k.cone([0, -0.58, 0], [0, -0.76, 0], 0.05, stallCap)
  })
}
const lateHem = (cloth: string, from: number) => paint(cloth, {}, ([, y]) => (y > from ? lateLight : null))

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

const plumBite = paint('#ffc46b')
const plumSkin = paint('#7a2f5c', { gloss: 0.45 }, ([x, y, z]) => (Math.hypot(x + 0.1, y - 0.75, z - 0.55) < 0.62 ? plumBite : null))
const lateSlugHem = lateHem('#8a55d6', 0.74)
const PALE_LID = '#d6ee8e'
// Shut eyes still show on black
export const lids = (k: Rig, p: Pose) => (k.skin && p.blink ? { dark: PALE_LID } : {})
// Eyes shut tight before something awful
const squeezed = (k: Rig, y: number) => k.line([[0.12, y + 0.09, 0.9], [0.27, y, 0.89], [0.12, y - 0.07, 0.93]], k.skin ? PALE_LID : '#1b1330', [0.4, 0, 1], 2)

// Cheeky sea slug pup, tongue out and gills up
const nudibrat: Creature = ownBow({
  id: 'nudibrat', size: 0.82, gait: 'drift', head: { at: [0, 1.0, 0.65], r: 0.74 },
  build(k, p) {
    const [puffing, awful] = beats(p)
    const tail = wave(p, 0.1) * (1 + p.joy)
    const rear = p.strike * 0.12 + p.wind * 0.06 + wave(p, 0.02) - p.sleep * 0.34 - p.sad * 0.18 - p.rest * 0.16 - p.eat * 0.14 + p.joy * 0.22 + awful * 0.08 + p.walk * wave(p, 0.07, 0.2)
    const hump = 0.44 - p.walk * wave(p, 0.06, 0.2)
    const chewing = p.eat === 1
    const iris = k.skin ? '#ff9430' : '#e8416f'
    k.soft(0.18, () => {
      k.ball([0, 0.98 + rear, 0.5], [0.44, 0.38, 0.4], slug)
      k.ball([0, 0.86 + rear, 0.6], [0.48, 0.28, 0.36], slug)
      k.ball([0, 0.52, 0.16], [0.38, 0.42, 0.42], slug)
      k.ball([0, hump, -0.42], [0.42, 0.36, 0.56], slug)
      k.tube([[0, 0.3, -0.85], [tail * 0.5, 0.26, -1.2], [tail, 0.46, -1.5]], 0.24, 0.07, slug)
      if (puffing || chewing) k.both(() => k.ball([0.32, 0.8 + rear, 0.74], 0.2, slug))
    })
    k.wear([0, 0.98 + rear, 0.5], [0.44, 0.38, 0.4])
    k.ball([0, 0.5, 0.4], [0.3, 0.32, 0.24], slugBelly)
    ruffles(k, p.t, { inner: [0.3, 0.2, 0.62], outer: [0.62, 0.09, 0.98], center: [0, 0, -0.22], count: 26, ruffle: 0.06 + p.walk * 0.05, radius: 0.085 }, k.skin ? lateSlugHem : hem)
    spots(k, [0, hump, -0.42], [0.42, 0.36, 0.56], sun, [[70, 28, 0.13], [112, 40, 0.1], [140, 16, 0.12], [178, 42, 0.13], [218, 18, 0.12], [250, 40, 0.1], [290, 28, 0.13]])
    spots(k, [0, 0.98 + rear, 0.5], [0.44, 0.38, 0.4], sun, [[100, 30, 0.09], [150, 20, 0.12], [205, 34, 0.1], [260, 22, 0.09]])
    k.both((side) => {
      const flop = p.sad * 58 + p.sleep * 30 + awful * 44
      k.at({ pos: [0.2, 1.24 + rear, 0.46], rot: [-14 + wave(p, 6, side * 0.12) + p.wind * 18 - p.hurt * 30 + p.strike * 14 - p.sleep * 46 + puffing * 24, 0, -24 - flop] }, () => k.tube([[0, 0, 0], [0, 0.34, 0], [0.04, 0.62, 0.08]], 0.13, 0.05, feeler))
      if (puffing) squeezed(k, 1.03 + rear)
      else if (awful) k.eye([0.21, 1.03 + rear, 0.87], [0.45, 0.05, 1], [0.185, 0.2], { style: 'round', iris, look: [-side * 0.9, side * 0.7] })
      else if (side === 1 && p.t > 0.45 && p.t < 0.8 && !p.sleep) k.line([[0.1, 1.04 + rear, 0.92], [0.22, 0.98 + rear, 0.9], [0.34, 1.06 + rear, 0.82]], '#1b1330', [0.45, 0.05, 1], 2)
      else k.eye([0.21, 1.03 + rear, 0.87], [0.45, 0.05, 1], [0.155, 0.17], { style: p.sad || p.rest ? 'calm' : 'sly', iris, look: [0, p.sad * -0.6], ...lids(k, p) })
      const pull = toward([0.55, 0.76 + rear + wave(p, 0.04, side * 0.2), 0.78], [awful, [0.33, 0.78 + rear, 0.94]], [p.sad, [0.5, 0.6 + rear, 0.8]])
      k.limb([0.38 + awful * 0.12, 0.82 + rear, 0.76], pull, 0.075, 0.05, fistSkin)
    })
    bratMouth(k, p, rear)
    if (p.eat) k.ball([0.02, chewing ? 0.22 : 0.42, 1.24], 0.21, chewing ? plumSkin : plumWhole)
    gills(k, [0, 0.72 - p.sleep * 0.04, -0.46], [-10 - p.strike * 10 - p.sleep * 40 - p.sad * 26, 0, wave(p, 3)], 0.78 + p.cast * 0.14 + awful * 0.12,
      30 + wave(p, 7, 0.2) + p.cast * 26 - p.wind * 20 - p.hurt * 18 + p.joy * wave(p, 16) + awful * 34 - puffing * 22 - p.sleep * 18 - p.sad * 10, 7)
    if (k.skin) {
      k.tube([[tail, 0.44, -1.48], [tail, 0.86, -1.6], [tail, 1.12, -1.46], [tail * 1.2, 1.1, -1.28]], 0.05, 0.035, stallCord)
      stallLantern(k, [tail * 1.2, 1.1, -1.26], 0.86, wave(p, 10, 0.2))
    }
  },
})
const plumWhole = paint('#7a2f5c', { gloss: 0.45 })
function bratMouth(k: Rig, p: Pose, rear: number) {
  const [puffing, awful] = beats(p)
  if (awful) {
    k.ball([0, 0.78 + rear, 0.9], [0.33, 0.15, 0.1], gullet)
    return k.tube([[0, 0.76 + rear, 0.94], [0.02, 0.62 + rear, 1.2], [0.05, 0.36 + rear, 1.26], [0.1, 0.16 + rear, 1.2]], 0.14, 0.13, tongue)
  }
  if (puffing) return k.ball([0.02, 0.8 + rear, 0.99], [0.07, 0.06, 0.05], gullet)
  if (p.eat === 1) return k.line([[-0.14, 0.8 + rear, 0.97], [-0.05, 0.84 + rear, 0.98], [0.04, 0.8 + rear, 0.98], [0.13, 0.84 + rear, 0.96]], '#3a1c55')
  const frown = p.sad * 0.1
  k.line([[-0.2, 0.84 + rear - frown, 0.93], [-0.08, 0.77 + rear + frown * 0.3, 0.97], [0.1, 0.77 + rear + frown * 0.3, 0.97], [0.24, 0.88 + rear - frown * 1.4, 0.9]], '#3a1c55')
  const loll = p.sleep * 0.06 + p.joy * 0.06 + p.eat * 0.1
  if (!p.sad) k.ball([0.1, 0.71 + rear - p.strike * 0.05 - loll, 0.97 + p.strike * 0.12 + loll * 0.6], [0.09, 0.11 + p.strike * 0.04 + loll, 0.06], tongue)
}

const brute = paint('#6a3cb8', { gloss: 0.25 })
const bruteHem = paint('#6a3cb8', {}, ([, y]) => (y > 0.82 ? sun : null))
const lateBruteHem = lateHem('#6a3cb8', 0.8)
const fistSkin = paint('#ff6f4a', { gloss: 0.3 })
const lip = paint('#4b2690')
const bowlWood = paint('#a8683c', { grain: 0.1 })
const broth = paint('#ffd06a', { gloss: 0.4 })

// Heavy sea slug reared up in a boxer's guard
const nudibrute: Creature = {
  id: 'nudibrute', size: 0.93, gait: 'drift', head: { at: [0, 1.95, 0.5], r: 0.78 },
  build(k, p) {
    const [breathing, posing] = beats(p)
    const slump = p.sleep * 0.3 + p.sad * 0.16 + p.rest * 0.2
    const bob = wave(p, 0.04) - slump + posing * 0.06 + breathing * 0.04
    const [hit, load] = [p.strike, p.wind]
    const chest: V3 = [0, 1.42 - slump * 0.6, 0.06]
    const waist: V3 = [0, 0.85 - slump * 0.3, 0]
    const proud = breathing * 0.1 + posing * 0.05
    k.soft(0.2, () => {
      k.ball([0, 0.38, -0.2], [0.6, 0.36, 0.74], brute)
      k.tube([[0, 0.3, -0.8], [wave(p, 0.08), 0.24, -1.2], [wave(p, 0.14), 0.42, -1.5]], 0.28, 0.09, brute)
      k.ball(waist, [0.56, 0.5, 0.48], brute)
      k.ball(chest, [0.76 + proud, 0.48 + proud, 0.52 + proud * 0.6], brute)
      k.ball([0, 1.92 + bob, 0.34], [0.44, 0.36, 0.4], brute)
      k.ball([0, 1.72 + bob, 0.52], [0.46, 0.24, 0.32], brute)
    })
    k.wear([0, 1.93 + bob, 0.34], [0.44, 0.38, 0.4])
    k.soft(0.1, () => {
      k.ball([0, 1.3 - slump * 0.6, 0.36 + proud * 0.8], [0.46, 0.34, 0.26], slugBelly)
      k.ball([0, 0.86 - slump * 0.3, 0.28], [0.38, 0.38, 0.24], slugBelly)
    })
    const grin = (posing + p.joy) * 0.09
    k.tube([[-0.34, 1.6 + bob, 0.62], [0, 1.65 + bob, 0.76], [0.34, 1.6 + bob, 0.62]], 0.13, 0.13, lip)
    k.line([[-0.32, 1.7 + bob + grin, 0.74], [-0.12, 1.79 + bob - grin, 0.86], [0.12, 1.79 + bob - grin, 0.86], [0.32, 1.7 + bob + grin, 0.74]], '#1f0d3d')
    for (const y of [1.2, 0.98]) k.line([[-0.2, y - slump * 0.5, 0.6 + proud], [0, y - 0.03 - slump * 0.5, 0.62 + proud], [0.2, y - slump * 0.5, 0.6 + proud]], '#b48fcb')
    spots(k, chest, [0.76 + proud, 0.48 + proud, 0.52 + proud * 0.6], sun, [[88, 34, 0.12], [118, 6, 0.14], [150, -20, 0.12], [212, -16, 0.14], [240, 14, 0.13], [272, 34, 0.12]])
    spots(k, waist, [0.56, 0.5, 0.48], sun, [[88, 4, 0.12], [180, 8, 0.13]])
    spots(k, [0, 1.92 + bob, 0.34], [0.44, 0.36, 0.4], sun, [[108, 20, 0.09], [165, 40, 0.1], [250, 20, 0.09]])
    const twirl = p.cast * 0.12 + p.joy * 0.14 + posing * 0.12 + p.walk * wave(p, 0.05)
    ruffles(k, p.t, { inner: [0.5, 0.58 - slump * 0.3, 0.54], outer: [0.94 + twirl, 0.13 + p.cast * 0.14 + p.joy * 0.16 + posing * 0.22, 1.0 + twirl], center: [0, 0, -0.14], count: 22, ruffle: 0.09 + p.walk * 0.04, radius: 0.12 }, k.skin ? lateBruteHem : bruteHem)
    k.both((side) => {
      const jab = side === 1 ? hit : hit * -0.3
      const punch = Math.max(0, jab)
      const fist = toward([0.64 - punch * 0.3, 1.38 + bob * side + punch * 0.12, 0.82 + jab * 0.6 - load * (side === 1 ? 0.3 : 0.06)],
        [p.sleep, [0.56, 0.62, 0.8]], [p.rest, [0.78, 0.72, 0.66]], [p.sad, [0.74, 0.66, 0.6]], [p.eat, [0.34, 1.36, 0.98]],
        [p.joy, side === 1 ? [1.12, 1.94, 0.5] : [0.36, 1.16, 0.94]], [breathing, [0.7, 0.98, 0.44]], [posing, [1.0, 2.22, 0.16]])
      const elbow = toward([1.02 - punch * 0.34, 1.12, 0.36 + jab * 0.2],
        [p.sleep + p.sad + p.rest, [1.02, 0.94, 0.24]], [p.joy, side === 1 ? [1.24, 1.46, 0.3] : [1.0, 1.1, 0.5]], [breathing, [1.22, 1.36, -0.02]], [posing, [1.26, 1.6, 0.04]])
      k.soft(0.12, () => {
        k.tube([[0.64 + proud, 1.56 - slump * 0.6, 0.04], elbow, fist], 0.24, 0.17, brute)
        if (posing) k.ball([0.98, 1.8, 0.02], [0.24, 0.22, 0.24], brute)
      })
      k.ball(fist, [0.3, 0.29, 0.28], fistSkin)
      k.ball([fist[0] - 0.2, fist[1] + 0.16, fist[2] - 0.02], [0.12, 0.14, 0.13], fistSkin)
      if (posing) for (const [x, y, size] of [[0.32, 0.4, 0.07], [0.48, 0.12, 0.05], [0.02, 0.5, 0.05]] as const) k.ball([fist[0] + x, fist[1] + y, fist[2]], size, fistSkin)
      k.at({ pos: [0.3, 2.14 + bob, 0.26], rot: [-24 - p.hurt * 26 + wave(p, 3) - p.sleep * 34, 0, -36 - p.sad * 56 - p.sleep * 20 + posing * 12] }, () => k.tube([[0, 0, 0], [0, 0.32, 0], [-0.1, 0.6, 0.14]], 0.14, 0.05, feeler))
      k.limb([0.38, 1.66 + bob, 0.66], [0.6, 1.56 + bob, 0.7], 0.09, 0.06, feeler)
      k.eye([0.2, 1.96 + bob, 0.73], [0.5, 0, 1], [0.14, 0.13], { style: breathing ? 'sleepy' : p.sad || p.rest ? 'calm' : posing || p.joy ? 'sly' : 'angry', iris: '#ffb52e', look: [0, p.sad * -0.6], ...lids(k, p) })
    })
    if (p.eat) soupBowl(k, p.eat)
    gills(k, [0, 1.62 - slump, -0.36], [-30 - hit * 14 - p.sleep * 26, 0, wave(p, 3)], 0.92 + p.cast * 0.14 + posing * 0.1, 26 + wave(p, 6, 0.2) + p.cast * 28 - load * 16 + p.joy * 10 + posing * 26 - breathing * 16 - p.sleep * 16 - p.sad * 14, 8)
    if (k.skin) around(5, (h, i) => stallLantern(k, spin(h, [0.86, 0.8 - slump * 0.3, 0.9], [0, 0, -0.1]), 0.78, wave(p, 7, i * 0.17)), -50, 350)
  },
}
// The fight over the soup was worth it
const soupBowl = (k: Rig, eaten: number) => k.at({ pos: [0, 1.42 + eaten * 0.08, 1.16], rot: [-eaten * 34, 0, 0] }, () => {
  k.limb([0, -0.06, 0], [0, 0.08, 0], 0.17, 0.27, bowlWood)
  k.ball([0, 0.27, 0], [0.24, 0.05, 0.24], broth)
})

const baron = paint('#4a35a8', { gloss: 0.3 })
const lagoon = paint('#2fb5c0')
const cape = paint('#5b2f9e', {}, ([, y]) => (y > 0.9 ? sun : y > 0.8 ? capeDark : y > 0.62 ? lagoon : null))
const lateCape = paint('#5b2f9e', {}, ([, y]) => (y > 0.88 ? lateLight : y > 0.8 ? capeDark : y > 0.62 ? lagoon : null))
const capeDark = paint('#38207a')
// Pockets are on the inside
const shownLining = (outside: Material) => paint('#5b2f9e', {}, (u) => (u[2] > 0.1 && u[1] < 0.86 ? lagoon : outside.mark!(u)))
const collar = paint('#2fb5c0', {}, ([, y]) => (y > 0.8 ? sun : null))
const grandPlume = paint('#ff6f4a', {}, ([x, y]) => (Math.abs(x) < 0.03 || y > 0.86 ? gillRib : null))
const biscuit = paint('#e2a45a', { grain: 0.1 }, ([x, y]) => (Math.hypot(Math.abs(x) - 0.4, Math.abs(y) - 0.4) < 0.16 ? biscuitHole : null))
const biscuitHole = paint('#a8683c')

// Moustached sea slug lord in a ruffled cape
const nudibaron: Creature = ownBow({
  id: 'nudibaron', size: 1, gait: 'drift', head: { at: [0, 2.35, 0.35], r: 0.86 },
  build(k, p) {
    const [bowing, shaking] = beats(p)
    const sink = p.sleep * 0.2 + p.sad * 0.08 + p.rest * 0.12
    const bow = wave(p, 0.03) - sink
    const open = p.strike * 0.2 + p.cast * 0.28 + shaking * 0.74 + p.joy * 0.12
    const nod: V3 = [p.sleep * 16 + p.eat * 8 + p.sad * 20 - p.joy * 8 + bowing * 26 - shaking * 6, 0, p.sleep * 6]
    const withHead = (build: () => void) => tilted(k, [0, 1.9, 0.1], nod, build)
    k.at({ pos: [0, bowing * 0.02, 0], rot: [bowing * 8, 0, bowing * -4] }, () => {
      k.soft(0.16, () => {
        k.ball([0, 0.4, 0.1], [0.46, 0.42, 0.5], baron)
        k.ball([0, 1.05 - sink * 0.4, 0.08], [0.36, 0.56, 0.32], baron)
        k.ball([0, 1.62 - sink, 0.1], [0.4, 0.4, 0.32], baron)
        withHead(() => {
          k.limb([0, 1.8, 0.1], [0, 2.15 + bow, 0.16], 0.22, 0.2, baron)
          k.ball([0, 2.38 + bow, 0.24], [0.38, 0.38, 0.38], baron)
          k.ball([0, 2.22 + bow, 0.42], [0.3, 0.2, 0.26], baron)
        })
      })
      withHead(() => k.wear([0, 2.38 + bow, 0.24], 0.38))
      k.soft(0.1, () => {
        k.ball([0, 1.52 - sink, 0.3], [0.26, 0.36, 0.18], slugBelly)
        k.ball([0, 0.95 - sink * 0.5, 0.28], [0.26, 0.46, 0.18], slugBelly)
        k.ball([0, 0.4, 0.42], [0.34, 0.34, 0.24], slugBelly)
      })
      for (const y of [1.62, 1.34, 1.06]) k.ball([0, y - sink * 0.8, 0.48], 0.055, sun)
      const wrap = p.sleep
      const cloth = k.skin ? lateCape : cape
      ruffles(k, p.t, {
        inner: [0.36, 1.72 - sink, 0.3], outer: [1.0 + open + p.walk * wave(p, 0.05), 0.16 + open * 0.8, 0.98 + open * 0.5 + p.walk * 0.06], center: [0, 0, -0.02],
        count: 22, ruffle: 0.1 + shaking * 0.08, radius: 0.13 + shaking * 0.05, from: 62 - wrap * 44, sweep: 247 + wrap * 86,
      }, shaking ? shownLining(cloth) : cloth)
      if (shaking) pockets(k)
      ruffles(k, p.t, { inner: [0.32, 1.76 - sink, 0.28], outer: [0.66, 2.24 - sink * 1.1, 0.6], center: [0, 0, 0], count: 14, ruffle: 0.05, radius: 0.09, from: 74, sweep: 230 }, collar)
      k.both((side) => {
        const lash = side === 1 ? p.strike : 0
        const home: V3 = side === 1 ? [0.5 - lash * 0.1, 1.3 + lash * 0.35 + p.cast * 0.6, 0.62 + lash * 0.7] : [0.2, 1.24 + p.cast * 0.7, 0.62]
        const hand = toward(home, [p.sleep, [0.15, 1.04, 0.6]], [p.rest, [0.16, 1.02, 0.62]], [p.sad, [0.12, 1.0, 0.6]], [p.joy, side === 1 ? [0.74, 1.76, 0.7] : [0.66, 1.62, 0.7]],
          [p.eat, side === 1 ? [0.12, 1.9 + p.eat * 0.1, 0.84] : [0.2, 1.3, 0.62]], [bowing, side === 1 ? [0.02, 1.34, 0.6] : [1.02, 1.3, 0.5]], [shaking, [1.18, 1.74, 0.34]])
        const elbow = toward([0.62, 1.3 + lash * 0.2, 0.36 + lash * 0.3], [bowing * (side === 1 ? 0 : 1), [0.74, 1.4, 0.3]], [shaking, [0.8, 1.62, 0.26]], [p.joy, [0.72, 1.36, 0.42]])
        k.tube([[0.36, 1.66 - sink, 0.14], elbow, hand], 0.13, 0.08, baron)
        k.ball(hand, [0.13, 0.12, 0.13], fistSkin)
        if (p.eat && side === 1) k.ball([hand[0], hand[1] + 0.06, hand[2] + 0.12], [0.15 - p.eat * 0.04, 0.14 - p.eat * 0.03, 0.05], biscuit)
        withHead(() => {
          k.at({ pos: [0.22, 2.64 + bow, 0.2], rot: [-34 - p.hurt * 20 + wave(p, 4) - p.sleep * 24, 0, -30 - p.sad * 54] }, () => k.tube([[0, 0, 0], [0, 0.34, 0], [0.02, 0.62, -0.1], [0.06, 0.8, -0.28]], 0.11, 0.04, feeler))
          const curl = wave(p, 0.03, side * 0.1) + p.joy * 0.05 + shaking * 0.06
          const droop = p.sad * 0.34 + p.sleep * 0.2
          k.tube([[0.05, 2.2 + bow, 0.68], [0.28, 2.1 + bow, 0.7], [0.52, 2.14 + bow + curl - droop * 0.5, 0.62], [0.66, 2.3 + bow + curl - droop * 1.5, 0.54], [0.58, 2.42 + bow + curl - droop * 2, 0.52]], 0.1, 0.04, fistSkin)
          k.eye([0.19, 2.44 + bow, 0.58], [0.5, 0.05, 1], [0.12, 0.13], { style: bowing ? 'sleepy' : shaking ? 'sly' : 'calm', iris: k.skin ? '#ff9430' : '#2fb5c0', look: [0, p.sad * -0.5], ...lids(k, p) })
        })
      })
      withHead(() => {
        k.line([[-0.07, 2.08 + bow, 0.66], [0.07, 2.08 + bow, 0.66]], '#1d1245')
        k.at({ pos: [0, 2.62 + bow, -0.02], rot: [-16 + wave(p, 3) - p.strike * 14 - p.sleep * 52 - p.sad * 58 - p.joy * 26 - bowing * 36, 0, 0] }, () => {
          const fan = p.cast * 0.5 + shaking * 0.5 + p.joy * 0.35 - p.sleep * 0.5
          for (const [z, turn, size] of [[-38, 24, 0.8], [38, -24, 0.8], [-19, 12, 1.04], [19, -12, 1.04], [0, 0, 1.28]] as const) {
            k.at({ pos: [0, 0, Math.abs(z) * -0.003], rot: [-6 - p.cast * 10, turn, z * (1 + fan)], scale: size }, () => k.plate(FEATHER, 0.05, grandPlume))
          }
        })
      })
      if (k.skin) k.both((side) => stallLantern(k, [0.72, 2.08 - sink, 0.24], 0.7, wave(p, 8, side * 0.12) - 6))
    })
  },
})
// Biscuits, and something for the other side
function pockets(k: Rig) {
  for (const [heading, height, size] of [[112, 1.2, 0.13], [96, 0.86, 0.12], [262, 1.16, 0.13], [250, 0.84, 0.12], [282, 0.92, 0.11]] as const) {
    const out = 0.66 + (1.4 - height) * 0.8
    k.ball(spin(heading, [out, height, out * 0.8], [0, 0, 0]), [size, size, 0.05], biscuit, [20, heading + 180, 0])
  }
  for (const [x, y, z, size] of [[-1.5, 1.7, 0.6, 0.11], [-1.28, 2.1, 0.6, 0.08], [-0.92, 2.42, 0.6, 0.07], [1.02, 2.36, 0.5, 0.08], [1.36, 2.06, 0.5, 0.11], [1.62, 1.62, 0.4, 0.13]] as const) k.ball([x, y, z], size, sun)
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
const flatTonic = paint('#93e23e', { gloss: 0.4, contrast: 0.8 }, ([, y]) => (y > 0.1 ? glass : null))
const fizz = paint('#fff4f8', { glow: true })
const cordialSatin = paint('#e8486f', { gloss: 0.35 })
const LOOP: V2[] = [[0, 0.05], [0.16, 0.2], [0.34, 0.17], [0.38, -0.02], [0.28, -0.16], [0, -0.05]]
const satinBow = (k: Rig, pos: V3, size: number, sway: number) => k.at({ pos, rot: [0, 0, sway], scale: size }, () => {
  k.both(() => {
    k.plate(LOOP, 0.1, cordialSatin, { rot: [0, 22, 0], round: 0.04 })
    k.plate([[-0.02, 0], [0.12, 0], [0.26, -0.44], [0.15, -0.38], [0.06, -0.46]], 0.06, cordialSatin, { rot: [0, 0, 6], round: 0.03 })
  })
  k.ball([0, 0, 0.05], [0.09, 0.1, 0.08], cordialSatin)
})

interface Flask { rock?: number; corked?: boolean }
function bottle(k: Rig, p: Pose, pos: V3, size: number, { rock = 0, corked = true }: Flask) {
  const glow = p.cast + p.joy * 0.5 + p.special * 0.6
  k.at({ pos, rot: [0, 0, rock], scale: size }, () => {
    k.ball([0, 0.34, 0], [0.36 + glow * 0.04, 0.34 + glow * 0.04, 0.36 + glow * 0.04], p.sad ? flatTonic : flask)
    k.limb([0, 0.6, 0], [0, 0.86, 0], 0.13, 0.12, glass)
    k.ring([0, 0.88, 0], 0.12, 0.05, glass)
    if (corked) k.limb([0, 0.9, 0], [0, 1.04, 0], 0.1, 0.12, cork)
    k.ball([-0.13, 0.46, 0.27], [0.06, 0.08, 0.05], glass)
    if (!k.skin) return
    for (let i = 0; i < 7; i++) {
      const rise = (p.t + i / 7) % 1
      const turn = i * 1.9
      const out = Math.sqrt(1 - (rise * 1.3 - 0.8) ** 2) * 0.35
      k.ball([Math.sin(turn) * out, 0.08 + rise * 0.42, Math.cos(turn) * out], 0.03 + rise * 0.025, fizz)
    }
    satinBow(k, [0, 0.72, 0.14], 0.62, -rock * 0.5)
  })
}
// Straight up, and down on everybody
function fountain(k: Rig, [x, y, z]: V3) {
  k.limb([x, y, z], [x, y + 0.42, z], 0.08, 0.13, tonic)
  k.ball([x, y + 0.5, z], [0.24, 0.13, 0.24], tonic)
  around(6, (h) => {
    const at = (out: number, up: number) => spin(h, [out, up, out], [x, y, z])
    k.tube([at(0.12, 0.52), at(0.34, 0.56), at(0.5, 0.36), at(0.54, 0.12)], 0.075, 0.035, tonic)
    k.ball(at(0.56, -0.08), 0.045, tonic)
  }, 20)
  k.at({ pos: [x - 0.34, y + 0.78, z], rot: [0, 0, 38] }, () => k.limb([0, -0.07, 0], [0, 0.07, 0], 0.09, 0.11, cork))
}
const saucer = paint('#fbeec9', { gloss: 0.3 })

type Trail = V3[]
const TAILS: Record<'asleep' | 'afoot' | 'limp' | 'hugged', Trail> = {
  asleep: [[0.1, 0.2, -0.5], [0.45, 0.13, -0.6], [0.8, 0.13, -0.44], [0.98, 0.13, -0.1], [0.98, 0.13, 0.2], [0.9, 0.13, 0.44], [0.78, 0.14, 0.62]],
  afoot: [[0, 0.76, -0.78], [0.06, 0.8, -1.0], [0.14, 0.9, -1.16], [0.22, 1.04, -1.2], [0.28, 1.2, -1.16], [0.3, 1.32, -1.1], [0.3, 1.44, -1.04]],
  limp: [[0.1, 0.2, -0.45], [0.36, 0.13, -0.6], [0.62, 0.13, -0.62], [0.82, 0.13, -0.5], [0.94, 0.13, -0.32], [1.0, 0.13, -0.14], [1.0, 0.14, 0.02]],
  hugged: [[0.1, 0.2, -0.45], [0.46, 0.14, -0.5], [0.78, 0.2, -0.26], [0.88, 0.32, 0.12], [0.74, 0.42, 0.46], [0.44, 0.48, 0.66], [0.06, 0.5, 0.74]],
}

// Clever kitten with a corked bottle tail
const tonicat: Creature = ownBow({
  id: 'tonicat', size: 0.86, gait: 'drift', head: { at: [0, 1.38, 0.2], r: 0.76 },
  build(k, p) {
    const [shaking, popped] = beats(p)
    const { sleep, walk } = p
    const tilt = wave(p, 3) + p.hurt * 8 + p.sad * 6 + shaking * 10
    const swing = wave(p, 0.05, 0.2)
    const slouch = p.rest * 0.12 + p.sad * 0.08 + popped * 0.1 + p.eat * 0.12
    k.soft(0.14, () => {
      k.ball(toward([0, 0.42, -0.12], [sleep, [0, 0.32, -0.24]], [walk, [0, 0.72, -0.46]]), toward([0.44, 0.4, 0.44], [sleep, [0.52, 0.32, 0.5]], [walk, [0.33, 0.33, 0.42]]), lilac)
      k.ball(toward([0, 0.78 - slouch * 0.5, 0.08], [sleep, [0, 0.34, 0.2]], [walk, [0, 0.76, 0.1]]), toward([0.32, 0.38, 0.3], [sleep, [0.42, 0.3, 0.4]], [walk, [0.33, 0.34, 0.42]]), lilac)
      k.both(() => k.ball(toward([0.32, 0.28, -0.02], [sleep, [0.38, 0.24, -0.1]], [walk, [0.2, 0.58, -0.54]]), toward([0.2, 0.26, 0.34], [walk, [0.17, 0.27, 0.23]]), lilac))
    })
    k.ball(toward([0, 0.76 - slouch * 0.5, 0.24], [sleep, [0, 0.3, 0.36]], [walk, [0, 0.74, 0.34]]), [0.22, 0.32, 0.18], muzzle)
    k.both((side) => {
      const swipe = side === 1 ? p.strike : 0
      const [reachOn, lift] = stride(p, side === 1 ? 0 : 0.5)
      const clasp: V3 = [0.34, 0.74, 0.78 + wave(p, 0.04)]
      const foot = toward([0.18 + swipe * 0.1, 0.1 + swipe * 0.68, 0.48 + swipe * 0.42], [walk, [0.19, 0.1 + lift * 0.16, 0.3 + reachOn * 0.24]], [sleep, [0.2, 0.09, 0.66]],
        [shaking, clasp], [popped, [0.3, 0.98, 0.62]], [p.joy, [0.32, side === 1 ? 0.94 : 0.62, 0.56]])
      k.limb([0.17, 0.66 - sleep * 0.34 - slouch * 0.4, 0.24], toward([0.18 + swipe * 0.1, 0.18 + swipe * 0.62, 0.42 + swipe * 0.36], [walk, [0.19, 0.2 + lift * 0.14, 0.28 + reachOn * 0.2]], [sleep, [0.2, 0.14, 0.54]],
        [shaking, [clasp[0], clasp[1] - 0.02, 0.68]], [popped, [0.3, 0.88, 0.56]], [p.joy, [0.31, side === 1 ? 0.84 : 0.54, 0.5]]), 0.13, 0.11, lilac)
      k.ball(foot, [0.14, 0.1, 0.17], plum)
      const [reachBack, heave] = stride(p, side === 1 ? 0.5 : 0)
      const hind = toward([0.36, 0.08, 0.26], [walk, [0.2, 0.09 + heave * 0.16, -0.52 + reachBack * 0.24]], [sleep, [0.42, 0.08, 0.22]])
      if (walk) k.tube([[0.2, 0.52, -0.56], [0.2, 0.32 + heave * 0.1, -0.66 + reachBack * 0.12], [0.2, 0.16 + heave * 0.14, -0.56 + reachBack * 0.2]], 0.14, 0.1, lilac)
      k.ball(hind, [0.13, 0.08, 0.2], plum)
    })
    const brow = toward([0, 1.3 - slouch, 0.14], [sleep, [0, 0.58, 0.44]], [walk, [0, 1.16, 0.48]])
    k.at({ pos: brow, rot: [-p.wind * 8 + p.eat * 24 + p.sad * 16 + sleep * 10 - p.joy * 10 + popped * 8, 0, tilt + sleep * 8] }, () => catHead(k, p))
    if (k.skin) satinBow(k, toward([0, 0.92 - slouch * 0.7, 0.42], [sleep, [0, 0.3, 0.62]], [walk, [0, 0.84, 0.62]]), 0.7, tilt)
    if (p.eat) {
      const dish = 0.05 + p.eat * 0.1
      k.ball([0, dish, 0.84], [0.3, 0.06, 0.2], saucer)
      k.ball([0, dish + 0.12, 0.84], p.eat === 1 ? [0.13, 0.08, 0.12] : 0.15, plumSkin)
    }
    const home: Trail = [[0.1, 0.2, -0.45], [0.38, 0.13, -0.58], [0.66, 0.15, -0.6], [0.88, 0.28, -0.52], [0.99 + swing * 0.3, 0.48, -0.42], [0.99 + swing * 0.6, 0.7, -0.34],
      [0.92 + swing, 0.92 + p.strike * 0.2 - p.wind * 0.1, -0.3 + p.strike * 0.16]]
    const trail = along(home, [sleep, TAILS.asleep], [walk, TAILS.afoot], [p.sad, TAILS.limp], [shaking, TAILS.hugged])
    const tip = trail[6]!
    k.soft(0.08, () => k.tube(trail, 0.12, 0.09, lilac))
    k.ball([tip[0], tip[1] + 0.02, tip[2]], [0.15, 0.09, 0.15], plum)
    bottle(k, p, tip, 0.86, { rock: wave(p, 7, 0.2) * (1 - sleep) + p.strike * -24 + p.hurt * 18 + walk * wave(p, 6) + shaking * -26 + p.joy * wave(p, 12), corked: !popped })
    if (popped) fountain(k, [tip[0], tip[1] + 0.82, tip[2]])
    else if (p.cast) for (const [x, y, z] of [[1.0, 2.0, -0.2], [0.75, 2.2, -0.3], [1.15, 2.3, -0.3]] as const) k.ball([x, y, z], 0.07, tonic)
  },
})
function catHead(k: Rig, p: Pose) {
  const [shaking, popped] = beats(p)
  const flat = p.hurt * 26 + popped * 54 + p.sad * 24 + p.sleep * 12
  k.ball([0, 0, 0], [0.5, 0.42, 0.43], scholar)
  k.wear([0, 0, 0], [0.5, 0.42, 0.43])
  k.both((side) => {
    const flick = side === 1 ? wave(p, 4, 0.3) : 0
    k.at({ pos: [0.3, 0.28, -0.02], rot: [-6 - flat, -14, -18 - flick - popped * 26 - p.sad * 30] }, () => {
      k.plate([[-0.2, 0], [0.2, 0], [0.1, 0.34], [0.02, 0.5], [-0.08, 0.34]], 0.1, plum, { round: 0.04 })
      k.plate([[-0.1, 0.02], [0.1, 0.02], [0.02, 0.32]], 0.1, rosy, { pos: [0, 0.02, 0.06] })
    })
    k.eye([0.21, 0.03, 0.38], [0.42, 0.02, 1], [0.125 + popped * 0.02, 0.14 + popped * 0.02], { style: shaking ? 'sly' : p.sad || p.rest ? 'calm' : 'round', iris: k.skin ? '#c23a68' : '#5fae2c', look: [popped * 0.6, p.sad * -0.6 + popped * 0.5] })
    k.ball([0.08, -0.17, 0.4], [0.11, 0.08, 0.08], muzzle)
    k.line([[0.2, -0.16, 0.42], [0.52, -0.1 - p.sad * 0.1, 0.34]], '#fff4ea', [0.7, 0, 1])
  })
  k.ball([0, -0.1, 0.47], [0.06, 0.04, 0.04], rosy)
  if (popped || p.joy) k.ball([0, -0.25, 0.42], [0.08, 0.075, 0.05], gullet)
  else k.line([[-0.12, -0.17, 0.47], [-0.06, -0.22, 0.49], [0, -0.17, 0.5], [0.06, -0.22, 0.49], [0.12, -0.17, 0.47]], '#4a2a5c')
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
const silver = paint('#d5dceb', { gloss: 0.6 })
const teacup = paint('#fbf5ee', { gloss: 0.4 })
const bloomRose = paint('#f0567f')
const bloomPale = paint('#ffb3c6')
const roseLeaf = paint('#6fae6a')

const rose = (k: Rig, pos: V3, size: number, pale: boolean) => k.at({ pos, scale: size }, () => {
  const [outer, heart] = pale ? [bloomPale, bloomRose] : [bloomRose, bloomPale]
  around(5, (h) => k.ball(spin(h, [0.11, 0, 0.11], [0, 0, 0]), [0.1, 0.08, 0.1], outer))
  k.ball([0, 0.06, 0], [0.09, 0.07, 0.09], heart)
  k.ball([0.16, -0.05, 0.08], [0.1, 0.03, 0.06], roseLeaf, [0, -30, 0])
})
// For anyone who argues
const bigSpoon = (k: Rig, pos: V3, rot: V3, dose: number) => k.at({ pos, rot, scale: 1.3 }, () => {
  k.limb([0, -0.24, 0], [0, 0.56, 0], 0.045, 0.055, silver)
  k.ball([0, 0.84, 0], [0.25, 0.33, 0.11], silver)
  k.ball([0, 0.84, -0.07], [0.2, 0.27, 0.05 + dose * 0.05], tonic)
  if (dose === 1) for (const [x, y, z, size] of [[0.12, 1.1, 0.16, 0.055], [0.14, 1.08, 0.36, 0.04]] as const) k.ball([x, y, z], size, tonic)
})

// Robed cat with a vial rack and pestle
const apothecat: Creature = ownBow({
  id: 'apothecat', size: 0.96, gait: 'drift', head: { at: [0, 2.32, 0.25], r: 0.78 },
  build(k, p) {
    const [reaching, dosing] = beats(p)
    const bow = wave(p, 0.03)
    const [hit, load] = [p.strike, p.wind]
    const sink = p.sleep * 0.52 + p.rest * 0.26 + p.sad * 0.08
    const puddle = p.sleep * 0.24 + p.rest * 0.12
    const step = wave(p, 0.05) * p.walk
    k.soft(0.1, () => {
      around(12, (h) => k.limb(spin(h, [0.16, 1.62 - sink, 0.12], [0, 0, 0]), spin(h, [0.52 + puddle, 0.14, 0.5 + puddle], [step, 0, p.walk * -0.05]), 0.17, 0.12, robe))
      k.ball([0, 1.58 - sink, 0.02], [0.4, 0.28, 0.3], robePlain)
    })
    k.both((side) => {
      const [ahead, up] = stride(p, side === 1 ? 0 : 0.5)
      k.ball([0.18, 0.08 + up * 0.1, 0.5 + puddle + ahead * 0.12], [0.14, 0.08, 0.2], plum)
    })
    k.at({ pos: [0, -sink, 0] }, () => {
      k.tube([[-0.24, 1.78, 0.2], [-0.05, 1.4, 0.36], [0.16, 1.12, 0.38]], 0.07, 0.07, trim)
      k.tube([[0.24, 1.78, 0.2], [0.05, 1.4, 0.36], [-0.16, 1.12, 0.38]], 0.07, 0.07, trim)
      if (k.skin) k.at({ pos: [0, 1.4, 0.42], rot: [80, 0, 0] }, () => rose(k, [0, 0, 0], 1.1, true))
      else k.ball([0, 1.38, 0.4], [0.1, 0.1, 0.07], tonic)
      medicineRack(k, p)
      const grip = toward([0.84 - hit * 0.3, 1.42 + load * 0.4 - hit * 0.2 + bow, 0.5 + hit * 0.42 - load * 0.2], [p.sleep, [0.6, 1.24, 0.56]], [p.sad, [0.76, 1.1, 0.4]], [p.joy, [0.92, 1.72, 0.42]], [p.rest, [0.7, 1.24, 0.5]])
      k.limb([0.34, 1.62, 0.06], grip, 0.15, 0.22, sleeve)
      k.at({ pos: grip, rot: [14 + hit * 74 - load * 30 + p.sad * 146 + p.sleep * 40, 0, -10 + wave(p, 2) + p.walk * wave(p, 5) - p.sleep * 16 - dosing * 14] }, () => {
        k.ball([0, 0, 0.02], [0.13, 0.13, 0.13], plum)
        k.limb([0, -0.26, 0], [0, 0.42, 0], 0.08, 0.09, pestle)
        k.ball([0, 0.58, 0], [0.21, 0.27, 0.21], pestle)
        k.ring([0, 0.34, 0], 0.09, 0.045, plum)
      })
      const palm = toward([-0.58, 1.26 + bow + p.cast * 0.5, 0.62], [p.sleep, [-0.4, 1.16, 0.56]], [p.sad, [-0.6, 1.1, 0.46]], [p.joy, [-0.78, 1.72, 0.5]], [p.eat, [-0.22, 1.72 + p.eat * 0.06, 0.72]],
        [reaching, [-0.72, 1.44, 0.44]], [dosing, [-0.3, 1.54, 0.82]])
      k.limb([-0.34, 1.62, 0.06], palm, 0.15, 0.21, sleeve)
      const hand: V3 = [palm[0], palm[1] - 0.02, palm[2] + 0.14]
      k.ball(hand, [0.13, 0.1, 0.13], plum)
      if (p.eat) k.at({ pos: [hand[0] + 0.04, hand[1] + 0.12, hand[2] + 0.08], rot: [p.eat * -26, 0, 0] }, () => {
        k.limb([0, -0.05, 0], [0, 0.07, 0], 0.09, 0.13, teacup)
        k.ball([0, 0.17, 0], [0.11, 0.03, 0.11], plumSkin)
      })
      if (reaching) bigSpoon(k, hand, [-12, 0, 16], 0)
      if (dosing) bigSpoon(k, hand, [74, 2, 0], 1)
      const nod: V3 = [p.hurt * -8 + p.sleep * 20 + p.sad * 18 + p.eat * 10 - p.joy * 10 + dosing * 6, 0, wave(p, 2, 0.1) + p.sleep * 8 + reaching * 8]
      k.at({ pos: [0, 2.28 + bow, 0.22], rot: nod, scale: 1.16 }, () => doctorHead(k, p))
    })
    const tip = toward([0.98 + wave(p, 0.04), 0.24, -0.42], [p.walk, [0.9 + wave(p, 0.1), 0.34, -0.6]], [p.sleep, [0.98, 0.14, 0.2]])
    k.tube([[0.2, 0.3, -0.4], [0.5, 0.14, -0.66], toward([0.84, 0.12, -0.6], [p.sleep, [0.98, 0.12, -0.3]]), tip], 0.12, 0.09, lilac)
    bottle(k, p, tip, 0.72, { rock: wave(p, 5, 0.2) - 6 })
  },
})
const dimmed = vials.map(({ color }) => paint(tint(color, '#3a2a55', 0.45), { gloss: 0.4 }))
function medicineRack(k: Rig, p: Pose) {
  k.box([0, 1.46, -0.4], [1.12, 0.06, 0.19], 0.03, wood)
  k.box([0, 1.94, -0.4], [1.12, 0.05, 0.17], 0.03, wood)
  k.both(() => {
    k.box([1.08, 1.68, -0.4], [0.05, 0.34, 0.14], 0.03, wood)
    k.tube([[0.3, 1.76, 0.16], [0.36, 1.92, -0.1], [0.36, 1.94, -0.3]], 0.05, 0.05, wood)
  })
  const pop = p.cast + p.joy * 0.8
  ;(p.sleep || p.sad ? dimmed : vials).forEach((fill, i) => {
    const rattle = wave(p, 0.02 + p.walk * 0.03, i * 0.17)
    const x = (i - 2.5) * 0.36
    k.ball([x, 1.67, -0.4 + rattle], [0.15 + p.cast * 0.02, 0.16 + p.cast * 0.02, 0.15], fill)
    k.limb([x, 1.82, -0.4 + rattle], [x, 2.1 + rattle, -0.4], 0.075, 0.07, glass)
    k.ball([x, 2.16 + rattle + pop * 0.12, -0.4], [0.09, 0.08, 0.09], cork)
  })
  if (k.skin) for (const [x, y, z, i] of [[-1.1, 2.04, -0.36, 0], [-0.86, 2.0, -0.22, 1], [0.7, 2.0, -0.22, 0], [0.92, 2.02, -0.24, 1], [1.12, 2.02, -0.34, 0], [1.14, 1.8, -0.22, 1]] as const) rose(k, [x, y, z], 0.95, i === 1)
}
function doctorHead(k: Rig, p: Pose) {
  const [reaching, dosing] = beats(p)
  const droop = p.sad * 34 + p.sleep * 26
  k.soft(0.1, () => {
    k.limb([0, -0.46, -0.1], [0, -0.1, 0], 0.17, 0.2, lilac)
    k.ball([0, 0, 0], [0.42, 0.38, 0.38], elder)
    k.both(() => k.cone([0.26, -0.14, 0.02], [0.6, -0.3, 0.02], 0.14, lilac))
  })
  k.wear([0, 0, 0], [0.42, 0.38, 0.38])
  k.both(() => {
    k.at({ pos: [0.24, 0.26, -0.04], rot: [-8 - p.hurt * 10 - droop * 0.5, -14, -16 - p.hurt * 8 + wave(p, 3, 0.3) - droop] }, () => {
      k.plate([[-0.17, 0], [0.17, 0], [0.12, 0.4], [0.06, 0.78], [-0.06, 0.42]], 0.09, plum, { round: 0.04 })
      k.plate([[-0.08, 0.04], [0.09, 0.04], [0.04, 0.5]], 0.09, rosy, { pos: [0, 0.02, 0.06] })
    })
    k.eye([0.175, 0.02, 0.33], [0.42, 0, 1], [0.115, 0.125], { style: reaching ? 'sly' : 'calm', iris: k.skin ? '#c23a68' : '#5fae2c', look: [0, p.sad * -0.6] })
    k.ball([0.075, -0.16, 0.36], [0.1, 0.08, 0.09], muzzle)
  })
  k.ball([0, -0.09, 0.43], [0.055, 0.04, 0.04], rosy)
  k.cone([0, -0.26, 0.3], [0, -0.52, 0.4], 0.1, muzzle)
  if (dosing || p.joy) k.ball([0, -0.24, 0.4], [0.08, 0.075, 0.06], gullet)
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
const board = paint('#a5764c', { grain: 0.12 }, ([x, y]) => (Math.abs(y + Math.sin(x * 3) * 0.2) < 0.12 ? boardDark : null))
const boardDark = paint('#7c5236', { grain: 0.1 })
const irisYellow = paint('#ffd640', {}, ([x, y]) => (y < 0.12 || Math.abs(x) < 0.02 ? irisHeart : null))
const irisHeart = paint('#f08a24')

const REEDS = [
  [-0.55, -0.3, 16, 0.95, true], [-0.28, -0.42, 8, 1.25, true], [0.05, -0.46, -4, 1.05, false], [0.34, -0.44, -12, 1.35, true],
  [-0.1, -0.2, 5, 0.75, false], [-0.42, -0.1, 22, 0.7, false], [0.62, -0.42, -24, 0.9, false],
] as const
const IRIS_PETAL: V2[] = [[-0.05, 0], [0.05, 0], [0.13, 0.16], [0.09, 0.32], [0, 0.36], [-0.09, 0.32], [-0.13, 0.16]]
const waterIris = (k: Rig, high: number) => k.at({ pos: [0, high, 0], scale: 1.25 }, () => {
  k.ball([0, -0.04, 0], [0.07, 0.12, 0.07], reedDark)
  around(3, (h) => {
    k.at({ rot: [0, h + 60, 0] }, () => k.plate(IRIS_PETAL.map(([x, y]): V2 => [x * 0.8, y]), 0.05, irisYellow, { rot: [16, 0, 0], round: 0.02 }))
    k.at({ rot: [0, h, 0] }, () => k.plate(IRIS_PETAL, 0.05, irisYellow, { pos: [0, 0, 0.03], rot: [108, 0, 0], round: 0.02 }))
  })
})

interface Croak { pos: V3; rot: V3; scale: number; leap: number; sac: number }
// Does all of the talking
function frog(k: Rig, p: Pose, { pos, rot, scale, leap, sac }: Croak) {
  k.at({ pos, rot, scale }, () => {
    k.ball([0, 0.12, 0], [0.2, 0.15 + leap * 0.03, 0.22], frogSkin)
    k.ball([0, 0.1 - sac * 0.04, 0.17 + sac * 0.06], [0.13 + sac * 0.12 + p.cast * 0.06, 0.08 + sac * 0.12 + p.cast * 0.06, 0.08 + sac * 0.1 + p.cast * 0.05], ivory)
    spots(k, [0, 0.12, 0], [0.2, 0.15, 0.22], frogSpot, [[90, 30, 0.06], [150, 40, 0.07], [210, 34, 0.07], [270, 30, 0.06]])
    if (leap) k.ball([0, 0.2, 0.2], [0.13, 0.06, 0.05], gullet)
    k.both(() => {
      k.ball([0.1, 0.27, 0.1], 0.08, frogSkin)
      // On duty while the bog sleeps
      if (p.sleep) k.eye([0.12, 0.28, 0.17], [0.5, 0.1, 1], [0.075, 0.075], { style: 'hollow', iris: '#fff8e8' })
      else k.eye([0.12, 0.28, 0.16], [0.5, 0.1, 1], [0.065, 0.065], { style: 'dot' })
      if (leap) {
        k.tube([[0.16, 0.06, 0], [0.32, 0.12, 0.02], [0.44, 0.28, 0.04]], 0.055, 0.045, frogSkin)
        k.tube([[0.12, 0, -0.06], [0.26, -0.14, -0.04], [0.2, -0.36, -0.02]], 0.06, 0.04, frogSkin)
      } else k.ball([0.19, 0.03, 0.08], [0.09, 0.05, 0.13], frogSkin)
    })
  })
}

// Pot-bellied ogre of bog and reeds with a frog for company
const bogre: Creature = {
  id: 'bogre', size: 0.98, head: { at: [0.1, 1.95, 0.55], r: 0.86 },
  build(k, p) {
    const [listening, ashamed] = beats(p)
    const heave = wave(p, 0.03)
    const [hit, load] = [p.strike, p.wind]
    const sit = p.sleep + p.rest * 0.9
    const sink = sit * 0.34
    k.at({ pos: [0, -sink, 0] }, () => {
      k.soft(0.2, () => {
        k.ball([0, 0.98, 0.06], [0.84 + heave, 0.76, 0.74 + heave], bogPlain)
        k.ball([0, 1.62, -0.16], [0.86, 0.5, 0.54], bog)
        k.both(() => k.ball([0.76, 1.7, -0.06], [0.36, 0.36, 0.36], bog))
      })
      k.ball([0, 0.92, 0.28], [0.68 + heave, 0.62, 0.6 + heave], paunch)
      k.ball([0.02, 0.86, 0.89 + heave], [0.05, 0.07, 0.03], mud)
    })
    k.both((side) => {
      k.limb(toward([0.42, 0.5, 0.05], [sit, [0.46, 0.3, 0.3]]), toward([0.48, 0.2, 0.12], [sit, [0.6, 0.24, 0.84]]), 0.32, 0.28, mud)
      k.ball(toward([0.5, 0.12, 0.28], [sit, [0.64, 0.3, 1.0]]), toward([0.28, 0.14, 0.32], [sit, [0.26, 0.3, 0.16]]), mud)
      const slam = side === 1 ? hit : 0
      const raise = side === 1 ? load : 0
      const wrist = toward([1.16 - slam * 0.35, 0.62 + slam * 0.3 + raise * 0.9 + wave(p, 0.03, side * 0.1), 0.42 + slam * 0.7 - raise * 0.1],
        [p.sleep, [0.52, 1.0, 0.9]], [p.rest, [0.78, 0.78, 0.86]], [p.sad, [0.4, 0.92, 0.94]], [p.joy, [1.2, 2.06, 0.34]], [p.eat, [0.56, 1.42, 1.02]],
        [listening, side === 1 ? [0.5, 1.2, 0.98] : [1.12, 0.62, 0.46]], [ashamed, [0.25, 2.0, 1.04]])
      const elbow = toward([1.18, 1.16 + raise * 0.5 + slam * 0.2, 0.08 + slam * 0.3],
        [sit, [1.16, 1.1, 0.36]], [p.sad, [1.12, 1.08, 0.46]], [p.joy, [1.36, 1.56, 0.12]], [p.eat, [1.16, 1.12, 0.5]], [listening * (side === 1 ? 1 : 0), [1.16, 1.06, 0.5]], [ashamed, [1.02, 1.3, 0.76]])
      k.at({ pos: [0, -sink, 0] }, () => k.soft(0.14, () => {
        k.tube([[0.82, 1.68, -0.04], elbow, wrist], 0.27, 0.24, bogArm)
        k.ball([wrist[0], wrist[1] - 0.12, wrist[2] + 0.06], [0.29, 0.25, 0.28], mud)
        const curl = p.joy + ashamed ? -1 : 1
        for (const f of [-0.16, 0, 0.16]) k.ball([wrist[0] + f, wrist[1] - 0.12 - 0.18 * curl, wrist[2] + 0.2], [0.09, 0.13, 0.1], mud)
      }))
    })
    const nod = heave * 0.6
    k.at({ pos: [0, -sink, 0], rot: [ashamed * 8, 0, 0] }, () => {
      bogFace(k, p, nod)
      for (const [x, z, lean, tall, tail] of REEDS) {
        k.at({ pos: [x, 1.86, z], rot: [-10 - hit * 14 + load * 8 - p.sad * 16, 0, lean * (1 + p.sad * 1.6 + p.sleep * 0.8) + wave(p, 4 + p.joy * 8, x)] }, () => {
          const stalk = k.skin ? tall * 0.62 : tall
          if (tail) {
            k.limb([0, 0, 0], [0, stalk, 0], 0.045, 0.035, reedDark)
            if (k.skin) waterIris(k, stalk)
            else k.limb([0, tall - 0.34, 0], [0, tall - 0.1, 0], 0.095, 0.095, cattail)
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
      const bounce = p.joy * 0.32 + Math.abs(wave(p, 0.05)) * p.walk
      const shout: V3 = [0.5, 2.6, 0.52]
      frog(k, p, {
        pos: toward([0.8, 2.02 + hit * 0.3 + p.hurt * 0.12 + bounce, 0.04], [listening, [0.06, 2.3, 0.36]], [ashamed, shout]),
        rot: [0, 16 - (listening + ashamed) * 30, wave(p, 3) + p.sad * 14 + ashamed * -8], scale: 1.1 + listening * 0.2 + ashamed * 0.5, leap: p.joy + ashamed > 0.5 ? 1 : 0, sac: listening * 0.4 + ashamed,
      })
    })
  },
}
function bogFace(k: Rig, p: Pose, nod: number) {
  const chewing = p.eat === 1 ? 1 : 0
  k.soft(0.12, () => {
    k.ball([0, 1.94 + nod, 0.4], [0.44, 0.38, 0.37], bogPlain)
    k.ball([0, 1.7 + nod, 0.56], [0.5, 0.24, 0.34], bogPlain)
    k.limb([-0.3, 2.06 + nod, 0.68], [0.3, 2.06 + nod, 0.68], 0.1, 0.1, bogPlain)
    if (chewing) k.both(() => k.ball([0.42, 1.72, 0.62], 0.22, bogPlain))
  })
  k.wear([0, 1.96 + nod, 0.36], [0.46, 0.4, 0.4])
  k.ball([0, 1.86 + nod, 0.84], [0.2, 0.15, 0.16], bulb)
  const aside = p.special === 0.5 ? 0.8 : 0
  k.both(() => k.eye([0.22, 1.99 + nod, 0.75], [0.4, 0, 1], [0.12, 0.105], { style: p.sad ? 'sleepy' : 'calm', iris: '#ffb52e', look: [0, aside - p.sad * 0.6] }))
  k.tube([[-0.36, 1.66 + nod - p.sad * 0.05, 0.78], [0, 1.68 + nod - p.joy * 0.08, 0.9], [0.36, 1.66 + nod - p.sad * 0.05, 0.78]], 0.05, 0.05, mud)
  k.limb([0.3, 1.64 + nod, 0.82], [0.38, 1.8 + nod, 0.86], 0.09, 0.05, ivory)
  // The spare planks, again
  if (p.eat) k.box([0, 1.4 + p.eat * 0.12, 1.2], [0.94 - chewing * 0.3, 0.1, 0.05], 0.03, board, [0, 0, 6])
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
const toadTongue = paint('#c25a86', { gloss: 0.3 })
const toadMaw = paint('#2a1636')
const THROAT_LIGHTS = [
  [-52, -8, 0.06], [-40, -34, 0.045], [-30, 4, 0.05], [-22, -20, 0.08], [-8, -42, 0.055], [-4, -2, 0.055], [8, -22, 0.06],
  [20, -6, 0.085], [26, -40, 0.05], [38, -20, 0.055], [50, 0, 0.06], [54, -34, 0.07], [70, -14, 0.055], [84, -30, 0.045],
] as const
const PETAL: V2[] = [[-0.1, 0], [0.1, 0], [0.25, 0.4], [0.2, 0.7], [0, 1.02], [-0.2, 0.7], [-0.25, 0.4]]

const guestHood = paint('#6d5cb8')
const guestHem = paint('#c9b9f2')
const guestFace = paint('#f1e6f8')
const guestWing = paint('#8d7ccc', {}, ([x, y]) => (Math.hypot(x - 0.3, y + 0.05) < 0.1 ? mote : null))
// The Mopewing it once put back, a little damp
const guest = (k: Rig, pos: V3, flutter: number) => k.at({ pos, rot: [0, 14, 0], scale: 1.05 }, () => {
  k.both(() => k.plate([[0, 0.06], [0.36, 0.26], [0.52, 0.04], [0.38, -0.2], [0.08, -0.1]], 0.04, guestWing, { pos: [0.1, 0.16, -0.08], rot: [0, 18, flutter], round: 0.03 }))
  k.ball([0, 0.1, 0], [0.16, 0.16, 0.15], guestHem)
  k.ball([0, 0.32, 0.05], [0.19, 0.17, 0.16], guestFace)
  k.soft(0.06, () => {
    k.ball([0, 0.4, -0.04], [0.24, 0.21, 0.2], guestHood)
    k.tube([[0, 0.52, -0.08], [0.14, 0.64, -0.14], [0.3, 0.54, -0.16]], 0.12, 0.05, guestHood)
  })
  k.ball([0.34, 0.46, -0.16], 0.06, mote)
  k.both(() => k.eye([0.08, 0.32, 0.2], [0.2, 0, 1], [0.045, 0.06], { style: 'dot', dark: '#3a2a66' }))
})

// Vast toad mother under a black water lily
const murkmother: Creature = ownBow({
  id: 'murkmother', size: 1, gait: 'drift', head: { at: [0, 1.2, 0.95], r: 1.3 },
  build(k, p) {
    const [holding, open] = beats(p)
    const breath = wave(p, 0.04)
    const [hit, load] = [p.strike, p.wind]
    const low = p.sleep * 0.12 + p.sad * 0.08 + p.eat * 0.12
    const swell = p.cast + holding * 1.1 + (p.eat === 1 ? 0.6 : 0)
    k.soft(0.24, () => {
      k.ball([0, 0.92, -0.35], [1.32, 0.88, 1.15], toad)
      k.ball([0, 1.06 - low, 0.62], [1.12, 0.66, 0.74], toad)
      k.both(() => {
        k.ball([0.62, 1.58 - low * 1.4 + open * 0.1, 0.92 - open * 0.1], [0.34, 0.32, 0.32], toadPlain)
        k.ball([1.18, 0.56, -0.7], [0.46, 0.54, 0.68], toad)
      })
    })
    k.wear([0, 1.3 - low, 0.7], 0.8)
    const throat: V3 = [0.84 + breath + swell * 0.16 + load * 0.08, 0.46 + swell * 0.1 - low * 0.6, 0.46 + breath + swell * 0.22]
    const gorge: V3 = [0, 0.64 + breath * 0.3 - low * 0.4 - open * 0.12, 0.98]
    k.ball(gorge, throat, sac)
    spots(k, gorge, throat, mote, THROAT_LIGHTS.map(([heading, height, size], i): Spot => [heading, height, size * (0.8 + wave(p, 0.35, i * 0.37) + swell * 0.6 + open * 0.5 - p.sleep * 0.4 - p.sad * 0.4)]))
    const lipHigh = open * 0.36
    const frown = p.sad * 0.12
    const mouth: V3[] = [[-1.02, 1.16 - low - frown, 0.86], [-0.6, 0.98 - low + lipHigh * 0.8, 1.22], [0, 0.94 - low + frown + lipHigh, 1.36 - open * 0.04], [0.6, 0.98 - low + lipHigh * 0.8, 1.22], [1.02, 1.16 - low - frown, 0.86]]
    if (open) {
      k.ball([0, 1.0, 0.98], [0.94, 0.34, 0.42], toadMaw)
      k.tube([[-1.02, 1.12, 0.86], [-0.62, 0.78, 1.26], [0, 0.68, 1.42], [0.62, 0.78, 1.26], [1.02, 1.12, 0.86]], 0.1, 0.1, toadLip)
      k.ball([0, 0.76, 1.3], [0.52, 0.1, 0.42], toadTongue)
      guest(k, [0, 0.84, 1.42], wave(p, 14, 0.2))
    }
    k.tube(mouth, 0.1, 0.1, toadLip)
    if (p.eat && p.eat < 1) k.tube([[0.1, 0.9, 1.4], [0.1, 0.62, 1.66], [0.12, 0.34, 1.7]], 0.12, 0.09, toadTongue)
    k.both((side) => {
      const slap = side === 1 ? hit : 0
      const [step, lift] = stride(p, side === 1 ? 0 : 0.5)
      const [ahead, up] = [p.joy * 0.1 + step * 0.14, p.joy * (side === 1 ? 0.24 : 0) + lift * 0.2 + p.eat * 0.1]
      k.soft(0.14, () => {
        k.tube([[1.0, 0.86, 0.35], [1.36, 0.5 + slap * 0.4 + load * 0.1 + up, 0.7 + slap * 0.2], [1.2 - slap * 0.2, 0.14 + slap * 0.4 + up, 1.12 + slap * 0.4 + ahead]], 0.3, 0.19, toadPlain)
        for (const [dx, dz] of [[-0.26, 0.22], [0, 0.32], [0.24, 0.2]] as const) k.limb([1.2 - slap * 0.2, 0.1 + slap * 0.4 + up, 1.12 + slap * 0.4 + ahead], [1.2 - slap * 0.2 + dx, 0.07 + slap * 0.46 + up, 1.16 + slap * 0.4 + dz + ahead], 0.1, 0.09, toadPlain)
      })
      for (const [x, z] of [[1.34, 0.02], [1.56, -0.06], [1.72, -0.26]] as const) k.limb([1.3, 0.12, -0.4], [x, 0.08, z], 0.14, 0.09, toadPlain)
      k.eye([0.72, 1.62 - low * 1.4 + open * 0.1, 1.16 - open * 0.08], [0.5, 0.08, 1], [0.21, 0.2], { style: open ? 'round' : 'sleepy', iris: '#ffc14a', white: '#ffeeb0', look: [0, p.sad * -0.6 + open * -0.4] })
      k.ball([0.16, 1.4 - low, 1.26 - open * 0.04], [0.05, 0.04, 0.04], toadDark)
    })
    spots(k, [0, 0.92, -0.35], [1.36, 0.9, 1.18], toadWart, [[70, 10, 0.16], [92, 34, 0.13], [112, 6, 0.18], [138, 26, 0.15], [160, 2, 0.17], [186, 24, 0.15], [206, 0, 0.18], [232, 26, 0.14], [252, 6, 0.17], [280, 26, 0.14]])
    spots(k, [0, 1.06 - low, 0.62], [1.14, 0.68, 0.76], toadWart, [[52, 30, 0.1], [70, 12, 0.13], [300, 24, 0.12]])
    blackLily(k, p)
    lampStalks(k, p)
    if (p.cast || open) for (const [x, y, z] of [[-0.9, 2.2, 0.9], [0.9, 2.1, 0.9], [0.2, 2.5, 0.6], [-1.6, 1.5, 0.6], [1.7, 1.6, 0.4]] as const) k.ball([x, y, z], 0.08, mote)
  },
})
const blackLily = (k: Rig, p: Pose) => k.at({ pos: [0, 1.72, -0.5], rot: [-6 + p.strike * 6, 0, wave(p, 1.5)] }, () => {
  k.ball([0, 0, 0], [1.25, 0.1, 1.15], lilyPad)
  const [holding, open] = beats(p)
  const bloom = wave(p, 3, 0.2) + p.cast * 14 - p.wind * 10 - p.sleep * 40 - p.rest * 14 - holding * 42 + open * 16 + p.sad * 22 + p.joy * 8
  for (const [count, lean, size, lift, from] of [[10, 66, 1.12, 0.06, 0], [8, 44, 1.02, 0.1, 20], [6, 20, 0.86, 0.14, 0]] as const) {
    around(count, (a) => k.at({ rot: [0, a, 0] }, () => k.plate(PETAL.map(([x, y]): V2 => [x * size * 1.15, y * size]), 0.07, lily, { pos: [0, lift, 0.16], rot: [Math.max(lean + bloom, 6), 0, 0], round: 0.03 })), from)
  }
  k.ball([0, 0.34, 0], [0.24 + open * 0.08, 0.2 + open * 0.1, 0.24 + open * 0.08], lamp)
})
const STALKS = [
  [[-0.5, 1.7, -0.3], [-1.2, 2.5, 0.0], [-1.5, 2.75, 0.42], [-1.62, 2.5, 0.72]],
  [[0.5, 1.7, -0.3], [1.15, 2.55, -0.2], [1.55, 2.8, 0.1], [1.75, 2.55, 0.3]],
  [[-0.1, 1.8, -1.0], [-0.3, 3.0, -1.25], [-0.6, 3.55, -1.0], [-0.95, 3.4, -0.72]],
] as [V3, V3, V3, V3][]
// Three lamps that never go out
const lampStalks = (k: Rig, p: Pose) => STALKS.forEach((path, i) => {
  const drift = wave(p, 0.05 + p.walk * 0.05, i * 0.3)
  const droop = p.sleep * 0.16 + p.sad * 0.18 + p.rest * 0.04 + (p.eat && 0.18) + p.joy * 0.05
  const bent = path.map(([x, y, z], j): V3 => [x * (1 - droop * j * 0.4) + drift * j * 0.5, y + p.cast * j * 0.03 - droop * j, z + p.strike * j * 0.05]) as [V3, V3, V3, V3]
  k.tube(bent, 0.085, 0.05, padVein)
  k.at({ pos: bent[3], rot: [p.strike * 24 - p.wind * 14, 0, wave(p, 10, i * 0.3) + p.hurt * 20] }, () => {
    k.limb([0, 0, 0], [0, -0.18, 0], 0.03, 0.03, lily)
    k.cone([0, -0.26, 0], [0, -0.08, 0], 0.2, lily)
    k.ball([0, -0.46, 0], [0.2 + p.cast * 0.05, 0.24 + p.cast * 0.04, 0.2 + p.cast * 0.05], lamp)
    around(4, (h) => k.limb(spin(h, [0.2, -0.3, 0.2], [0, 0, 0]), spin(h, [0.13, -0.7, 0.13], [0, 0, 0]), 0.03, 0.03, lily), 45)
    k.ball([0, -0.72, 0], [0.13, 0.05, 0.13], lily)
  })
})

export const VENOM: Creature[] = [nudibrat, nudibrute, nudibaron, tonicat, apothecat, bogre, murkmother]
