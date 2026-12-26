import type { V2, V3 } from '../../kit/math.ts'
import { beats, stride, toward } from '../../kit/poses.ts'
import { paint, smooth, tint, wave, type Creature, type Material, type Pose, type Rig } from '../../kit/rig.ts'

const TAU = Math.PI * 2
const count = (n: number) => Array.from({ length: n }, (_, i) => i)

const SKIN = '#ffc9b5'
const INK = '#2d2f6b'
const skin = paint(SKIN, { gloss: 0.2 })
const belly = paint('#fff0dc', { gloss: 0.15 })
const blush = paint('#ff8d8d')
const nib = paint('#f4bf4b', { gloss: 0.6 }, ([x, y]) => (y > 0.17 || (Math.abs(x) < 0.014 && y > 0.05) ? inkWet : null))
const inkWet = paint('#2d2f6b', { gloss: 0.6 })
const shaft = paint('#fff4e0')
const wax = paint('#fff6e3', { gloss: 0.3 })
const waxDrip = paint('#f3dcbc', { gloss: 0.3 })
const wick = paint('#4a3040')
const brass = paint('#e2a53c', { gloss: 0.5 })
const star = paint('#fffbe0', { glow: true })
const blanket = paint('#3d4a9c', { grain: 0.06 })
const hem = paint('#e9ecff')
const cover = paint('#a8434b', { gloss: 0.15 })
const paper = paint('#fff8e6', {}, ([, y]) => (Math.abs(((y * 3.2) % 1) - 0.5) < 0.17 ? printed : null))
const printed = paint('#b9a9a0')
const toast = paint('#d98f4a', { grain: 0.1 })
const gullet = paint('#8c2f4a')

const FLAMES = { warm: ['#ff8a2b', '#ffd34d', '#fffbe0'], pale: ['#9fc4ff', '#e4efff', '#ffffff'] } as const
type Fire = readonly [outer: Material, inner: Material, heart: Material]
const lit = (colors: readonly string[]) => colors.map((color) => paint(color, { glow: true })) as unknown as Fire
const [warmFire, paleFire] = [lit(FLAMES.warm), lit(FLAMES.pale)]

const face = paint(SKIN, { gloss: 0.2 }, ([x, y, z]) =>
  (z < 0.1 && (Math.hypot(Math.abs(x) - 0.42, y - 0.62, z + 0.5) < 0.16 || Math.hypot(x, y - 0.78, z + 0.42) < 0.13) ? blot : null))
const blot = paint('#6a5a9c')

// Feather below, writing end outside
const VANE: V2[] = [[0.02, 0.02], [0.13, 0.08], [0.09, 0.14], [0.19, 0.23], [0.12, 0.28], [0.2, 0.4], [0.11, 0.44], [0.15, 0.57], [0.02, 0.68], [-0.12, 0.58], [-0.08, 0.46], [-0.17, 0.42], [-0.09, 0.3], [-0.15, 0.24], [-0.07, 0.15], [-0.1, 0.08]]
const NIB: V2[] = [[-0.035, 0], [0.035, 0], [0.075, 0.09], [0.012, 0.25], [-0.012, 0.25], [-0.075, 0.09]]
const vane = paint('#ff7461', {}, ([x, y]) => (Math.abs(x) < 0.022 ? shaft : y > 0.47 + x * 0.4 ? vaneInk : y > 0.35 + x * 0.4 ? vaneDusk : null))
const vaneDusk = paint(tint('#ff7461', INK, 0.42))
const vaneInk = paint(INK)
const quill = (k: Rig, long: number) => k.at({ scale: long }, () => {
  k.plate(VANE, 0.05, vane, { round: 0.02 })
  k.limb([0, 0, 0], [0, 0.72, 0], 0.048, 0.034, shaft)
  k.plate(NIB, 0.07, nib, { pos: [0, 0.69, 0], round: 0.018 })
})
const GILLS = [[0.36, 0.2, 34, 0.96], [0.52, 0.04, 72, 1.02], [0.47, -0.15, 110, 0.84]] as const
const gills = (k: Rig, p: Pose) => {
  const lift = p.cast * 14 + p.joy * 12 + p.wind * 22 - p.strike * 8 - p.sad * 44 + p.hurt * 14 - p.sleep * 16 + p.special * 16
  k.both((side) => GILLS.forEach(([x, y, angle, long], i) => k.at({ pos: [x, y, -0.1 - i * 0.03], rot: [-14, 14, -angle + lift + wave(p, 4, i * 0.12 + side * 0.06)] }, () => quill(k, long))))
}

// Always burns upwards, however the candle is held
function flame(k: Rig, at: V3, size: number, sway: V2) {
  const [outer, inner, heart] = k.skin ? paleFire : warmFire
  if (size < 0.2) return
  k.at({ pos: at, scale: size }, () => {
    const tip: V3 = [sway[0], 0.44, sway[1]]
    const mid: V3 = [sway[0] * 0.2, 0.13, sway[1] * 0.2]
    k.soft(0.05, () => {
      k.ball([0, 0.08, 0], [0.13, 0.13, 0.13], outer)
      k.limb(mid, tip, 0.125, 0.012, outer)
    })
    k.both(() => {
      k.limb([0, 0.05, 0.1], [sway[0] * 0.4, 0.24, 0.07 + sway[1] * 0.4], 0.072, 0.02, inner)
      k.limb([0, 0.05, -0.1], [sway[0] * 0.4, 0.24, -0.07 + sway[1] * 0.4], 0.072, 0.02, inner)
    })
    k.ball([0, 0.06, 0.14], [0.04, 0.05, 0.04], heart)
    k.ball([0, 0.06, -0.14], [0.04, 0.05, 0.04], heart)
  })
}
const HALF = 0.56
interface Hold { at: V3; tilt: number; swing: number }
// Lies along x before it is tilted
function candle(k: Rig, p: Pose, { at, tilt, swing }: Hold, size: number, sway: V2) {
  const [a, b] = [(tilt * TAU) / 360, (swing * TAU) / 360]
  const along: V3 = [Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)]
  const end = (reach: number): V3 => [at[0] + along[0] * reach, at[1] + along[1] * reach, at[2] + along[2] * reach]
  k.limb(end(-HALF), end(HALF), 0.088, 0.088, wax)
  for (const side of [-1, 1]) {
    k.ball(end(HALF * side), 0.1, wax)
    const low = end(HALF * side * 0.86)
    for (const [z, long, back] of [[0.07, 0.18, 0], [-0.06, 0.13, 0.05], [0.04, 0.14, 0.13], [0.02, 0.1, 0.2]] as const) {
      const from = end(side * (HALF * 0.92 - back))
      k.limb([from[0], low[1] - 0.02, from[2] + z], [from[0], low[1] - long, from[2] + z], 0.034, 0.04, waxDrip)
    }
    const wickEnd = end((HALF + 0.12) * side)
    k.limb(end(HALF * side), [wickEnd[0], wickEnd[1] + 0.03, wickEnd[2]], 0.02, 0.018, wick)
    flame(k, [wickEnd[0], wickEnd[1] + 0.02, wickEnd[2]], size * (1 + wave(p, 0.09, side * 0.2 + 0.1)), [sway[0] + wave(p, 0.05, side * 0.25), sway[1]])
  }
  k.limb(end(-0.04), end(0.04), 0.112, 0.112, brass)
  return end
}

const pad = (k: Rig, at: V3, toes: V3[]) => {
  k.ball(at, 0.075, skin)
  for (const [x, y, z] of toes) k.limb(at, [at[0] + x, at[1] + y, at[2] + z], 0.04, 0.034, skin)
}
const arm = (k: Rig, shoulder: V3, hand: V3, bend: V3, toes: V3[]) => {
  const elbow = [0, 1, 2].map((i) => (shoulder[i]! + hand[i]!) / 2 + bend[i]!) as V3
  k.limb(shoulder, elbow, 0.085, 0.068, skin)
  k.limb(elbow, hand, 0.068, 0.056, skin)
  pad(k, hand, toes)
}
const CLOSED: V3[] = [[0.05, 0.05, 0.05], [0.06, 0, 0.06], [0.03, -0.05, 0.06]]
const POINTING: V3[] = [[0.02, 0.3, 0], [0.07, 0.02, 0.04], [0.05, -0.02, 0.06]]

const legs = (k: Rig, p: Pose, sink: number, sit: number) => k.both((side) => {
  const [swing, up] = stride(p, side === 1 ? 0 : 0.5)
  const hip: V3 = [0.17, 0.52 - sink, 0]
  const foot: V3 = [0.24 + sit * 0.1, 0.06 + up * 0.13 + p.joy * 0.03, 0.04 + swing * 0.2 + sit * 0.56 + (side === -1 ? p.strike * 0.2 - p.wind * 0.08 : -p.strike * 0.12)]
  const knee: V3 = [0.31 + sit * 0.05, 0.31 - sink * 0.35 + up * 0.1 + sit * 0.12, 0.15 + swing * 0.12 + sit * 0.18]
  k.limb(hip, knee, 0.135, 0.095, skin)
  k.limb(knee, foot, 0.09, 0.062, skin)
  for (const x of [-0.08, 0, 0.09]) k.limb(foot, [foot[0] + x, 0.045 + foot[1] - 0.06 + sit * 0.09, foot[2] + 0.16 - Math.abs(x) * 0.4], 0.055, 0.042, skin)
})

// Dipped in ink, like everything it owns
const tailSkin = [0, 0, 0, 0.2, 0.55, 0.85, 1].map((t) => paint(tint(SKIN, INK, t), { gloss: 0.2 }))
const finSkin = paint('#ff9c86', {}, ([x]) => (x > 1.0 ? finInk : x > 0.86 ? finDusk : null))
const finDusk = paint(tint('#ff9c86', INK, 0.45))
const finInk = paint(INK)
const tail = (k: Rig, p: Pose, sink: number, lie: number) => k.at({ pos: [0.02, 0.52 - sink, -0.12], rot: [0, 68 - p.wind * 14 + p.strike * 24, 0] }, () => {
  const rise = 1 + p.joy * 0.2 + p.cast * 0.16 - p.sad * 0.75 - lie * 0.85 - p.rest * 0.3
  const curl = wave(p, 0.06, 0.2) + p.walk * wave(p, 0.08)
  const spine: V2[] = [[0, 0], [0.26, -0.16 + lie * 0.08], [0.54, -0.2 + rise * 0.02 + lie * 0.04], [0.82, -0.12 + rise * 0.09], [1.02 + curl * 0.3, 0.02 + rise * 0.24], [1.1 + curl, 0.1 + rise * 0.48], [1.04 + curl * 1.6, 0.16 + rise * 0.74]].map(([x, y]) => [x!, Math.max(y!, 0.08 - 0.52 + sink)])
  const side = (sign: number): V2[] => spine.map(([x, y], i) => {
    const [a, b] = [spine[Math.max(0, i - 1)]!, spine[Math.min(spine.length - 1, i + 1)]!]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const wide = [0.02, 0.17, 0.24, 0.25, 0.23, 0.17, 0.02][i]! * sign
    return [x - ((b[1] - a[1]) / long) * wide, Math.max(y + ((b[0] - a[0]) / long) * wide, 0.03 - 0.52 + sink)]
  })
  k.plate(smooth([...side(1), ...side(-1).reverse()], 3), 0.035, finSkin, { round: 0.02 })
  count(6).forEach((i) => k.limb([...spine[i]!, 0], [...spine[i + 1]!, 0], [0.19, 0.165, 0.135, 0.11, 0.085, 0.06][i]!, [0.165, 0.135, 0.11, 0.085, 0.06, 0.03][i]!, tailSkin[i]!))
  if (k.skin) for (const [i, up, size] of [[1, 0.09, 0.05], [2, -0.06, 0.035], [3, 0.12, 0.045], [4, -0.04, 0.04], [5, 0.06, 0.03]] as const) {
    const [x, y] = spine[i]!
    for (const z of [-1, 1]) k.ball([x, y + up, z * (0.17 - i * 0.02)], [size, size, 0.03], star)
  }
})

const [WHITE, AMBER, DARK] = ['#fffdf4', '#e0762a', '#2a1838']
const wakefulEye = (k: Rig, at: V3, out: V3, look: V2) => k.eye(at, out, [0.19, 0.215], { style: 'round', iris: AMBER, white: WHITE, dark: DARK, look })
// Stays open while the other one sleeps
const lyingAwake = (k: Rig, [x, y, z]: V3, out: V3) => {
  k.eye([x, y, z], out, [0.17, 0.19], { style: 'hollow', iris: AMBER, dark: WHITE })
  k.eye([x, y + 0.02, z], out, [0.1, 0.12], { style: 'hollow', iris: DARK, dark: AMBER })
}

const smileAt = (low: number, bend: number): V3[] => count(9).map((i) => {
  const t = i / 4 - 1
  return [t * 0.27, low + Math.abs(t) ** 1.7 * bend, 0.34 + Math.sqrt(1 - (t * 0.56) ** 2) * 0.3]
})

function head(k: Rig, p: Pose, look: V2) {
  gills(k, p)
  k.soft(0.12, () => {
    k.ball([0, 0.04, 0.02], [0.56, 0.39, 0.45], face)
    k.ball([0, -0.1, 0.24], [0.43, 0.24, 0.32], skin)
  })
  k.ball([0, -0.2, 0.2], [0.4, 0.19, 0.31], belly)
  k.both((side) => {
    if (p.sleep && p.breath < 0 && side === 1) lyingAwake(k, [0.275, 0.13, 0.42], [0.5, 0.06, 1])
    else wakefulEye(k, [0.275, 0.13, 0.42], [0.5, 0.06, 1], [look[0] * side, look[1]])
    k.ball([0.42, -0.1, 0.33], [0.075, 0.045, 0.04], blush, [0, 50, 0])
  })
  const open = p.strike * 0.7 + p.cast * 0.6 + p.joy * 0.7 + (p.eat === 1 ? 0 : p.eat * 2.4)
  if (open > 0.2) {
    k.ball([0, -0.12, 0.5], [0.15 + open * 0.05, 0.05 + open * 0.075, 0.09], gullet)
    k.ball([0, -0.17 - open * 0.02, 0.55], [0.09, 0.035, 0.05], blush)
  } else k.line(smileAt(p.sad || p.hurt ? -0.14 : -0.21, p.sad || p.hurt ? -0.07 : 0.09), k.skin ? '#1c1f52' : '#8a3f52')
  k.both(() => k.line([[0.17, -0.055], [0.25, -0.085], [0.33, -0.075], [0.385, -0.03]].map(([x, y]): V3 => [x!, y!, 0.6 - x! * 0.42]), k.skin ? '#3a3f8f' : '#c07fae', [0.4, 0, 1], 2))
  k.wear([0, 0.04, 0.02], [0.56, 0.42, 0.45])
}

// Night over its shoulders. The stars are on the outside
const STARS: V3[] = [[-0.3, -0.2, 0.05], [0.26, -0.34, 0.04], [0.02, -0.5, 0.055], [-0.18, -0.72, 0.04], [0.3, -0.74, 0.05], [-0.4, -0.52, 0.035]]
const nightCape = (k: Rig, p: Pose, lie: number) => {
  const flare = 0.1 + p.strike * 0.16 + p.joy * 0.12 + p.cast * 0.14 + p.walk * 0.06 + wave(p, 0.02, 0.2)
  const long = 0.8 - p.rest * 0.2 - lie * 0.24
  const outline = smooth([[-0.2, 0.06], [0.2, 0.06], [0.36, -long * 0.45], [0.5 + flare, -long], [0.2, -long * 1.06], [-0.18, -long], [-0.5 - flare, -long * 1.04], [-0.36, -long * 0.45]], 3)
  k.at({ pos: [0, 1.17, -0.16], rot: [16 + flare * 60, 0, 0] }, () => {
    k.plate(outline, 0.05, blanket, { round: 0.03 })
    for (const [x, y, size] of STARS) if (y > -long + 0.05) k.ball([x, y, -0.05], [size, size, 0.03], star)
  })
  k.tube([[-0.2, 1.17, -0.12], [-0.23, 1.13, 0.1], [0, 1.03, 0.22], [0.23, 1.13, 0.1], [0.2, 1.17, -0.12]], 0.07, 0.07, blanket)
  k.at({ pos: [0.05, 1.0, 0.27], rot: [0, 0, 20] }, () => k.ball([0, 0, 0], [0.07, 0.07, 0.04], hem))
}

const book = (k: Rig, at: V3) => k.at({ pos: at, rot: [-52, 0, 0] }, () => k.both(() => k.at({ rot: [0, -20, 0] }, () => {
  k.box([0.16, 0, 0], [0.17, 0.2, 0.022], 0.01, cover)
  k.box([0.15, 0, 0.035], [0.145, 0.175, 0.018], 0.01, paper)
})))

const TWINKLE: V2[] = count(8).map((i) => [Math.sin((i / 8) * TAU) * (i % 2 ? 0.3 : 1), Math.cos((i / 8) * TAU) * (i % 2 ? 0.3 : 1)])
const flash = paint('#ffd34d', { glow: true })
const paleFlash = paint('#d8e6ff', { glow: true })
// Where both flames have just been
const sweep = (k: Rig, at: V3, radius: number, from: number, to: number, tilt: V3) => k.at({ pos: at, rot: tilt }, () => {
  const spot = (t: number, reach: number): V2 => {
    const angle = ((from + (to - from) * t) * TAU) / 360
    return [Math.cos(angle) * reach, Math.sin(angle) * reach]
  }
  k.plate([...count(9).map((i) => spot(i / 8, radius)), ...count(9).map((i) => spot(1 - i / 8, radius - 0.02 - 0.17 * (1 - i / 8)))], 0.03, k.skin ? paleFlash : flash, { round: 0.015 })
})

// Awake since for ever, and glad of the company
export const insomnolotl: Creature = {
  id: 'insomnolotl', size: 0.96, gait: 'drift', head: { at: [0, 1.6, 0.1], r: 0.86 }, life: { nod: 0 },
  build(k, p) {
    const [rising, idea] = beats(p)
    const lie = p.sleep
    const sit = p.rest
    const sink = sit * 0.34 + lie * 0.36 + p.sad * 0.05 + p.wind * 0.07 - p.joy * 0.04
    const size = Math.max(0.24, 1 + p.cast * 0.5 + p.strike * 0.36 + p.joy * 0.1 + rising * 0.2 + idea * 0.5 - p.sad * 0.5 - p.sleep * 0.5 - p.hurt * 0.3)
    const lunge = p.strike * 0.12 - p.wind * 0.06

    k.at({ pos: [lie * 0.1, 0, lie * -0.46] }, () => {
      legs(k, p, sink, sit - lie * 0.5)
      tail(k, p, sink, lie)
      k.at({ pos: [0, 0.5 - sink, 0], rot: [lie * 68 + sit * 4, 0, wave(p, 1.2)] }, () => k.at({ pos: [0, -0.5, lunge] }, () => {
        k.soft(0.12, () => {
          k.ball([0, 0.55, 0], [0.24, 0.24, 0.21], skin)
          k.ball([0, 0.92, 0.01], [0.21, 0.3, 0.18], skin)
          k.limb([0, 1.1, 0.02], [0, 1.34, 0.06], 0.14, 0.17, skin)
        })
        k.ball([0, 0.74, 0.07], [0.165, 0.34, 0.155], belly)
        if (k.skin) nightCape(k, p, lie)

        const holding = toward([0.1, 0.8, 0.46], [p.wind, [0.5, 0.78, 0.3]], [p.strike, [-0.16, 0.84, 0.62]], [p.cast, [0.1, 1.0, 0.5]], [p.hurt, [0.06, 0.64, 0.42]],
          [p.eat, [-0.04, 0.6, 0.42]], [p.joy, [0.08, 0.96, 0.5]], [p.sad, [0.06, 0.6, 0.38]], [sit, [-0.72, 0.84, 0.2]], [rising, [-0.1, 0.9, 0.5]], [idea, [-0.46, 0.74, 0.42]])
        const tilt = 172 - p.wind * 18 + p.strike * 12 + p.hurt * 24 + p.sad * 14 - p.joy * (18 + wave(p, 12)) + p.eat * 6 - rising * 16 - idea * 34 + p.walk * wave(p, 7) + wave(p, 3, 0.1)
        // Straight across the picture
        const swing = 34
        const trail: V2 = [p.strike * 0.3 - p.wind * 0.12 + p.hurt * 0.24 + p.walk * 0.1, -p.strike * 0.1 - p.walk * 0.1]
        const along = lie ? (reach: number): V3 => [reach * -2, 1.12, 0.34] : candle(k, p, { at: holding, tilt, swing }, size, trail)
        const grip = (reach: number): V3 => { const [x, y, z] = along(reach); return [x, y - 0.01, z + 0.07] }
        const [near, far] = [grip(-0.17), grip(0.17)]
        arm(k, [-0.19, 1.08, 0.04], far, [-0.09, -0.07, 0], CLOSED)

        const free = toward(near, [p.eat, [0.1, 1.14, 0.56]], [sit, [0.2, 0.72, 0.4]], [idea, [0.8, 1.34, 0.24]])
        arm(k, [0.19, 1.08, 0.04], free, [0.09, -0.06, 0], idea ? POINTING : CLOSED)
        if (p.eat) k.at({ pos: [0.06, 1.18, 0.62], rot: [0, 10, 24] }, () => {
          k.box([0, p.eat === 1 ? -0.03 : 0.02, 0], [0.12, p.eat === 1 ? 0.07 : 0.12, 0.03], 0.03, toast)
        })
        if (sit) book(k, [0.02, 0.62, 0.5])
        if (p.strike) sweep(k, [0, 0.84, 0.6], 0.82 + p.strike * 0.1, 160 - p.strike * 32, 186, [0, 34, 0])

        const bow = p.eat * 6 + p.sad * 20 + sit * 14 - p.joy * 10 - p.cast * 8 - idea * 12 + p.wind * 4 - lie * 58 + p.hurt * -8
        const gaze: V2 = idea ? [0.35, 0.8] : p.sad || sit ? [0, -0.7] : [0, 0]
        k.at({ pos: [0, 1.36, 0.04], rot: [bow, (p.wind * 16 - p.strike * 14) + idea * 10, wave(p, 2, 0.15) + rising * 8 - idea * 10] }, () => k.at({ pos: [0, 0.24, 0.06] }, () =>
          head(k, p, gaze)))
        if (idea) for (const [x, y, r] of [[0.92, 2.0, 0.17], [1.16, 1.72, 0.1], [0.62, 2.24, 0.1]] as const) k.plate(TWINKLE.map(([u, v]): V2 => [u * r, v * r]), 0.03, star, { pos: [x, y, 0.24], rot: [0, 34, 0], round: 0.015 })
      }))
      if (lie) candle(k, p, { at: [0.5, 0.14, 0.86], tilt: 180, swing: 34 }, size, [0, 0])
    })
  },
}
