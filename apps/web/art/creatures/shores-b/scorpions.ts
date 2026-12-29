import { cross, mix, sub, unit, type V2, type V3 } from '../../kit/math.ts'
import { along, beats, stride, toward } from '../../kit/poses.ts'
import { paint, smooth, wave, type Creature, type Material, type Pose, type Rig } from '../../kit/rig.ts'
import { count, most, note, sagging, share, TAU, TO_VIEWER, twinkle } from './tools.ts'

const lime = paint('#d3e052', { gloss: 0.25, shade: '#1f4a5c' })
const limePale = paint('#f3f3b4', { gloss: 0.15 })
const teal = paint('#2f6a72', { gloss: 0.25 })
const tealDeep = paint('#1f4653', { gloss: 0.2 })
const steel = paint('#c3d2e6', { gloss: 0.7, shade: '#3a4a8c' })
const rosewood = paint('#c0453f', { gloss: 0.45, shade: '#4a1548' })
const hollowWood = paint('#7a2438')
const cord = paint('#ffc857')
const maw = paint('#4a1836')
const tongue = paint('#ff8a86', { gloss: 0.3 })
const cheek = paint('#f49a7c')
const humming = paint('#fff0a0', { glow: true })
const song = paint('#7ff0d8', { glow: true })

const striped = (base: Material, stripe: Material) => paint(base.color, base.look, ([x]) => (share(x * 2.4 + 0.25) < 0.3 ? stripe : null))
const [linen, linenBlue, linenRose, linenGold] = [paint('#fffaf0'), paint('#7fb2ea'), paint('#ff8f86'), paint('#ffcf62')]
const peg = paint('#c98f58')
type Garment = 'shirt' | 'sock' | 'cloth'
const CUTS: Record<Garment, V2[]> = {
  shirt: [[-0.16, 0], [0.16, 0], [0.3, -0.06], [0.44, -0.26], [0.32, -0.34], [0.24, -0.24], [0.24, -0.66], [-0.24, -0.66], [-0.24, -0.24], [-0.32, -0.34], [-0.44, -0.26], [-0.3, -0.06]],
  sock: [[-0.1, 0], [0.1, 0], [0.1, -0.32], [0.32, -0.44], [0.32, -0.58], [0.02, -0.6], [-0.1, -0.5]],
  cloth: [[-0.24, 0], [0.24, 0], [0.25, -0.5], [-0.23, -0.54]],
}
interface Hung { at: V3; cut: Garment; look: Material; size?: number }
// Drying, and in no hurry
const washing = (k: Rig, p: Pose, hung: Hung[]) => hung.forEach(({ at, cut, look, size = 1 }, i) => k.at({ pos: at, rot: [0, TO_VIEWER, wave(p, 8, i * 0.21) + p.strike * 16 - p.hurt * 14], scale: size }, () => {
  k.plate(CUTS[cut], 0.05, look, { round: 0.02 })
  for (const x of [-0.08, 0.08]) k.box([x, 0.02, 0], [0.03, 0.09, 0.07], 0.01, peg)
}))
const SHIRT = striped(linen, linenBlue)
const SOCK = paint(linenRose.color, {}, ([, y]) => (y < -0.44 || y > -0.08 ? linen : null))
const CLOTH = paint(linenGold.color, {}, ([x, y]) => (share(x * 4) < 0.5 !== share(y * 4) < 0.5 ? linen : null))

// Sound that can be seen, on both sides of a prong
const hums = (k: Rig, wide: number, strength: number) => {
  for (const side of [-1, 1]) for (const ring of [0, 1]) {
    if (ring > strength) continue
    const reach = wide + 0.14 + ring * 0.15
    k.tube(count(6).map((i): V3 => {
      const angle = (i / 5 - 0.5) * 1.5
      return [side * Math.cos(angle) * reach, Math.sin(angle) * reach, 0]
    }), 0.03, 0.03, humming)
  }
}

const FORK = { wide: 0.23, tall: 0.86 }
function tuningFork(k: Rig, p: Pose, loud: number) {
  const { wide, tall } = FORK
  const shiver = Math.sin(p.t * TAU * 3) * 0.035 * (1 + loud)
  k.limb([0, -0.06, 0], [0, 0.26, 0], 0.075, 0.075, steel)
  const curve = count(7).map((i): V3 => {
    const angle = Math.PI + (i / 6) * Math.PI
    return [Math.cos(angle) * wide, 0.48 + Math.sin(angle) * wide, 0]
  })
  k.tube(curve, 0.075, 0.075, steel)
  for (const side of [-1, 1]) k.limb([side * wide, 0.48, 0], [side * (wide + shiver), tall + 0.12, 0], 0.08, 0.085, steel)
  if (!k.skin) return k.at({ pos: [0, tall - 0.12, 0] }, () => hums(k, wide, loud))
  k.tube(sagging([-wide, tall - 0.02, 0], [wide, tall - 0.02, 0], 0.06), 0.025, 0.025, linen)
  k.at({ rot: [0, -TO_VIEWER, 0] }, () => washing(k, p, [{ at: [0, tall - 0.08, 0.04], cut: 'sock', look: SOCK, size: 0.95 }]))
}

// A clothes peg does the same job, without the music
const PEG: V2[] = [[0.02, -0.32], [0.17, -0.32], [0.11, 0.02], [0.13, 0.34], [0.02, 0.36], [0.05, 0.16]]
const clothesPeg = (k: Rig, open: number) => k.at({ rot: [0, TO_VIEWER, 0], scale: 1.12 }, () => {
  for (const side of [-1, 1]) k.at({ rot: [0, 0, -side * open * 0.7] }, () => k.plate(PEG.map(([x, y]): V2 => [x * side * 1.15, y]), 0.13, rosewood, { round: 0.03 }))
  k.ring([0, 0, 0.02], 0.09, 0.04, tealDeep, [90, 0, 0])
})
// Two shells on a cord, open and shut
function castanet(k: Rig, open: number) {
  if (k.skin) return clothesPeg(k, open)
  k.at({ pos: [0, -0.22, 0] }, () => {
    for (const side of [-1, 1]) k.at({ rot: [0, 0, -side * open] }, () => {
      k.ball([side * 0.08, 0.27, 0], [0.1, 0.28, 0.29], rosewood)
      k.ball([side * 0.02, 0.29, 0], [0.06, 0.19, 0.2], hollowWood)
    })
    k.ball([0, 0.02, 0], [0.12, 0.07, 0.1], cord)
    k.tube([[0.04, 0, 0.05], [0.12, -0.12, 0.09], [0.08, -0.22, 0.08]], 0.03, 0.045, cord)
  })
}

const shellOf = (base: Material, edge: Material) => paint(base.color, base.look, ([, y, z]) => (z < -0.55 && y > -0.4 ? edge : null))
const limeShell = shellOf(lime, teal)
const singer = paint(lime.color, lime.look, ([x, y, z]) => (z > 0.1 && y < 0.02 - Math.abs(Math.abs(x) - 0.4) * 0.7 ? limePale : null))

const TAIL_UP: V3[] = [[0, 0.62, -0.74], [0, 0.88, -1.0], [0, 1.2, -1.08], [0, 1.5, -0.98], [0, 1.74, -0.76]]
const TAIL_DOWN: V3[] = [[0, 0.55, -0.76], [0, 0.5, -1.12], [0, 0.18, -1.2], [0, -0.04, -0.94], [0, -0.1, -0.6]]
const TAIL_ASLEEP: V3[] = [[0.06, 0.4, -0.76], [0.36, 0.34, -0.98], [0.72, 0.3, -0.86], [0.92, 0.28, -0.52], [0.94, 0.28, -0.14]]

function smallLegs(k: Rig, p: Pose, low: number, dangling: number) {
  k.both((side) => {
    for (const [i, z] of [0.32, -0.04, -0.4].entries()) {
      const [swing, lift] = stride(p, (i + (side === 1 ? 0 : 1)) / 2)
      const foot: V3 = [0.66 + low * 0.12, 0.06 + lift * 0.14 - low * 0.02, z * 1.3 + swing * 0.14]
      const knee: V3 = [0.6 + low * 0.08, 0.42 - low * 0.12 + lift * 0.1, z * 1.15 + swing * 0.06]
      k.tube([[0.34, 0.44 - low * 0.16, z], toward(knee, [dangling, [0.6, 0.3, z * 1.2]]), toward(foot, [dangling, [0.5, 0.04, z * 1.1]])], 0.08, 0.055, i % 2 ? tealDeep : teal)
    }
  })
}

// Small, round, and never quite in tune
const stingalong: Creature = {
  id: 'stingalong', size: 0.84, gait: 'drift', head: { at: [0, 0.66, 0.3], r: 0.74 }, life: { nod: 0 },
  build(k, p) {
    const [taps, stands] = beats(p)
    const lying = most(p.sleep, p.rest)
    const low = lying * 0.16 + p.wind * 0.1 + p.sad * 0.08 + taps * 0.08
    const bounce = Math.abs(wave(p, 0.035)) + p.joy * 0.1
    const loud = p.sleep ? -1 : p.cast + p.joy + stands > 0.5 ? 1 : p.sad ? -1 : 0
    k.at({ pos: [0, stands * 0.92, 0] }, () => {
      smallLegs(k, p, low, stands)
      const clap = Math.abs(wave(p, 26)) + p.wind * 24 - p.strike * 8 + p.cast * 16 + p.joy * 12 + stands * 14
      k.at({ pos: [0, bounce - low, p.strike * 0.12 - p.wind * 0.08], rot: [p.eat * 10 + p.sad * 6 - p.joy * 8 - p.cast * 8 - stands * 6, 0, wave(p, 2.5) + stands * 5] }, () => {
        for (const [z, r] of [[-0.62, 0.3], [-0.36, 0.38]] as const) k.ball([0, 0.56, z], [r, r * 0.86, r * 0.72], limeShell)
        k.ball([0, 0.56, 0.2], [0.55, 0.44, 0.48], singer)
        k.both(() => {
          k.eye([0.22, 0.66, 0.63], [0.36, 0.08, 1], [0.16, 0.19], { style: p.sad || p.rest ? 'calm' : 'bold', iris: '#e8843c', dark: '#1a1f3c', look: [0, p.sad * -0.6] })
          k.eye([0.4, 0.88, 0.42], [0.7, 0.5, 1], [0.05, 0.055], { style: 'dot', dark: '#1a1f3c' })
          k.ball([0.4, 0.46, 0.56], [0.09, 0.055, 0.05], cheek)
        })
        const sings = p.sleep ? 0.3 : p.sad ? 0 : p.eat ? 0.6 : 0.55 + Math.abs(wave(p, 0.45, 0.1)) + p.cast * 0.5 + p.joy * 0.4 + stands * 0.6
        if (sings) {
          k.ball([0, 0.4, 0.65], [0.1, 0.09 * sings, 0.05], maw)
          k.ball([0, 0.37 - sings * 0.02, 0.69], [0.055, 0.035 * sings, 0.03], tongue)
        } else k.line([[-0.08, 0.38, 0.68], [0, 0.42, 0.69], [0.08, 0.38, 0.68]], '#4a1836')
        k.both((side) => {
          const hand = toward([0.92, 0.62 + wave(p, 0.05, side * 0.14), 0.72], [p.wind, [0.96, 0.86, 0.6]], [p.strike, [0.44, 0.62, 1.18]], [p.cast, [0.9, 1.16, 0.56]], [p.hurt, [0.5, 0.86, 0.86]],
            [p.sleep, [0.6, 0.34, 0.82]], [p.eat, [0.3, 0.42, 0.98]], [p.joy, [0.9, 1.24, 0.5]], [p.sad, [0.66, 0.36, 0.8]], [p.rest, [0.76, 0.42, 0.74]], [taps, [0.62, 0.8, 0.8]], [stands, [0.96, 1.2, 0.4]])
          k.tube([[0.44, 0.54, 0.42], [hand[0] * 0.7 + 0.3, (hand[1] + 0.5) / 2, hand[2] * 0.6 + 0.18], hand], 0.085, 0.075, teal)
          k.at({ pos: hand, rot: [0, 0, -14] }, () => castanet(k, 5 + clap * (1 - lying)))
        })
        k.wear([0, 0.6, 0.2], [0.5, 0.42, 0.44])
        const sway = wave(p, 0.06, 0.15)
        const path = along(TAIL_UP, [p.sleep, TAIL_ASLEEP], [stands, TAIL_DOWN]).map(([x, y, z], i): V3 =>
          [x + (sway + p.hurt * 0.08) * i * (1 - stands), y - (p.sad * 0.14 + p.rest * 0.05) * i, z + (p.strike * 0.26 - p.wind * 0.08 - p.sad * 0.1) * i])
        path.forEach((point, i) => k.ball(point, 0.22 - i * 0.02, i % 2 ? teal : lime))
        const tip = path.at(-1)!
        const tilt = p.strike * 62 - p.wind * 18 + p.sleep * 76 - p.sad * 74 + stands * 172 + taps * 24 + wave(p, 4, 0.2)
        k.at({ pos: tip, rot: [0, stands ? TO_VIEWER : 0, 0] }, () => k.at({ rot: [tilt, p.sleep ? 0 : TO_VIEWER * (1 - stands), p.hurt * 16 - wave(p, 5, 0.1)] }, () => tuningFork(k, p, loud + taps)))
      })
    })
    if (!lying && !p.sad && !p.eat && !p.hurt && !p.wind) note(k, [-0.72 - p.t * 0.14, 1.36 + share(p.t + 0.4) * 0.34, 0.3], 0.3, wave(p, 14), song)
    if (p.cast || p.joy || stands) {
      note(k, [0.94, 1.96, 0.1], 0.36, -12, song)
      note(k, [-0.98, 2.0, 0.1], 0.28, 14, song)
    }
    if (p.strike > 0.8) twinkle(k, [0, 0.98, 1.44], 0.34, humming, 20)
  },
}

const iron = paint('#3e6f70', { gloss: 0.3, shade: '#1a1f4a' })
const ironPale = paint('#6aa39a', { gloss: 0.3, shade: '#1a2f5a' })
const timber = paint('#a56c4c', { grain: 0.06 }, ([, y]) => (Math.abs(share(y * 3) - 0.5) > 0.44 ? timberDark : null))
const timberDark = paint('#5c3a3a')
const glass = paint('#7feadb', { gloss: 0.7, shade: '#1f6a8c' })
const glassLit = paint('#d4fff2', { glow: true })
const copper = paint('#e0904c', { gloss: 0.4 })
const live = paint('#fff08a', { glow: true })
const lampGlow = paint('#ffd658', { glow: true })
const lampHeart = paint('#fffbe0', { glow: true })
const lampOut = paint('#a88f5a', { gloss: 0.5 })
const rivets = (base: Material, line: Material) => paint(base.color, base.look, ([x, y, z]) => {
  if (z < -0.5 && z > -0.72) return line
  return Math.abs(z - 0.1) < 0.12 && y > -0.2 && share((Math.atan2(x, y) / TAU) * 12) < 0.3 ? tealDeep : null
})
const toolSteel = paint('#d3e052', { gloss: 0.25, shade: '#1f4a5c' }, ([, y]) => (y > 0.4 ? steel : null))
const ironBand = rivets(iron, lime)
const paleBand = rivets(ironPale, lime)
const mask = paint(iron.color, iron.look, ([x, y, z]) => (z > 0.05 && y < 0.34 - Math.abs(Math.abs(x) - 0.36) * 0.9 ? lime : null))

// Rails and braces, always seen from the open side
function lattice(k: Rig, from: V3, to: V3, narrow: number, wide: number, side: number, look: Material) {
  const across = unit(cross(sub(to, from), [0.54 * side, 0.2, 0.8]))
  const rail = (t: number, way: number): V3 => [0, 1, 2].map((axis) => mix(from[axis]!, to[axis]!, t) + across[axis]! * way * mix(narrow, wide, t)) as V3
  for (const way of [-1, 1]) k.limb(rail(0, way), rail(1, way), 0.036, 0.042, look)
  const bays = 4
  for (const bay of count(bays)) {
    const way = bay % 2 ? 1 : -1
    k.limb(rail(bay / bays, way), rail((bay + 1) / bays, -way), 0.024, 0.024, look)
  }
  k.limb(rail(1, -1.25), rail(1, 1.25), 0.045, 0.045, tealDeep)
}

const insulator = (k: Rig, at: V3, rot: V3, size: number, lit: boolean) => k.at({ pos: at, rot, scale: size }, () => {
  const look = lit ? glassLit : glass
  k.ball([0, 0.06, 0], [0.15, 0.07, 0.15], look)
  k.ball([0, 0.16, 0], [0.12, 0.06, 0.12], look)
  k.ball([0, 0.25, 0], [0.075, 0.07, 0.075], look)
})
const wire = (k: Rig, from: V3, to: V3, drop: number, lit: boolean, bow = 0) =>
  k.tube(sagging(from, to, drop).map(([x, y, z], i): V3 => [x + bow * Math.sin((i / 5) * Math.PI), y, z]), 0.024, 0.024, lit ? live : copper)

// Six masts, wired from knee to knee
const ROWS = [0.52, -0.08, -0.66]
function mastLegs(k: Rig, p: Pose, low: number, lit: boolean) {
  k.both((side) => {
    const knees = ROWS.map((z, i): V3 => {
      const [swing, lift] = stride(p, (i + (side === 1 ? 0 : 1)) / 2)
      const raise = i ? 0 : p.strike * 0.12 + p.wind * 0.1
      const knee: V3 = [0.98 + low * 0.12, 1.34 - low * 0.5 + lift * 0.12 + raise, z * 1.5 + swing * 0.1]
      const foot: V3 = [1.3 + low * 0.14 + p.hurt * 0.06, 0.06 + lift * 0.22, z * 1.95 + swing * 0.24]
      k.limb([0.34, 0.94 - low, z * 0.72], knee, 0.09, 0.065, i % 2 ? iron : ironPale)
      lattice(k, knee, foot, 0.05, 0.15, side, i % 2 ? iron : ironPale)
      insulator(k, knee, [0, 0, -10], 0.95, lit)
      return [knee[0] + 0.03, knee[1] + 0.2, knee[2]]
    })
    knees.slice(1).forEach((knee, i) => wire(k, knees[i]!, knee, 0.16, lit))
    if (!k.skin) return
    const [front, middle, rear] = knees as [V3, V3, V3]
    washing(k, p, [
      { at: [mix(front[0], middle[0], 0.5), mix(front[1], middle[1], 0.5) - 0.14, mix(front[2], middle[2], 0.5)], cut: side > 0 ? 'shirt' : 'cloth', look: side > 0 ? SHIRT : CLOTH, size: 1.1 },
      { at: [mix(middle[0], rear[0], 0.5), mix(middle[1], rear[1], 0.5) - 0.14, mix(middle[2], rear[2], 0.5)], cut: side > 0 ? 'sock' : 'shirt', look: side > 0 ? SOCK : SHIRT, size: 1.1 },
    ])
  })
}

const MAST_TAIL: V3[] = [[0, 1.06, -0.78], [0, 1.44, -1.26], [0, 2.04, -1.5], [0, 2.64, -1.32], [0, 3.06, -0.84], [0, 3.18, -0.2]]
const MAST_STRIKE: V3[] = [[0, 1.06, -0.78], [0, 1.62, -1.06], [0, 2.24, -0.94], [0, 2.68, -0.46], [0, 2.74, 0.2], [0, 2.4, 0.78]]
const MAST_WOUND: V3[] = [[0, 1.06, -0.78], [0, 1.38, -1.3], [0, 1.94, -1.66], [0, 2.56, -1.66], [0, 3.04, -1.3], [0, 3.16, -0.72]]
const MAST_ASLEEP: V3[] = [[0, 1.0, -0.8], [0.2, 0.96, -1.3], [0.7, 1.0, -1.5], [1.24, 1.02, -1.3], [1.5, 1.02, -0.8], [1.52, 1.0, -0.24]]
const MAST_SAD: V3[] = [[0, 1.06, -0.78], [0, 1.3, -1.28], [0, 1.72, -1.6], [0, 2.02, -1.44], [0, 2.02, -0.98], [0, 1.8, -0.56]]

const tiltOf = (from: V3, to: V3) => (Math.atan2(to[2] - from[2], to[1] - from[1]) * 360) / TAU
function mastTail(k: Rig, path: V3[], lit: boolean) {
  const ends = path.map((point, i): [right: V3, left: V3] | null => {
    const before = path[i - 1]
    if (!before) return null
    k.limb(before, point, 0.082 - i * 0.005, 0.077 - i * 0.005, timber)
    const [half, tilt] = [0.66 - i * 0.06, tiltOf(before, path[i + 1] ?? point)]
    k.at({ pos: point, rot: [tilt, 0, 0] }, () => k.box([0, 0, 0], [half, 0.045, 0.045], 0.02, timberDark))
    // Glass stands on the outside of the bend
    const [out, back] = [Math.cos((tilt * TAU) / 360), Math.sin((tilt * TAU) / 360)]
    for (const side of [-1, 1]) insulator(k, [point[0] + side * (half - 0.06), point[1], point[2]], [tilt - 90, 0, 0], 0.8, lit)
    const tip = (side: number): V3 => [point[0] + side * (half - 0.06), point[1] + back * 0.2, point[2] - out * 0.2]
    return [tip(1), tip(-1)]
  })
  ends.forEach((pair, i) => {
    const next = ends[i + 1]
    if (pair && next) for (const side of [0, 1] as const) wire(k, pair[side], next[side], 0.1, lit, side ? 0.08 : -0.08)
  })
}

const swallowBlue = paint('#3a5bb0', { gloss: 0.2 })
const swallowBib = paint('#fff0dc')
const swallowThroat = paint('#e0633f')
// They always find a wire
const bird = (k: Rig, at: V3, turn: number, sings: boolean) => k.at({ pos: at, rot: [0, turn, 0], scale: 1.3 }, () => k.at({ rot: [sings ? -22 : -8, 0, 0] }, () => {
  k.ball([0, 0.13, 0.02], [0.12, 0.12, 0.17], swallowBib)
  k.ball([0, 0.17, -0.05], [0.13, 0.11, 0.19], swallowBlue)
  k.ball([0, 0.27, 0.12], 0.1, swallowBlue)
  k.ball([0, 0.22, 0.17], 0.07, swallowThroat)
  k.cone([0, 0.27, 0.2], [0, 0.27, 0.32], 0.04, tealDeep)
  k.both(() => k.limb([0.02, 0.13, -0.16], [0.1, 0.02, -0.5], 0.05, 0.02, swallowBlue))
}))

function hummingLamp(k: Rig, p: Pose, at: V3, swing: number, light: number) {
  const pulse = 1 + wave(p, 0.08) + light * 0.12
  k.at({ pos: at, rot: [swing, 0, wave(p, 5, 0.2) + p.hurt * 18] }, () => {
    k.limb([0, 0, 0], [0, -0.2, 0], 0.035, 0.035, copper)
    k.limb([0, -0.2, 0], [0, -0.3, 0], 0.1, 0.27, iron)
    k.ring([0, -0.34, 0], 0.29, 0.045, lime)
    k.ball([0, -0.42, 0], [0.2 * pulse, 0.24 * pulse, 0.2 * pulse], light < 0 ? lampOut : paint(lampGlow.color, lampGlow.look, ([x, y, z]) => (Math.hypot(x, y + 0.1) < 0.45 || z < -2 ? lampHeart : null)))
    k.cone([0, -0.62, 0], [0, -0.82, 0], 0.07, copper)
    if (light > 0) for (const [x, y, size] of [[0.42, -0.36, 0.13], [-0.42, -0.36, 0.13], [0, -0.9, 0.16]] as const) twinkle(k, [x, y, 0.1], size * light, live)
  })
}

// Pliers, held up where one can see them
const JAW: V2[] = smooth([[-0.02, -0.02], [0.14, 0.02], [0.3, 0.22], [0.33, 0.52], [0.06, 0.88], [0.15, 0.52], [0.1, 0.28], [-0.04, 0.14]], 3)
const pincer = (k: Rig, open: number, lit: boolean) => k.at({ rot: [0, TO_VIEWER * 0.6, 0], scale: 1.12 }, () => {
  k.ring([0, -0.16, 0], 0.13, 0.05, tealDeep)
  k.ball([0, 0.02, 0], [0.23, 0.2, 0.17], lime)
  k.at({ pos: [0.06, 0.12, 0], rot: [0, 0, -open] }, () => k.plate(JAW, 0.13, toolSteel, { round: 0.04 }))
  k.at({ pos: [-0.06, 0.12, 0], rot: [0, 0, open] }, () => k.plate(JAW.map(([x, y]): V2 => [-x * 0.9, y * 0.86]), 0.13, toolSteel, { round: 0.04 }))
  k.ball([0, 0.1, 0.16], [0.08, 0.08, 0.06], lit ? glassLit : glass)
})

// A line of telegraph masts that got up and went for a walk
const scorpylon: Creature = {
  id: 'scorpylon', size: 1, gait: 'drift', head: { at: [0, 1.06, 0.4], r: 0.84 }, life: { nod: 0 },
  build(k, p) {
    const lying = most(p.sleep, p.rest)
    const low = lying * 0.46 + p.wind * 0.12 + p.sad * 0.12 + p.eat * 0.1 - p.joy * 0.08
    const [settles, chorus] = beats(p)
    const lit = p.cast > 0 || p.strike > 0.8
    mastLegs(k, p, low, lit)
    k.at({ pos: [0, -low + wave(p, 0.02), p.strike * 0.14 - p.wind * 0.1] }, () => {
      k.ball([0, 1.0, -0.68], [0.28, 0.23, 0.22], ironBand)
      k.ball([0, 1.0, -0.42], [0.38, 0.29, 0.26], paleBand)
      k.ball([0, 1.0, -0.1], [0.46, 0.33, 0.3], ironBand)
      k.at({ pos: [0, 1.02, 0.32], rot: [p.eat * 14 + p.sad * 10 - p.joy * 10 - p.cast * 8 + p.sleep * 8, p.view === 'front' ? 10 : 0, p.rest * 6], scale: 1.18 }, () => {
        k.ball([0, 0, 0], [0.52, 0.36, 0.46], mask)
        k.both(() => {
          k.eye([0.2, 0.08, 0.42], [0.36, 0.08, 1], [0.15, 0.175], { style: p.sad || p.rest ? 'calm' : p.strike || p.wind ? 'angry' : 'bold', iris: '#e8843c', dark: '#141a34', look: [0, p.sad * -0.6 + p.cast * 0.4] })
          k.ball([0.36, 0.25, 0.22], 0.075, lit ? live : lampGlow)
          k.cone([0.1, -0.2, 0.42], [0.05, -0.32, 0.5], 0.06, ironPale)
        })
        const sings = p.sleep || p.sad || p.wind ? 0 : 0.5 + Math.abs(wave(p, 0.5, 0.1)) + p.cast * 0.6 + p.joy * 0.4 + chorus * 0.7
        if (sings) k.ball([0, -0.12, 0.44], [0.12, 0.07 * sings, 0.05], maw)
        else k.line([[-0.1, -0.12, 0.45], [0, -0.09 - p.sad * 0.02, 0.47], [0.1, -0.12, 0.45]], '#1a1f3c')
        k.wear([0, 0.04, 0], [0.5, 0.38, 0.45])
      })
      k.both((side) => {
        const hand = toward([1.2, 0.8 + wave(p, 0.05, side * 0.14), 1.3], [p.wind, [1.1, 1.3, 0.86]], [p.strike, [0.6, 0.86, 1.44]], [p.cast, [1.04, 1.5, 0.86]], [p.hurt, [0.7, 1.3, 1.0]],
          [p.sleep, [0.8, 0.72, 1.06]], [p.eat, [0.34, 0.74, 1.1]], [p.joy, [1.04, 1.56, 0.8]], [p.sad, [0.84, 0.72, 1.1]], [p.rest, [0.9, 0.74, 1.04]])
        // The near claw keeps clear of the face
        if (side > 0) [0.3, 0.06, -0.5].forEach((shift, axis) => { hand[axis]! += shift * (1 - most(p.strike, p.eat, p.sleep * 0.5)) })
        const elbow: V3 = [hand[0] * 0.6 + 0.4, (hand[1] + 0.86) / 2 - 0.04, hand[2] * 0.6 + 0.16]
        k.limb([0.4, 0.92, 0.42], elbow, 0.1, 0.075, iron)
        k.limb(elbow, hand, 0.075, 0.085, ironPale)
        k.at({ pos: hand, rot: [26 - p.cast * 26 - p.joy * 26 + p.sleep * 50 + p.sad * 50 + p.strike * 56 + p.eat * 40, 0, -14 + p.eat * 50] }, () => pincer(k, 13 + wave(p, 9, side * 0.1) + p.wind * 16 + p.cast * 12 - p.strike * 13 - p.sleep * 10, lit))
      })
      const path = along(MAST_TAIL, [p.strike, MAST_STRIKE], [p.wind, MAST_WOUND], [p.sleep, MAST_ASLEEP], [p.sad, MAST_SAD]).map(([x, y, z], i): V3 => [x + (wave(p, 0.02, 0.15) + p.hurt * 0.05 + p.joy * wave(p, 0.03, 0.1)) * i, y - p.rest * 0.03 * i, z])
      mastTail(k, path, lit)
      if (k.skin) washing(k, p, [
        { at: [path[4]![0] + 0.42, path[4]![1] - 0.06, path[4]![2]], cut: 'cloth', look: CLOTH, size: 1.2 }, { at: [path[3]![0] + 0.5, path[3]![1] - 0.06, path[3]![2]], cut: 'shirt', look: SHIRT, size: 1.2 },
        { at: [path[2]![0] - 0.52, path[2]![1] - 0.06, path[2]![2]], cut: 'sock', look: SOCK, size: 1.2 },
      ])
      if (settles || chorus) {
        const seats: [V3, number][] = [[[path[5]![0] + 0.02, path[5]![1] + 0.04, path[5]![2]], -50], [[path[4]![0] + 0.26, path[4]![1] + 0.24, path[4]![2] - 0.1], 120], [[-1.0, 1.52, 0.34], -60], [[1.02, 1.5, -0.6], 110], [[-1.0, 1.5, -0.5], 130]]
        for (const [at, turn] of seats.slice(0, chorus ? 5 : 2)) bird(k, at, turn, chorus > 0)
        if (chorus) for (const [at, size] of [[[-0.62, 2.5, 0.4], 0.34], [[-1.16, 2.26, 0.3], 0.26], [[0.72, 2.9, 0.2], 0.28]] as const) note(k, [...at], size, 10, song)
      }
      hummingLamp(k, p, path.at(-1)!, p.strike * -46 + p.wind * 18 + wave(p, 6, 0.1), p.sleep ? -1 : p.cast + p.strike + p.joy * 0.6 + chorus * 0.5)
    })
  },
}

export const SCORPIONS: Creature[] = [stingalong, scorpylon]
