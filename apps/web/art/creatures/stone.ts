import { apply, move, multiply, rotate, turn, type M34, type V2, type V3 } from '../kit/math.ts'
import { paint, wave, type Creature, type Pose, type Prim, type Rig } from '../kit/rig.ts'

const middleOf = ({ shape, matrix }: Prim): V3 => apply(matrix, shape.kind === 'limb' ? [0, shape.length / 2, 0] : [0, 0, 0])
const raised = (by: number, matrix: M34) => multiply(move([0, by, 0]), matrix)
// Undoes the kit's nod for the parts inside, so a body stays in one piece
export function steady(k: Rig, p: Pose, { at, r }: Creature['head'], build: () => void) {
  const [prims, eyes, marks] = [k.prims.length, k.eyes.length, k.marks.length]
  build()
  const degrees = p.sleep * 15 + p.eat * 24 + p.sad * 17 - p.joy * 9
  if (!degrees) return
  const neck: V3 = [at[0], at[1] - r * 0.85, at[2] - r * 0.35]
  const unbend = multiply(multiply(move(neck), rotate([-degrees, 0, 0])), move([-neck[0], -neck[1], -neck[2]]))
  const nods = ([x, y, z]: V3) => y > neck[1] && Math.hypot(x - at[0], y - at[1], z - at[2]) < r * 2.4
  for (const prim of k.prims.slice(prims)) {
    const middle = middleOf(prim)
    if (!prim.worn && !nods(middle)) continue
    const back = multiply(unbend, prim.matrix)
    const [above, below] = [middle[1] - neck[1], neck[1] - middleOf({ ...prim, matrix: back })[1]]
    // Too low to turn back: takes the shorter way over the line
    prim.matrix = prim.worn || below < 0 ? back : above < below ? raised(-above - 0.001, prim.matrix) : raised(below + 0.001, back)
  }
  for (const eye of k.eyes.slice(eyes)) if (eye.worn || nods(eye.at)) Object.assign(eye, { at: apply(unbend, eye.at), right: turn(unbend, eye.right), up: turn(unbend, eye.up) })
  for (const mark of k.marks.slice(marks)) if (mark.worn || nods(mark.points[0]!)) Object.assign(mark, { points: mark.points.map((point) => apply(unbend, point)), normal: turn(unbend, mark.normal) })
}

const INK = '#241a30'
const moss = paint('#7f9f4a', { grain: 0.12 })
const mossDeep = paint('#5f8248', { grain: 0.12 })
const mossy = (edge: number) => ([x, y, z]: V3) => {
  const drip = Math.sin(x * 6 + z * 4) * 0.12 + Math.sin(x * 13 - z * 9) * 0.06
  return y > edge + drip ? (y > edge + drip + 0.1 ? moss : mossDeep) : null
}
const quartz = paint('#efe2cf', { grain: 0.06 })
const banded = ([x, y, z]: V3) => (Math.abs(y + x * 0.28 + z * 0.1 - 0.05) < 0.11 ? quartz : null)

const isMoon = (x: number, y: number) => Math.hypot(x, y) < 0.18 && Math.hypot(x - 0.075, y - 0.075) > 0.145
const marked = (width: number, height: number, aside: number) => paint('#a3968a', { grain: 0.14 }, (u) => (u[2] < 0 && isMoon(u[0] * width + aside, u[1] * height) ? rune : mossy(0.62)(u)))
const headStone = marked(0.6, 0.44, 0.04)
const rumpStone = marked(0.46, 0.42, 0.24)
const rock = paint('#a3968a', { grain: 0.14 }, mossy(0.62))
const bare = paint('#a3968a', { grain: 0.14 })
const slate = paint('#6f6878', { grain: 0.12 })
const vein = paint('#6f6878', { grain: 0.12 }, banded)
const sand = paint('#c2a98c', { grain: 0.12 })
const rune = paint('#ffc94f', { glow: true })

// Balanced shore stones with a shy face
const cairnlet: Creature = {
  id: 'cairnlet', size: 0.82, head: { at: [0, 1.3, 0.1], r: 0.78 },
  build(k, p) {
    const sway = wave(p, 0.03)
    const jolt = p.hurt * 0.12
    k.both((side) => k.ball([0.3, 0.12, 0.16 + side * p.strike * 0.16], [0.21, 0.13, 0.26], bare))
    k.ball([0, 0.46, 0], [0.64, 0.32, 0.54], vein, [0, 14, 4])
    k.ball([sway - jolt, 1.08, 0.02], [0.6, 0.44, 0.52], headStone, [0, -8, -3])
    k.ball([sway * 2 + jolt, 1.62, 0], [0.42, 0.2, 0.38], sand, [0, 20, 6])
    k.ball([sway * 3 - jolt, 1.93, -0.02], [0.24, 0.16, 0.22], vein, [0, 40, -8])
    k.tube([[sway * 3, 2.05, 0], [0.04 + sway * 3, 2.18, 0], [0.02 + sway * 4, 2.28, 0]], 0.03, 0.025, mossDeep)
    k.both((side) => k.plate([[0, 0], [0.12, 0.1], [0.26, 0.08], [0.16, -0.03]], 0.04, moss, { pos: [0.02 + sway * 3 * side, 2.26, 0], rot: [0, 10, wave(p, 8)] }))
    k.both((side) => {
      const punch = side === 1 ? p.strike : 0
      const hide = p.wind * 0.2 + p.hurt * 0.3
      k.ball([0.5 - hide * 0.5 + punch * 0.1, 0.72 + wave(p, 0.03, 0.2) + hide + punch * 0.2 + p.cast * 0.5, 0.46 + punch * 0.5], [0.17, 0.15, 0.17], sand)
      k.eye([0.22 + sway, 1.08, 0.49], [0.32, 0.02, 1], [0.105, 0.125], { style: 'bold', iris: '#c9762b', look: [0.25, -0.2] })
      k.plate([[-0.07, 0], [0, 0.035], [0.07, 0], [0, -0.035]], 0.01, blushStone, { pos: [0.37 + sway, 0.93, 0.4], rot: [0, 40, 0] })
    })

    k.line([[-0.05 + sway, 0.93, 0.54], [0.02 + sway, 0.95, 0.54], [0.08 + sway, 0.93, 0.54]], INK)
  },
}
const blushStone = paint('#d98a76')

function cairn(k: Rig, p: Pose, at: V3, scale: number) {
  k.at({ pos: at, scale }, () => {
    const sway = wave(p, 0.03) + p.hurt * 0.1
    k.ball([0, 0.1, 0], [0.42, 0.18, 0.4], sand, [0, 0, -5])
    k.ball([sway, 0.38, 0], [0.31, 0.15, 0.3], vein, [0, 30, 6])
    k.ball([sway * 2, 0.61, 0], [0.19, 0.12, 0.19], bare, [0, 0, -6])
  })
}

const wood = paint('#8a5f45', {}, ([x, y]) => (y > 0.6 + Math.sin(x * 14) * 0.2 ? moss : Math.abs(y + 0.2 + Math.sin(x * 5) * 0.1) < 0.09 ? bark : null))
const bark = paint('#5f4038')
const rope = paint('#d8bb82')
const horned = paint('#8c8296', { grain: 0.1 }, ([x]) => (x > 0.8 ? quartz : null))

// Ox of piled boulders under a mossy yoke
const cairnox: Creature = {
  id: 'cairnox', size: 0.95, head: { at: [0, 1.15, 0.95], r: 0.95 },
  build(k, p) {
    const paw = p.wind * 0.22
    k.ball([0, 1.3, 0.12], [0.66, 0.6, 0.56], bare, [8, 0, 0])
    k.ball([0, 1.12, -0.5], [0.58, 0.5, 0.56], vein, [-6, 20, 0])
    k.ball([0, 1.05, -0.98], [0.46, 0.42, 0.36], rumpStone)
    k.ball([0, 0.82, -0.2], [0.5, 0.3, 0.7], slate)
    k.both((side) => {
      const up = side === 1 ? paw : 0
      k.ball([0.42, 0.78 + up * 0.5, 0.28], [0.25, 0.32, 0.27], slate)
      k.ball([0.43, 0.42 + up, 0.32 + up * 0.4], [0.18, 0.2, 0.18], bare)
      k.box([0.43, 0.13 + up, 0.36 + up * 0.4], [0.2, 0.13, 0.22], 0.08, slate)
      k.ball([0.4, 0.74, -0.86], [0.26, 0.32, 0.29], slate)
      k.ball([0.42, 0.4, -0.9], [0.17, 0.2, 0.18], bare)
      k.box([0.42, 0.13, -0.86], [0.19, 0.13, 0.21], 0.08, slate)
    })
    cairn(k, p, [0, 1.6, -0.56], 0.95)
    k.box([0, 1.74, 0.46], [0.9, 0.15, 0.15], 0.07, wood, [-4, 0, 0])
    k.both(() => {
      k.ball([0.52, 1.87, 0.44], [0.3, 0.09, 0.2], moss)
      k.limb([0.6, 1.84, 0.62], [0.6 + wave(p, 0.02), 1.52, 0.64], 0.06, 0.03, mossDeep)
      k.limb([0.4, 1.84, 0.62], [0.4 + wave(p, 0.02), 1.64, 0.64], 0.06, 0.03, moss)
    })
    k.both(() => {
      k.ring([0.42, 1.36, 0.52], 0.24, 0.045, rope, [80, 0, 0])
      k.limb([0.78, 1.52, 0.52], [0.78, 1.2 + wave(p, 0.02), 0.54], 0.035, 0.035, rope)
      k.ball([0.78, 1.12 + wave(p, 0.02), 0.54], [0.1, 0.12, 0.1], sand)
    })
    k.at({ pos: [0, 1.14, 0.66], rot: [p.strike * 26 - p.wind * 14 + wave(p, 2), p.view === 'front' ? 8 : -16, 0] }, () => {
      k.box([0, 0.02, 0.2], [0.36, 0.34, 0.34], 0.2, rock)
      k.box([0, -0.2, 0.52], [0.27, 0.2, 0.22], 0.13, sand)
      k.both(() => {
        k.plate([[0, 0.12], [0.3, 0.16], [0.62, 0.3], [0.8, 0.56], [0.92, 0.5], [0.86, 0.16], [0.6, -0.06], [0.28, -0.12], [0, -0.1]], 0.17, horned, { pos: [0.24, 0.24, 0.12], rot: [0, -12, 0], round: 0.03 })
        k.plate([[0, 0.05], [0.18, 0.08], [0.34, -0.02], [0.18, -0.1], [0, -0.06]], 0.07, slate, { pos: [0.34, 0.08, 0.06], rot: [0, 20, -22 + wave(p, 6) - p.hurt * 25] })
        k.eye([0.25, 0.07, 0.52], [0.45, 0.02, 1], [0.1, 0.105], { style: 'calm', iris: '#c9762b' })
        k.ball([0.11, -0.16, 0.73], [0.05, 0.04, 0.03], bark)
      })
      k.line([[-0.14, -0.3, 0.73], [0.14, -0.3, 0.73]], INK)
    })
    k.tube([[0, 1.2, -1.28], [wave(p, 0.08), 0.95, -1.46], [wave(p, 0.16, 0.1), 0.62, -1.46]], 0.06, 0.045, slate)
    k.ball([wave(p, 0.18, 0.12), 0.5, -1.46], [0.11, 0.17, 0.11], moss)
  },
}

const isRune = (x: number, y: number) => isMoon(x, y + 0.14)
  || ([-0.42, -0.56].some((line) => Math.abs(y - line - Math.sin(x * 20) * 0.035) < 0.03) && Math.abs(x) < 0.18)
const pillar = paint('#8b8494', { grain: 0.14 }, (u) => {
  const [x, y, z] = u
  return Math.abs(z) > 0.9 && isRune(x * 0.29, y * 0.98) ? rune : mossy(0.86)(u)
})
const lintel = paint('#a3968a', { grain: 0.14 }, mossy(0.42))
const night = paint('#2b2150', { contrast: 0.7 }, ([x, y]) => (Math.abs(Math.sin(x * 4.2 + Math.sin(y * 3.4) * 1.1)) < 0.09 ? nightEdge : null))
const nightEdge = paint('#4a3a86', { contrast: 0.8 })

// Walking stone gateway with something looking out
const dolmenace: Creature = {
  id: 'dolmenace', size: 1, head: { at: [0, 1.62, 0.05], r: 0.98 },
  build(k, p) {
    const sway = wave(p, 0.02)
    k.both((side) => {
      const stride = side * (0.1 + p.strike * 0.26)
      const lift = side === 1 ? p.wind * 0.26 + p.strike * 0.04 : 0
      k.at({ pos: [0.94, lift, stride], rot: [-stride * 14, 0, 4] }, () => {
        k.box([0, 1.0, 0], [0.29, 0.98, 0.3], 0.12, pillar, [0, -6, 0])
        k.box([0.02, 0.16, 0.06], [0.37, 0.17, 0.42], 0.1, slate)
        const grab = p.strike * (side === 1 ? 1 : 0.3) + p.cast * 0.6
        for (const y of [1.12, 1.26, 1.4]) k.tube([[-0.42, y - 0.03, 0.05], [-0.32, y, 0.32 + grab * 0.2], [-0.08 - grab * 0.2, y + 0.02 + p.cast * 0.1, 0.35 + grab * 0.42]], 0.075, 0.05, nightEdge)
      })
    })
    k.at({ pos: [0, 2.12 + p.cast * 0.12 + sway * 0.5, 0], rot: [p.strike * 10, 0, wave(p, 1)] }, () => {
      k.box([0, 0, 0], [1.4, 0.25, 0.5], 0.12, lintel, [0, 2, -2])
      k.box([0.36, 0.34, -0.04], [0.6, 0.13, 0.34], 0.09, slate, [0, 14, 4])
      cairn(k, p, [-0.66, 0.22, 0], 0.7)
      k.both(() => {
        for (const [x, length] of [[1.22, 0.42], [1.0, 0.24], [0.4, 0.2]] as const) k.limb([x, -0.16, 0.5], [x + sway, -0.16 - length, 0.5], 0.05, 0.025, mossDeep)
        k.limb([1.1, -0.16, -0.5], [1.1 + sway, -0.5, -0.5], 0.05, 0.025, mossDeep)
      })
    })
    k.box([0, 1.3, -0.02], [0.68, 0.66, 0.16], 0.08, night)
    for (const [i, x] of [-0.5, -0.24, 0.02, 0.28, 0.52].entries()) k.limb([x, 0.75, -0.02], [x + wave(p, 0.06, i * 0.2), 0.34 + (i % 2) * 0.16, 0], 0.15, 0.03, night)
    k.both(() => k.eye([0.25, 1.5 + wave(p, 0.02), 0.2 + p.strike * 0.1], [0.05, 0, 1], [0.17, 0.115 + p.cast * 0.03], { style: 'glow', iris: '#ffa52e', white: '#fff3b8', tilt: 16 }))
  },
}

const fawn = paint('#cf9a5f', {}, ([x, y, z]) => (z > 0.35 && Math.abs(x) < 0.62 && y < 0.62 ? oat : null))
const oat = paint('#f3dfba')
const tan = paint('#cf9a5f')
const petal = paint('#e79a86')
const chisel = paint('#93a7ba', { gloss: 0.4 }, ([, y]) => (y < -0.3 ? edge : null))
const edge = paint('#f7fbf6', { gloss: 0.5 })
const pebble = paint('#7c8494', { grain: 0.14, gloss: 0.15 }, ([x, y, z]) => (y < 0.16 ? null : Math.abs(x * 0.8 + z * 0.5 - 0.1) < 0.1 ? quartz : null))

// Quarry rat with chisel teeth and a pebble helmet
const quarrat: Creature = {
  id: 'quarrat', size: 0.78, head: { at: [0, 1.25, 0.2], r: 0.7 },
  build(k, p) {
    const nibble = wave(p, 0.035)
    const pounce = p.strike * 0.3
    k.soft(0.12, () => {
      k.ball([0, 0.52, -0.1], [0.44, 0.48, 0.44], fawn)
      k.both(() => k.ball([0.32, 0.32, -0.04], [0.2, 0.28, 0.32], tan))
    })
    k.both((side) => {
      k.limb([0.32, 0.08, 0.1], [0.34, 0.06, 0.42], 0.09, 0.08, petal)
      k.limb([0.32, 0.74, 0.14], [0.38, 0.54 + pounce, 0.34 + pounce], 0.11, 0.09, tan)
      k.limb([0.38, 0.54 + pounce, 0.34 + pounce], [0.17 + pounce * 0.9, 0.52 + nibble * side + pounce + p.wind * 0.2, 0.48 + pounce * 1.5], 0.08, 0.075, petal)
    })
    k.at({ pos: [0, 1.12, 0.12], rot: [p.strike * 18 - p.wind * 18 + wave(p, 3), p.view === 'front' ? 10 : -18, wave(p, 2, 0.3)] }, () => {
      k.soft(0.12, () => {
        k.ball([0, 0.08, 0.04], [0.47, 0.42, 0.44], tan)
        k.ball([0, -0.06, 0.38], [0.27, 0.19, 0.22], oat)
      })
      k.ball([0, 0.05, 0.62], [0.09, 0.065, 0.06], petal)
      k.box([0, -0.25 - p.strike * 0.06, 0.52], [0.125, 0.15, 0.035], 0.02, chisel, [-6, 0, 0])
      k.line([[0, -0.12, 0.56], [0, -0.4 - p.strike * 0.06, 0.6]], '#4a5268')
      k.both(() => {
        k.plate([[0, -0.12], [0.2, -0.16], [0.4, 0], [0.44, 0.24], [0.28, 0.42], [0.06, 0.36], [-0.04, 0.12]], 0.06, ear, { pos: [0.34, 0.24, -0.08], rot: [0, 18, wave(p, 5) - 8 - p.hurt * 30], round: 0.03 })
        k.eye([0.26, 0.12, 0.42], [0.55, 0.05, 1], [0.12, 0.13], { style: 'bold', iris: '#5b3a2c' })
        k.limb([0.43, 0.22, 0.08], [0.22, -0.26, 0.2], 0.035, 0.035, bark)
        for (const y of [-0.04, -0.12]) k.line([[0.24, y, 0.5], [0.46, y - 0.02 + (y + 0.08) * 0.8, 0.42]], '#7a5a48', [0.4, 0, 1])
      })
      k.ball([0, 0.36, -0.02], [0.5, 0.32, 0.47], pebble, [-10, 0, 4])
      k.ring([0, 0.31, -0.01], 0.46, 0.05, slate, [-10, 0, 4])
    })
    k.tube([[0, 0.26, -0.46], [0.1, 0.12, -0.8], [0.26 + wave(p, 0.06), 0.16, -1.06], [0.36 + wave(p, 0.12), 0.42, -1.14], [0.3 + wave(p, 0.18), 0.68, -1.06]], 0.09, 0.03, petal)
  },
}
const ear = paint('#cf9a5f', {}, ([x, y]) => (Math.hypot(x - 0.2, y - 0.14) < 0.17 ? petal : null))

const umber = paint('#a87048')
const bib = paint('#a87048', {}, ([x, y, z]) => (z > 0.2 && Math.abs(x) < 0.7 && y < 0.5 ? oat : null))
const paw = paint('#c97a68')
const flint = paint('#3f4660', { gloss: 0.6 }, ([, y]) => (y > 0.7 ? edge : null))
const magma = paint('#ff8a2a', { glow: true })
const ridge = paint('#6d6474', { grain: 0.14 }, ([x, y, z]) => (Math.abs(x * 0.7 + Math.sin(z * 5 + y * 3) * 0.16) < 0.08 || Math.abs(z * 0.8 + Math.sin(x * 5) * 0.18 - 0.1) < 0.07 ? magma : null))
const haft = paint('#c97a68', {}, ([, y]) => ((y * 3) % 1 < 0.24 ? scar : null))
const scar = paint('#96504e')
const pick = paint('#8e98ad', { gloss: 0.5 }, ([, y]) => (y > 0.6 ? edge : null))

// Hulking quarry rat that swings a pickaxe tail
const cragnaw: Creature = {
  id: 'cragnaw', size: 0.96, head: { at: [0, 1.25, 0.8], r: 0.78 },
  build(k, p) {
    k.soft(0.16, () => {
      k.ball([0, 1.2, 0.02], [0.62, 0.55, 0.56], umber)
      k.ball([0, 0.78, -0.4], [0.5, 0.48, 0.5], umber)
      k.ball([0, 0.96, 0.32], [0.42, 0.44, 0.34], bib)
    })
    k.box([0, 1.64, -0.08], [0.34, 0.2, 0.32], 0.12, ridge, [-8, 10, 0])
    k.box([0, 1.36, -0.52], [0.32, 0.22, 0.28], 0.12, ridge, [-42, -8, 0])
    k.box([0, 0.98, -0.84], [0.26, 0.2, 0.2], 0.1, ridge, [-66, 6, 0])
    k.both((side) => {
      const swipe = side === 1 ? p.strike : p.strike * 0.2
      const raise = side === 1 ? p.wind * 0.5 : 0
      const hand: V3 = [0.8 - swipe * 0.35, 0.3 + raise + swipe * 0.4 + p.cast * 0.3, 0.56 + swipe * 0.45]
      k.box([0.6, 1.44, 0.08], [0.24, 0.17, 0.26], 0.1, ridge, [0, 0, -26])
      k.soft(0.1, () => {
        k.limb([0.58, 1.26, 0.12], [0.86, 0.82 + raise * 0.6, 0.28 + swipe * 0.2], 0.25, 0.2, umber)
        k.limb([0.86, 0.82 + raise * 0.6, 0.28 + swipe * 0.2], [hand[0], hand[1] + 0.12, hand[2] - 0.08], 0.2, 0.21, umber)
        k.ball(hand, [0.26, 0.18, 0.25], paw)
      })
      for (const x of [-0.17, 0, 0.17]) k.cone([hand[0] + x, hand[1] - 0.06, hand[2] + 0.17], [hand[0] + x * 1.2, hand[1] - 0.25, hand[2] + 0.44], 0.085, flint)
      k.limb([0.36, 0.6, -0.46], [0.46, 0.18, -0.34], 0.27, 0.17, umber)
      k.limb([0.46, 0.12, -0.36], [0.48, 0.09, -0.02], 0.12, 0.1, paw)
      for (const x of [-0.08, 0.08]) k.cone([0.48 + x, 0.09, 0.05], [0.48 + x * 1.3, 0.04, 0.22], 0.05, flint)
    })
    k.at({ pos: [0, 1.22, 0.56], rot: [p.strike * 12 - p.wind * 16 + wave(p, 2), p.view === 'front' ? 10 : -16, 0] }, () => {
      k.soft(0.1, () => {
        k.ball([0, 0.08, 0.1], [0.38, 0.33, 0.4], umber)
        k.limb([0, 0, 0.34], [0, -0.12, 0.84], 0.23, 0.11, oat)
      })
      k.ball([0, -0.06, 0.97], [0.085, 0.07, 0.06], petal)
      k.at({ pos: [0, -0.2, 0.36], rot: [10 + p.strike * 22 + p.cast * 24 + p.wind * 10, 0, 0] }, () => k.limb([0, 0, -0.06], [0, -0.08, 0.3], 0.15, 0.1, umber))
      k.box([0, -0.34, 0.8], [0.15, 0.2, 0.04], 0.02, chisel, [-8, 0, 0])
      k.line([[0, -0.18, 0.84], [0, -0.53, 0.88]], '#4a5268')
      k.box([0, 0.36, 0.2], [0.26, 0.09, 0.24], 0.07, ridge, [16, 0, 0])
      k.both((side) => {
        k.plate(side === 1 ? [[0, -0.12], [0.24, -0.14], [0.44, 0.04], [0.28, 0.12], [0.44, 0.24], [0.28, 0.42], [0.04, 0.32]] : [[0, -0.12], [0.24, -0.14], [0.44, 0.04], [0.46, 0.26], [0.28, 0.42], [0.04, 0.32]], 0.06, tatter, { pos: [0.3, 0.2, -0.04], rot: [0, 18, wave(p, 4) - p.hurt * 30], round: 0.03 })
        k.eye([0.21, 0.13, 0.45], [0.55, 0.02, 1], [0.11, 0.1], { style: 'angry', iris: '#ff7a2e' })
        for (const y of [-0.06, -0.14]) k.line([[0.2, y, 0.68], [0.5, y + (y + 0.1) * 1.2, 0.56]], INK, [0.4, 0, 1])
      })
    })
    k.at({ pos: [0, 0.8, -0.8], rot: [p.strike * 50 - p.wind * 16 + wave(p, 3), 0, wave(p, 4, 0.2)], scale: 1 + p.strike * 0.36 }, () => {
      k.tube([[0, 0, 0], [0, 0.2, -0.36], [0, 0.66, -0.5], [0, 1.16, -0.38], [0, 1.56, -0.1]], 0.16, 0.09, haft)
      k.box([0, 1.62, -0.06], [0.14, 0.13, 0.13], 0.05, slate, [30, 0, 0])
      k.both(() => k.tube([[0.08, 1.64, -0.06], [0.42, 1.6, -0.02], [0.78, 1.36, 0.06]], 0.13, 0.02, pick))
    })
  },
}
const tatter = paint('#a87048', {}, ([x, y]) => (Math.hypot(x - 0.2, y - 0.14) < 0.17 ? paw : null))

const shale = paint('#7c86a0', { grain: 0.1 }, ([x, y, z]) => {
  const around = Math.atan2(x, z) * 3.5
  const row = y * 3.4 + Math.abs(Math.sin(around + (Math.floor(y * 3.4) % 2 ? 0 : Math.PI / 2))) * 0.4 + 9
  return row % 1 < 0.13 ? shaleDark : null
})
const face = paint('#7c86a0', { grain: 0.1 })
const shaleDark = paint('#5b627e', { grain: 0.12 })
const agate = paint('#efe4ee', { gloss: 0.3 })
const gem = paint('#a45fe0', { gloss: 0.5 }, ([x]) => (x > 0.25 ? gemLight : x < -0.5 ? gemDeep : null))
const gemLight = paint('#d6a4ff', { gloss: 0.5 })
const gemDeep = paint('#6b35b0')
const cavern = paint('#43227c', { contrast: 0.8 })
const star = paint('#f3d4ff', { glow: true })
const JAGGED: V2[] = [[0.02, 0.62], [0.2, 0.44], [0.36, 0.46], [0.36, 0.2], [0.46, 0.02], [0.32, -0.16], [0.32, -0.4], [0.12, -0.46], [-0.02, -0.62], [-0.18, -0.44], [-0.36, -0.4], [-0.34, -0.14], [-0.46, 0.04], [-0.34, 0.22], [-0.3, 0.46], [-0.14, 0.44]]
const paleSlab = paint('#98a2b8', { grain: 0.1 })
const slabs = paint('#6a7390', { grain: 0.1 }, ([x, y]) => (y < -0.44 + Math.abs(x) * 0.8 ? paleSlab : Math.abs(x) < 0.02 ? shaleDark : null))

// Stone owl with a geode chest
const amethowl: Creature = {
  id: 'amethowl', size: 0.95, head: { at: [0, 1.95, 0.15], r: 0.85 },
  build(k, p) {
    const open = p.cast * 58 + p.strike * 66 + p.wind * 16 + wave(p, 2)
    k.both(() => {
      k.box([0.26, 0.2, 0.06], [0.17, 0.16, 0.2], 0.08, shaleDark)
      for (const x of [-0.12, 0, 0.12]) k.limb([0.26 + x, 0.09, 0.2], [0.26 + x * 1.2, 0.05, 0.4], 0.07, 0.045, quartz)
    })
    k.soft(0.14, () => {
      k.ball([0, 0.98, -0.02], [0.62, 0.74, 0.52], shale)
      k.ball([0, 1.86, 0.02], [0.58, 0.44, 0.48], face)
    })
    k.at({ pos: [0, 0.98, 0.42], rot: [-4, 0, 0] }, () => {
      k.plate(JAGGED, 0.12, agate, { round: 0.04 })
      k.at({ scale: [0.82, 0.86, 1] }, () => k.plate(JAGGED, 0.2, cavern))
      const shards: [number, number, number, number][] = [[0, 0.3, 0.24, 0.08], [0.17, 0.2, 0.2, 0.09], [-0.17, 0.2, 0.22, 0.09], [0, 0.06, 0.34, 0.12], [0.2, -0.04, 0.24, 0.1], [-0.21, -0.04, 0.22, 0.1], [0.11, -0.26, 0.24, 0.09], [-0.11, -0.26, 0.2, 0.09], [0, -0.42, 0.16, 0.07]]
      for (const [i, [x, y, length, r]] of shards.entries()) {
        const twinkle = p.cast > 0 || wave(p, 1, i / 9) > 0.86
        k.cone([x, y, 0.06], [x * 1.7, y * 1.4 + 0.05, 0.08 + length], r, twinkle && i % 2 === 1 ? star : gem)
      }
    })
    k.both(() => {
      k.at({ pos: [0.56, 1.42, -0.06], rot: [0, 0, 4 + open] }, () => {
        k.box([0.04, -0.2, 0], [0.11, 0.34, 0.36], 0.08, face)
        k.box([0.1, -0.08, 0.02], [0.1, 0.2, 0.28], 0.07, paleSlab, [0, 0, 6])
        for (const [i, z] of [0.2, 0, -0.2].entries()) k.plate([[-0.13, 0.2], [-0.14, -0.5 + i * -0.1], [0, -0.72 - i * 0.1], [0.14, -0.5 - i * 0.1], [0.13, 0.2]], 0.07, slabs, { pos: [0.05 - i * 0.03, -0.38, z], rot: [0, 90, -4 + i * 3], round: 0.03 })
      })
      k.cone([0.36, 1.46, -0.34], [0.52, 1.84, -0.54], 0.12, gem)
      k.cone([0.22, 1.42, -0.42], [0.24, 1.72, -0.66], 0.1, gem)
    })
    for (const tilt of [-14, 0, 14]) k.plate([[-0.12, 0.1], [-0.13, -0.56], [0, -0.7], [0.13, -0.56], [0.12, 0.1]], 0.07, slabs, { pos: [tilt * 0.012, 0.78, -0.46], rot: [24, 0, tilt], round: 0.03 })
    k.at({ pos: [0, 1.88, 0.06], rot: [p.strike * 14 - p.wind * 8, (p.view === 'front' ? 8 : -20) + wave(p, 3), wave(p, 3, 0.2) + p.hurt * 8] }, () => {
      k.both(() => {
        k.ball([0.24, 0, 0.36], [0.3, 0.3, 0.13], agate, [0, 24, 0])
        k.eye([0.24, -0.01, 0.51], [0.36, 0, 1], [0.17, 0.18], { style: 'calm', iris: '#ffc23a', white: '#fff4cf' })
        k.cone([0.08, 0.14, 0.46], [0.5, 0.42, 0.38], 0.1, gem)
        k.cone([0.2, 0.26, 0.36], [0.72, 0.66, 0.16], 0.13, gem)
        k.cone([0.32, 0.3, 0.2], [0.66, 0.56, -0.12], 0.1, gem)
      })
      k.limb([0, 0, 0.48], [0, -0.2, 0.58], 0.09, 0.03, ochre)
      k.cone([0, 0.24, 0.4], [0, 0.54, 0.44], 0.09, gem)
    })
  },
}
const ochre = paint('#d99a3c', { gloss: 0.4 })

const hash = (x: number, y: number) => {
  const wild = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return wild - Math.floor(wild)
}
const smooth = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [x - i, y - j]
  const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u
  return top * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}
const metal = { gloss: 0.6, contrast: 1.5, shade: '#3a1c5e' }
const patina = paint('#5fa596', { grain: 0.1, shade: '#2c2a6e' })
const relief = paint('#e0a552', metal)
const groove = paint('#6d4030', { gloss: 0.3 })
const wound = paint('#8a5cff', { glow: true })
const bronze = (centre: number, height: number, radius: number) => paint('#b0743a', metal, ([x, y, z]) => {
  const up = centre + y * height
  const angle = Math.atan2(x, z)
  const crack = (at: number, end: number) => {
    const jag = at + (Math.abs((up * 3.1) % 1 - 0.5) - 0.25) * 0.34
    const gap = Math.abs(angle - jag) * radius
    const wide = 0.1 * (1 - up / end) + 0.012
    return up > end ? 9 : gap / wide
  }
  const split = Math.min(crack(0.85, 1.15), crack(-0.95, 0.75), crack(-2.3, 0.9))
  if (split < 0.55) return wound
  if (split < 1.15) return groove
  if (Math.abs(up - 0.34) < 0.03 || Math.abs(up - 0.62) < 0.03 || Math.abs(up - 1.36) < 0.03) return relief
  if (up > 0.38 && up < 0.58) return Math.abs(up - 0.48 - Math.sin(angle * 9) * 0.05) < 0.03 ? relief : groove
  return smooth(angle * 2.2 + 20, up * 3.2) > 0.66 - (up < 0.3 ? 0.12 : 0) ? patina : null
})
const shell = ([[0.1, 0.2, 0.95], [0.4, 0.5, 0.79], [0.82, 0.56, 0.69], [1.2, 0.46, 0.6]] as const).map(([centre, height, radius]) => ({ centre, height, radius, look: bronze(centre, height, radius) }))
const lip = paint('#c98a45', metal)
const inside = paint('#4d2f3f', { contrast: 0.8 })
const abyss = paint('#1c1238', { contrast: 0.35 })
const iron = paint('#4f4a66', { gloss: 0.5 })
const hemp = paint('#cfae72', {}, ([x, y, z]) => ((Math.atan2(x, z) / Math.PI + y * 2.4 + 9) % 0.5 < 0.13 ? hempDark : null))
const hempDark = paint('#94703f')
const foot = paint('#8b8494', { grain: 0.14 }, mossy(0.5))

// Cracked walking bell with one eye inside
const tollgrim: Creature = {
  id: 'tollgrim', size: 1, head: { at: [0, 1.25, 0.6], r: 1.05 },
  build(k, p) {
    const swing = -58 + wave(p, 3) + p.wind * 26 - p.strike * 34 - p.cast * 10 + p.hurt * 12
    k.both((side) => {
      const step = side * p.strike * 0.16
      const up = side === 1 ? p.wind * 0.16 : 0
      k.box([0.58, 0.52 + up * 0.5, 0.02 + step], [0.26, 0.34, 0.27], 0.12, bare, [0, 8, -6])
      k.box([0.66, 0.17 + up, 0.12 + step], [0.32, 0.17, 0.36], 0.1, foot, [0, 10, 0])
      k.box([0.5, 0.52, -0.78 - step], [0.26, 0.36, 0.27], 0.12, slate, [0, -8, -5])
      k.box([0.58, 0.17, -0.74 - step], [0.31, 0.17, 0.34], 0.1, foot, [0, -8, 0])
    })
    k.at({ pos: [0, 1.28, 0.3], rot: [swing, 0, wave(p, 1.5, 0.25) + p.hurt * 6] }, () => {
      k.at({ pos: [0, -0.3, 0] }, () => {
        k.soft(0.12, () => {
          for (const { centre, height, radius, look } of shell) k.ball([0, centre, 0], [radius, height, radius], look)
        })
        k.ring([0, 0.02, 0], 0.92, 0.1, lip)
        k.ball([0, -0.05, 0], [0.86, 0.1, 0.86], inside)
        k.ball([0, -0.09, 0], [0.74, 0.09, 0.74], abyss)
        if (p.blink) k.line([[-0.42, -0.2, 0.2], [-0.2, -0.22, 0.08], [0.2, -0.22, 0.08], [0.42, -0.2, 0.2]], '#ff9a3a', [0, -1, 0], 2)
        else k.eye([0, -0.19, 0.16], [0, -1, 0.001], [0.5, 0.45], { style: 'calm', iris: '#ff9a3a', white: '#ffeab0', dark: '#120a26', look: [0, -0.15] })

        k.limb([0, 1.5, 0], [0, 1.78, 0], 0.2, 0.15, lip)
        k.ring([0, 1.9, 0], 0.17, 0.07, lip, [0, 0, 90])
      })
    })
    const loll = wave(p, 0.05) + p.wind * 0.1
    const out = p.strike * 0.7 + p.cast * 0.25
    k.tube([[0, 0.92, 0.42], [loll * 0.5, 0.74 + out * 0.3, 0.72 + out * 0.4], [loll, 0.52 + out * 0.45, 0.86 + out]], 0.1, 0.12, iron)
    k.ball([loll * 1.3, 0.38 + out * 0.5, 0.92 + out * 1.1], [0.21, 0.2, 0.21], iron)
    const lean = (swing * Math.PI) / 180
    const [knotY, knotZ] = [1.28 + Math.cos(lean) * 1.68, 0.3 + Math.sin(lean) * 1.68]
    const tail = ([[0, 0], [0.1, 0.26], [0.42, 0.42], [0.72, 0.36], [1, 0.48]] as const).map(([drop, back], i): V3 => [wave(p, 0.05 * i, i * 0.1), knotY - drop * (knotY - 0.42), knotZ - back - p.strike * 0.05 * i])
    k.tube(tail, 0.12, 0.09, hemp)
    k.ball(tail[2]!, [0.17, 0.15, 0.17], hemp)
    k.ball(tail[4]!, [0.14, 0.12, 0.14], hempDark)
    for (const x of [-0.12, 0, 0.12]) k.limb(tail[4]!, [tail[4]![0] + x, 0.16, tail[4]![2] - 0.08 + Math.abs(x)], 0.08, 0.03, hemp)
  },
}

export const STONE: Creature[] = [cairnlet, cairnox, dolmenace, quarrat, cragnaw, amethowl, tollgrim]
