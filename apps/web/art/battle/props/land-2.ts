import type { V2, V3 } from '../../kit/math.ts'
import { paint, smooth, tint } from '../../kit/rig.ts'
import { prop, steps } from './kit.ts'

const TAU = Math.PI * 2
const around = (count: number) => Array.from({ length: count }, (_, i) => (i / count) * TAU)
const degrees = (angle: number) => (angle * 180) / Math.PI

const vine = paint('#3f7a3c', { grain: 0.15 })
const thorn = paint('#f0d9a8', { gloss: 0.3 })
const foliage = paint('#5fae4a', { gloss: 0.1 }, ([x]) => (Math.abs(x) < 0.04 ? paint('#3f7a3c') : null))
const bend = (share: number): V3 => {
  const angle = Math.PI - share * Math.PI * 0.74
  return [1.45 + Math.cos(angle) * 1.45, 0.24 + Math.sin(angle) * 2.3, Math.sin(share * 9) * 0.14]
}
// Bends over to the right as it grows
const thornArch = prop({
  id: 'thornArch', tall: 104, view: [6, -10, 0], frames: steps(5),
  build(k, t) {
    const long = 0.12 + t * 0.88
    const path = Array.from({ length: 17 }, (_, i) => bend((i / 16) * long))
    k.soft(0.06, () => {
      k.tube(path, 0.22, 0.07, vine)
      k.tube(path.map(([x, y, z], i): V3 => [x + Math.cos(i * 1.5) * 0.17, y + Math.sin(i * 1.5) * 0.1, z + Math.sin(i * 1.5) * 0.2]), 0.12, 0.04, paint('#2f5f34', { grain: 0.15 }))
    })
    path.forEach(([x, y, z], i) => {
      if (i % 2 === 0 || i > 15) return
      const side = i % 4 === 1 ? 1 : -1
      const angle = Math.PI - (i / 16) * long * Math.PI * 0.74
      const [cos, sin] = [Math.cos(angle) * side, Math.sin(angle) * side]
      k.cone([x + cos * 0.12, y + sin * 0.12, z], [x + cos * 0.62, y + sin * 0.62 + 0.1, z + 0.1], 0.13, thorn)
      k.plate(smooth([[0, 0], [0.24, 0.26], [0, 0.66], [-0.24, 0.26]]), 0.05, foliage, { pos: [x, y, z + 0.16], rot: [20, 0, i * 47] })
    })
  },
})

const velvet = (deep: number) => paint(tint('#ff6f92', '#c22350', deep), { gloss: 0.12 })
// A bud, then the whole rose
const rose = prop({
  id: 'rose', tall: 50, view: [34, 0, 0], frames: steps(5),
  build(k, t) {
    const petal: V2[] = smooth([[-0.3, 0], [0.3, 0], [0.62, 0.62], [0.36, 1.02], [0, 0.94], [-0.36, 1.02], [-0.62, 0.62]])
    for (const [ring, count, lean, size] of [[0, 6, 66, 1], [1, 5, 44, 0.8], [2, 4, 24, 0.6], [3, 3, 10, 0.42]] as const) {
      around(count).forEach((angle) => k.at({ rot: [0, degrees(angle) + ring * 34, 0] }, () => k.at({ pos: [0, ring * 0.05, 0.12], rot: [4 + t * lean, 0, 0], scale: size * (0.62 + t * 0.38) }, () => k.plate(petal, 0.1, velvet(ring / 3)))))
    }
    around(5).forEach((angle) => k.at({ rot: [0, degrees(angle), 0] }, () => k.plate(smooth([[0, 0], [0.2, 0.3], [0, 0.94], [-0.2, 0.3]]), 0.05, foliage, { pos: [0, -0.06, 0.1], rot: [40 + t * 52, 0, 0] })))
  },
})

const bark = paint('#24423c', { grain: 0.35 })
const crown = paint('#2f6a50', { grain: 0.4 })
const crownDark = paint('#214e42', { grain: 0.4 })
const awake = paint('#d8ffa0', { glow: true })
// Asleep, then its eyes open
const oldTree = prop({
  id: 'oldTree', tall: 130, view: [2, -14, 0], frames: steps(3),
  build(k, t) {
    k.soft(0.2, () => {
      k.tube([[0.05, 0.46, 0], [-0.12, 0.9, 0], [0.08, 1.6, 0], [0, 2.4, 0]], 0.5, 0.3, bark)
      for (const [x, z] of [[-0.95, 0.1], [0.9, 0.2], [-0.4, 0.5], [0.5, 0.5]] as const) k.limb([x, 0.1, z], [x * 0.2, 0.74, 0], 0.1, 0.32, bark)
      k.tube([[0, 1.9, 0], [-0.7, 2.4, 0], [-1.3, 2.5, 0.1]], 0.2, 0.09, bark)
      k.tube([[0, 2, 0], [0.8, 2.5, 0], [1.3, 3, 0]], 0.2, 0.09, bark)
    })
    k.soft(0.16, () => { for (const [x, y, z, r] of [[-1.35, 2.86, 0, 0.62], [1.35, 3.12, 0, 0.66], [-0.6, 3.36, -0.1, 0.78], [0.6, 3.56, -0.1, 0.8]] as const) k.ball([x, y, z], [r, r * 0.74, r * 0.7], crownDark) })
    k.soft(0.16, () => { for (const [x, y, z, r] of [[-0.95, 3.12, 0.4, 0.5], [0.95, 3.26, 0.4, 0.52], [0, 3.6, 0.4, 0.62]] as const) k.ball([x, y, z], [r, r * 0.7, r * 0.6], crown) })
    k.at({ pos: [0.02, 1.36, 0.36] }, () => {
      k.both(() => k.ball([0.18, 0.12, 0.06], [0.11, 0.02 + t * 0.12, 0.06], t ? awake : paint('#132723'), [0, 0, -14]))
      k.ball([0, -0.34, 0.12], [0.13, 0.05 + t * 0.12, 0.06], paint('#132723'))
    })
    for (const [x, y] of [[-1.2, 2.2], [1.15, 2.5]] as const) k.tube([[x, y, 0.2], [x + 0.05, y - 0.4, 0.2], [x - 0.03, y - 0.76, 0.2]], 0.05, 0.03, crown)
  },
})

const spots: V3[] = [[0, 0.98, 0.2], [0.55, 0.7, 0.5], [-0.56, 0.72, 0.46], [0.12, 0.48, 0.92], [-0.9, 0.3, 0.3], [0.88, 0.28, 0.38], [-0.4, 0.3, 0.9]]
const cap = paint('#9a4fc4', { gloss: 0.3 }, (at) => (spots.some((one, i) => Math.hypot(at[0] - one[0], at[1] - one[1], at[2] - one[2]) < 0.2 + (i % 3) * 0.05) ? paint('#f4e3ff') : null))
// Pops up, opens, and swells until it is about to burst
const mushroom = prop({
  id: 'mushroom', tall: 62, view: [6, -16, 0], frames: steps(6),
  build(k, t) {
    const up = Math.min(1, 0.25 + t * 1.1)
    const round = Math.max(0, t - 0.6) / 0.4
    const [wide, high] = [0.42 + Math.min(1, t * 1.6) * 0.6 + round * 0.36, 0.42 + t * 0.2 + round * 0.62]
    k.limb([0, 0, 0], [0, up * 1.2, 0], 0.32 + round * 0.1, 0.24, paint('#efe0d0', { grain: 0.1 }))
    k.at({ pos: [0, up * 1.2, 0], scale: [wide, high, wide] }, () => {
      k.ball([0, 0.1, 0], [1, 1, 1], cap)
      k.ball([0, -0.22, 0], [0.97, 0.66, 0.97], paint(tint('#e6b8f0', '#c8f06a', round), { glow: round > 0.4 }))
    })
    k.ring([0, up * 0.72, 0], 0.3, 0.07, paint('#d8c3e0'))
  },
})

const granite = paint('#878a96', { grain: 0.3 })
const lichen = paint('#7fb25a', { grain: 0.3 })
const RUNES: V2[][] = [[[0, -0.5], [0, 0.5], [0.34, 0.2], [0, -0.05]], [[-0.3, -0.5], [0.3, 0], [-0.3, 0.5], [0.3, 0.5]]]
// Two stones, each dark and lit
const menhir = prop({
  id: 'menhir', tall: 86, view: [6, -20, 0], frames: steps(4),
  build(k, t) {
    const [kind, lit] = [t > 0.5 ? 1 : 0, Math.round(t * 3) % 2 === 1]
    const face: V2[] = kind ? [[-0.62, 0], [0.66, 0], [0.56, 1.5], [0.2, 2.34], [-0.4, 2.1], [-0.6, 1.2]] : [[-0.66, 0], [0.6, 0], [0.64, 1.3], [0.44, 2.2], [-0.24, 2.36], [-0.56, 1.6]]
    k.plate(smooth(face, 3), 0.62, granite, { round: 0.14 })
    k.soft(0.08, () => { for (const [x, y, r] of [[-0.42, 0.14, 0.24], [0.1, 0.08, 0.2], [0.5, 0.16, 0.22], [kind ? 0.1 : 0, 2.36, 0.24], [kind ? -0.26 : 0.3, 2.24, 0.18]] as const) k.ball([x, y, 0.24], [r * 1.2, r * 0.6, r], lichen) })
    const ink = lit ? paint('#c8ffb0', { glow: true }) : paint('#565866')
    const path = RUNES[kind]!.map(([x, y]): V3 => [x * 0.86, 1.2 + y * 0.96, 0.46])
    k.tube(path, 0.075, 0.075, ink)
    k.ball([0, 0.5, 0.44], 0.09, ink)
  },
})

const coral = (deep: number) => paint(tint('#ff8f7a', '#c9486a', deep), { grain: 0.2 }, ([, y]) => (Math.sin(y * 16) > 0.78 ? paint(tint('#ffc2a8', '#ef7f8e', deep)) : null))
const pane = (color: string) => paint(color, { glow: true })
const lancet = (wide: number, tall: number): V2[] => [[-wide, 0], [wide, 0], [wide, tall * 0.55], [wide * 0.55, tall * 0.84], [0, tall], [-wide * 0.55, tall * 0.84], [-wide, tall * 0.55]]
// One tower, from a stub to its tip
const coralSpire = prop({
  id: 'coralSpire', tall: 122, view: [6, -18, 0], frames: steps(5),
  build(k, t) {
    const high = 0.5 + t * 3.1
    k.soft(0.12, () => {
      k.limb([0, 0.44, 0], [0, high * 0.6, 0], 0.44, 0.36, coral(0.2))
      k.cone([0, high * 0.6, 0], [0, high, 0], 0.42, coral(0.2))
      k.both((side) => {
        if (t < 0.3) return
        k.tube([[0.3, high * 0.24, 0.1], [0.66, high * 0.34, 0.1], [0.72, high * (side > 0 ? 0.62 : 0.54), 0.1]], 0.17, 0.05, coral(0.6))
        if (t > 0.6) k.tube([[0.26, high * 0.5, 0.1], [0.5, high * 0.58, 0.1], [0.5, high * 0.74, 0.1]], 0.12, 0.04, coral(0.5))
      })
      for (const [x, z, r] of [[-0.46, 0.2, 0.2], [0.44, 0.24, 0.24], [0.06, 0.46, 0.18], [-0.24, 0.4, 0.14]] as const) k.ball([x, r * 0.8, z], [r, r * 0.9, r], coral(0.8))
    })
    if (t > 0.4) k.plate(lancet(0.17, 0.8), 0.06, pane('#8ff0e0'), { pos: [0, high * 0.26, 0.5] })
    if (t > 0.7) k.plate(lancet(0.12, 0.5), 0.06, pane('#ffe27a'), { pos: [0, high * 0.54, 0.4] })
  },
})

const GLASS = ['#8ff0e0', '#ffe27a', '#ff9ec4', '#a99cff']
// The front of the church, with its rose window
const coralFront = prop({
  id: 'coralFront', tall: 128, view: [4, 0, 0],
  build(k) {
    k.plate([[-1.2, 0], [1.2, 0], [1.2, 2.2], [0, 3.7], [-1.2, 2.2]], 0.5, coral(0.45), { round: 0.08 })
    k.both(() => {
      k.limb([1.42, 0.34, 0.1], [1.42, 2.5, 0.1], 0.36, 0.3, coral(0.2))
      k.cone([1.42, 2.5, 0.1], [1.42, 4.1, 0.1], 0.34, coral(0.1))
      k.tube([[1.7, 1.2, 0.2], [2.02, 1.5, 0.2], [2.02, 2.1, 0.2]], 0.13, 0.05, coral(0.7))
      k.tube([[1.7, 0.4, 0.2], [2.16, 0.7, 0.2], [2.24, 1.2, 0.2]], 0.14, 0.05, coral(0.8))
      k.plate(lancet(0.15, 0.9), 0.05, pane('#a99cff'), { pos: [1.42, 1.1, 0.42] })
      k.plate(lancet(0.2, 1), 0.05, pane('#8ff0e0'), { pos: [0.72, 0.24, 0.32] })
    })
    k.plate(lancet(0.36, 1.32), 0.06, pane('#ffe9a8'), { pos: [0, 0, 0.32] })
    k.ring([0, 2.14, 0.34], 0.72, 0.1, coral(0), [90, 0, 0])
    around(8).forEach((angle, i) => k.ball([Math.cos(angle) * 0.42, 2.14 + Math.sin(angle) * 0.42, 0.34], [0.19, 0.19, 0.05], pane(GLASS[i % 4]!)))
    k.ball([0, 2.14, 0.36], [0.2, 0.2, 0.06], pane('#fff6d8'))
    k.tube([[0, 3.6, 0], [0, 4.1, 0]], 0.09, 0.05, coral(0))
    k.ball([0, 4.16, 0], 0.13, pane('#ffe27a'))
  },
})

const bronze = paint('#8f7440', { gloss: 0.4, grain: 0.06 })
const patina = paint('#5b9a86', { gloss: 0.2, grain: 0.25 })
// The clapper hangs left, straight, right
const greatBell = prop({
  id: 'greatBell', tall: 128, view: [-14, -12, 0], frames: steps(3),
  build(k, t) {
    k.box([0, 3.02, 0], [0.62, 0.2, 0.2], 0.08, paint('#5a3b2c', { grain: 0.4 }))
    k.ring([0, 2.72, 0], 0.22, 0.09, bronze, [90, 0, 0])
    k.soft(0.14, () => {
      k.ball([0, 2.04, 0], [0.82, 0.56, 0.82], bronze)
      for (let y = 1.96; y > 0.1; y -= 0.14) k.ring([0, y, 0], 0.68 + (1.96 - y) * 0.1 + Math.max(0, 0.9 - y) ** 2 * 0.62, 0.14, bronze)
    })
    k.ball([0, 0.3, 0], [1.1, 0.1, 1.1], paint('#2a2433'))
    k.ring([0, 0.1, 0], 1.36, 0.13, patina)
    k.ring([0, 0.7, 0], 0.96, 0.06, patina)
    k.ring([0, 1.84, 0], 0.84, 0.05, patina)
    around(10).forEach((angle) => k.ball([Math.cos(angle) * 0.9, 1.3, Math.sin(angle) * 0.9], 0.1, paint('#d9b45c', { gloss: 0.5 })))
    k.limb([0, 0.6, 0], [(t - 0.5) * 1.1, -0.46, 0], 0.1, 0.12, paint('#3b3a4c'))
    k.ball([(t - 0.5) * 1.2, -0.56, 0], 0.26, paint('#4a485c', { gloss: 0.4 }))
  },
})

const lilyPad = prop({
  id: 'lilyPad', tall: 20, view: [30, 0, 0], frames: steps(2),
  build(k, t) {
    k.at({ rot: [-90, 0, 0] }, () => k.plate([[0, 0], ...Array.from({ length: 22 }, (_, i): V2 => [Math.cos(0.3 + (i / 21) * 5.7), Math.sin(0.3 + (i / 21) * 5.7)])], 0.12, paint('#5a9a48', {}, ([x, y]) => (Math.abs(Math.sin(Math.atan2(y, x) * 4)) < 0.14 ? paint('#86c25e') : null))))
    if (t) around(7).forEach((angle) => k.at({ pos: [-0.2, 0.08, 0], rot: [0, degrees(angle), 0] }, () => k.plate(smooth([[0, 0], [0.14, 0.24], [0, 0.6], [-0.14, 0.24]]), 0.05, paint('#ffd0e4'), { rot: [42, 0, 0] })))
  },
})

export const GROWN = [thornArch, rose, oldTree, mushroom, menhir, coralSpire, coralFront, greatBell, lilyPad]
