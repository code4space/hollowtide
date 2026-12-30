import type { V2, V3 } from '../../kit/math.ts'
import { paint, smooth, type Material, type Rig } from '../../kit/rig.ts'
import { prop, steps, turning, type Prop } from './kit.ts'

// For those who come through the reeds: a kitchen, a roof, a hill

const TAU = Math.PI * 2
const around = (count: number, from = 0) => Array.from({ length: count }, (_, i) => from + (i / count) * TAU)
const circle = (radius: number, count = 28): V2[] => around(count).map((angle) => [Math.cos(angle) * radius, Math.sin(angle) * radius])
// Flat at both ends, which a limb is not
const drum = (k: Rig, y: number, radius: number, tall: number, material: Material) => k.plate(circle(radius), tall, material, { pos: [0, y, 0], rot: [90, 0, 0] })

const ink = paint('#1b1433')
const iron = paint('#2b2a3f', { gloss: 0.35 })
const lit = paint('#ffd66a', { glow: true })
const hot = paint('#fff6cf', { glow: true })
const brass = paint('#e8b04a', { gloss: 0.5 })
const enamel = paint('#f3e9d6', { gloss: 0.45 })
const cherry = paint('#c9434a', { gloss: 0.4 })

const ovenKnob = prop({
  id: 'ovenKnob', tall: 22, view: [0, 0, 0],
  build(k) {
    k.plate(circle(1.1), 0.2, brass)
    k.plate(circle(0.92), 0.5, iron, { round: 0.1 })
    k.box([0, 0, 0.34], [0.2, 0.86, 0.2], 0.1, enamel, [0, 0, 38])
    k.box([-0.36, 0.46, 0.56], [0.07, 0.22, 0.04], 0.02, cherry, [0, 0, 38])
  },
})

// The needle is drawn where it is needed
const ovenGauge = prop({
  id: 'ovenGauge', tall: 38, view: [0, 0, 0],
  build(k) {
    k.plate(circle(1.3), 0.3, brass, { round: 0.1 })
    k.plate(circle(1.08), 0.6, enamel)
    around(9, Math.PI).slice(0, 9).forEach((_, i) => {
      const angle = Math.PI * (1.2 - (i / 8) * 1.4)
      const warm = i > 5
      k.box([Math.cos(angle) * 0.86, Math.sin(angle) * 0.86, 0.34], [0.05, 0.14, 0.03], 0, warm ? cherry : ink, [0, 0, (angle / TAU) * 360 - 90])
    })
    k.box([0, -0.62, 0.34], [0.34, 0.1, 0.03], 0.04, cherry)
  },
})

const ovenHandle = prop({
  id: 'ovenHandle', tall: 20, view: [12, 0, 0],
  build(k) {
    k.limb([-6.6, 0, 0.8], [6.6, 0, 0.8], 0.42, 0.42, brass)
    k.both(() => {
      k.ball([6.6, 0, 0.8], 0.56, brass)
      k.limb([5.2, 0, -0.2], [5.2, 0, 0.8], 0.42, 0.34, iron)
      k.box([5.2, 0, -0.2], [0.66, 0.76, 0.16], 0.1, iron)
    })
    for (const x of [-2.4, 0, 2.4]) k.ring([x, 0, 0.8], 0.36, 0.14, paint('#a8703a', { gloss: 0.4 }), [0, 0, 90])
  },
})

const crust = paint('#b8692e', { gloss: 0.3, grain: 0.35 })
const crumb = paint('#ffe3a8', { grain: 0.35 }, ([x, y]) => (Math.sin(x * 9.1) * Math.sin(y * 8.3 + 1.2) > 0.72 ? paint('#eebf74') : null))
const LOAF: V2[] = smooth([[-0.86, -1], [0.86, -1], [1, -0.4], [1.28, 0.24], [0.96, 0.86], [0, 1.06], [-0.96, 0.86], [-1.28, 0.24], [-1, -0.4]])
const breadSlice = prop({
  id: 'breadSlice', tall: 26, view: [6, -22, 0], frames: turning(6, 2),
  build(k) {
    k.plate(LOAF, 0.5, crust, { round: 0.1 })
    k.plate(LOAF.map(([x, y]): V2 => [x * 0.82, y * 0.82]), 0.8, crumb)
    k.box([0.1, 0.06, 0.46], [0.34, 0.28, 0.1], 0.06, paint('#ffd84a', { gloss: 0.6 }), [0, 0, 14])
  },
})

const bricks = (a: string, b: string, seam: string) => paint(a, { grain: 0.35 }, ([x, y, z]) => {
  const row = Math.floor(y * 9)
  const along = ((Math.atan2(x, z) / TAU + 1) * 9 + (row % 2) * 0.5) % 1
  if ((y * 9) % 1 < 0.16 || along < 0.1) return paint(seam)
  return (row * 7 + Math.floor((Math.atan2(x, z) / TAU + 1) * 9)) % 5 === 0 ? paint(b, { grain: 0.3 }) : null
})
const stack = bricks('#a5523c', '#c4714c', '#5e2f33')
const soot = paint('#3a2c3c', { grain: 0.4 })
// One of many, on a roof nobody has seen
const smokestack = prop({
  id: 'smokestack', tall: 108, view: [9, -20, 0],
  build(k) {
    k.limb([0, 0.9, 0], [0, 6, 0], 1.02, 0.8, stack)
    drum(k, 0, 1.36, 0.9, soot)
    k.ring([0, 4.5, 0], 0.8, 0.14, iron)
    drum(k, 6.2, 0.94, 0.3, soot)
    drum(k, 6.7, 1.12, 0.7, stack)
    drum(k, 7.1, 1.2, 0.24, soot)
    drum(k, 7.16, 0.86, 0.2, ink)
    drum(k, 7.18, 0.6, 0.2, paint('#ff8a3c', { glow: true }))
    // Somebody has to climb it
    for (const y of [0.9, 1.7, 2.5, 3.3, 4.1, 5, 5.8]) k.tube([[-0.24, y, 1.02 - y * 0.03], [-0.24, y, 1.22 - y * 0.03], [0.24, y, 1.22 - y * 0.03], [0.24, y, 1.02 - y * 0.03]], 0.06, 0.06, iron)
  },
})

const pine = paint('#e6bd7c', { grain: 0.45 })
// Unlit, then black at the head
const bigMatch = prop({
  id: 'bigMatch', tall: 62, view: [0, -20, 0], frames: steps(2),
  build(k, burns) {
    k.box([0, -1.4, 0], [0.24, 3.1, 0.24], 0.05, pine)
    if (burns) k.box([0, 1.2, 0], [0.25, 0.5, 0.25], 0.05, paint('#5a3a34', { grain: 0.4 }))
    k.soft(0.1, () => {
      const head = burns ? paint('#33202c', { grain: 0.4 }) : cherry
      k.ball([0, 1.9, 0], [0.44, 0.6, 0.44], head)
      k.ball([0, 1.6, 0], [0.36, 0.36, 0.36], head)
    })
    if (burns) k.ball([0.08, 2.1, 0.26], [0.2, 0.24, 0.16], paint('#ff7a2a', { glow: true }))
  },
})
const matchbox = prop({
  id: 'matchbox', tall: 30, view: [24, -28, 0],
  build(k) {
    k.box([0, 0, 0], [1.9, 0.56, 1.2], 0.05, paint('#5a3f8f', { grain: 0.2 }))
    k.box([0, 0, 0.02], [1.7, 0.46, 1.24], 0.02, soot)
    k.box([0, 0.02, 1.22], [1.78, 0.42, 0.04], 0, paint('#7a3a34', { grain: 0.9 }))
    k.box([0.34, 0, 0], [1.86, 0.42, 1.06], 0.04, pine)
    k.box([0, 0.58, 0], [1.5, 0.03, 0.9], 0, paint('#f4d27a'))
    // A chimney with a hat of smoke
    k.box([0, 0.62, 0.2], [0.24, 0.03, 0.42], 0, cherry)
    k.ball([0.1, 0.62, -0.36], [0.42, 0.04, 0.26], paint('#b49be0'))
  },
})

const grass = paint('#6fae45', { grain: 0.5 }, ([x, y, z]) => (Math.sin(x * 13 + z * 7) * Math.sin(y * 11 + z * 9) > 0.62 ? paint('#8fd05a', { grain: 0.4 }) : null))
const shade = paint('#4a7f3c', { grain: 0.5 })
const earth = paint('#7a5338', { grain: 0.5 })
const stone = paint('#a6a9b8', { grain: 0.45 })
const clay = paint('#8d6a4a', { grain: 0.3 })
function daisies(k: Rig, spots: readonly V3[]) {
  for (const [x, y, z] of spots) {
    k.ball([x, y, z], [0.17, 0.17, 0.1], enamel)
    k.ball([x, y, z + 0.08], 0.07, brass)
  }
}
const HILL = smooth([[-5.6, -0.9], [-5.3, 0], [-3.9, 1.06], [-2, 2.1], [0, 2.44], [2, 2.1], [3.9, 1.06], [5.3, 0], [5.6, -0.9], [2, -0.9], [-2, -0.9]])
// A door, a window, and nobody in a hurry
const barrow = prop({
  id: 'barrow', tall: 92, view: [7, -8, 0],
  build(k) {
    k.plate(HILL, 2.6, grass, { round: 0.9 })
    k.soft(0.2, () => { for (let i = 0; i < 17; i++) k.ball([-5.9 + i * 0.74, -1.5, 1.9], [0.62, 0.34 + (i % 3) * 0.1, 0.5], i % 2 ? shade : earth) })
    // Round, as doors in hills are
    k.at({ pos: [-0.3, 0.34, 2.2] }, () => {
      k.ring([0, 0, 0], 1.02, 0.24, stone, [90, 0, 0])
      k.plate(circle(1), 0.2, paint('#3f6fa8', { grain: 0.3 }, ([x]) => (Math.abs(((x + 9) % 0.44) - 0.22) < 0.03 ? paint('#2b4d7a') : null)))
      k.ball([0.5, 0, 0.18], 0.12, brass)
    })
    k.at({ pos: [2.4, 0.5, 2.2] }, () => {
      k.ring([0, 0, 0], 0.5, 0.14, clay, [90, 0, 0])
      k.plate(circle(0.5, 18), 0.12, lit)
      k.ball([0, -0.1, 0.06], [0.28, 0.24, 0.06], hot)
      k.box([0, 0, 0.12], [0.5, 0.04, 0.03], 0, clay)
      k.box([0, 0, 0.12], [0.04, 0.5, 0.03], 0, clay)
    })
    // The ring on top was there first
    for (const [x, z, tall, lean] of [[-1.9, 0.5, 1.1, 8], [-1, 0.9, 1.4, -4], [0.1, 1, 1.24, 3], [1.2, 0.8, 1.46, -6], [2, 0.3, 1.06, -12], [-1.2, -0.7, 1.3, 5], [0.9, -0.8, 1.3, -3]] as const) {
      const y = 3.2 - x * x * 0.13 - z * z * 0.1
      k.box([x, y + tall * 0.36, z], [0.34, tall * 0.6, 0.26], 0.16, stone, [0, 0, lean])
      k.ball([x, y + 0.02, z + 0.16], [0.4, 0.14, 0.2], shade)
    }
    daisies(k, [[-3.6, 0.7, 2.2], [-2.3, 1.7, 2.1], [3.9, 0.3, 2.2], [1.3, 2, 2.1], [-4.7, -0.3, 2.2], [5, -0.5, 2.1], [-2, 0, 2.3], [0.9, -0.4, 2.3]])
  },
})

const leaf = paint('#7ccf4a', { gloss: 0.25 })
const vein = paint('#d8f7a0')
// Sprout, three leaves, and one more for luck
const clover = prop({
  id: 'clover', tall: 28, view: [12, -8, 0], frames: steps(3),
  build(k, t) {
    const up = 0.5 + t * 1.6
    k.tube([[0, -1, 0], [0.12, -1 + up * 0.5, 0], [0, -1 + up, 0]], 0.12, 0.09, paint('#4f9a3a'))
    const [leaves, size] = [t === 1 ? 4 : 3, t === 0 ? 0.34 : 0.86]
    around(leaves, Math.PI / 2).forEach((angle) => k.at({ pos: [0, -1 + up, 0.1], rot: [0, 0, (angle / TAU) * 360 - 90] }, () => {
      k.plate(smooth([[0, 0], [0.62, 0.5], [0.52, 1.02], [0, 0.84], [-0.52, 1.02], [-0.62, 0.5]]).map(([x, y]): V2 => [x * size, y * size]), 0.16, leaf, { round: 0.05 })
      if (t > 0) k.line([[-0.3 * size, 0.56 * size, 0.12], [0, 0.4 * size, 0.12], [0.3 * size, 0.56 * size, 0.12]], vein.color)
    }))
  },
})

const robin = paint('#8b7a6a', { grain: 0.2 })
// Lands, and is asleep at once
const moundBird = prop({
  id: 'moundBird', tall: 20, view: [6, -40, 0], frames: steps(2),
  build(k, asleep) {
    k.soft(0.12, () => {
      k.ball([0, 0, 0], [0.8, 0.72, 0.92], robin)
      k.ball([0, asleep ? 0.52 : 0.86, 0.4], 0.52, robin)
    })
    k.ball([0, -0.06, 0.5], [0.6, 0.6, 0.56], paint('#ff9a5a'))
    k.cone([0, asleep ? 0.44 : 0.84, 0.84], [0, asleep ? 0.3 : 0.84, 1.24], 0.12, brass)
    for (const x of [-0.24, 0.24]) k.ball([x, asleep ? 0.62 : 0.98, 0.84], asleep ? [0.12, 0.03, 0.04] : 0.09, ink)
    k.plate([[-0.3, 0], [0.3, 0], [0.24, -1], [-0.24, -1]], 0.12, robin, { pos: [0, 0.1, -0.8], rot: [asleep ? 60 : 40, 0, 0] })
    k.both(() => k.ball([0.7, asleep ? -0.06 : 0.02, -0.1], [0.22, 0.5, 0.66], paint('#6d5e54')))
  },
})

export const REED: Prop[] = [ovenKnob, ovenGauge, ovenHandle, breadSlice, smokestack, bigMatch, matchbox, barrow, clover, moundBird]
