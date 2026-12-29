import type { V2, V3 } from '../../kit/math.ts'
import { paint, smooth, type Material, type Rig } from '../../kit/rig.ts'
import { prop, steps, type Prop } from './kit.ts'

// For those who fell out of the sky: a line, a lens, a tune, a toy, a clatter, a purse, the last lamps

const TAU = Math.PI * 2
const around = (count: number, from = 0) => Array.from({ length: count }, (_, i) => from + (i / count) * TAU)
const circle = (radius: number, count = 28): V2[] => around(count).map((angle) => [Math.cos(angle) * radius, Math.sin(angle) * radius])
// Flat at both ends, which a limb is not
const drum = (k: Rig, y: number, radius: number, tall: number, material: Material) => k.plate(circle(radius), tall, material, { pos: [0, y, 0], rot: [90, 0, 0] })

const ink = paint('#1b1433')
const brass = paint('#e8b04a', { gloss: 0.55 })
const oldBrass = paint('#b57a34', { gloss: 0.4 })
const steel = paint('#8e9ab8', { gloss: 0.5 })
const white = paint('#fffaf0', { gloss: 0.4 })
const glow = paint('#fff6cf', { glow: true })

const bakelite = paint('#24584f', { gloss: 0.6 })
const bakeliteDark = paint('#173d3c', { gloss: 0.5 })
function handset(k: Rig) {
  k.tube([[-1.3, 0, 0], [-0.8, 0.26, 0], [0, 0.36, 0], [0.8, 0.26, 0], [1.3, 0, 0]], 0.24, 0.24, bakelite)
  k.both(() => {
    k.limb([1.3, 0.12, 0], [1.42, -0.42, 0], 0.36, 0.52, bakelite)
    k.ring([1.43, -0.46, 0], 0.4, 0.12, brass, [0, 0, 12])
  })
}
// It rests, it hops one way, it hops the other, and somebody has picked up
const telephone = prop({
  id: 'telephone', tall: 48, view: [10, -16, 0], frames: steps(4),
  build(k, t) {
    const state = Math.round(t * 3)
    const tilt = state === 1 ? 7 : state === 2 ? -7 : 0
    k.at({ rot: [0, 0, tilt] }, () => {
      k.plate(smooth([[-1.5, -1.2], [1.5, -1.2], [1.3, -0.5], [0.72, 0.5], [-0.72, 0.5], [-1.3, -0.5]], 3), 1.5, bakelite, { round: 0.14 })
      k.box([0, -1.3, 0], [1.6, 0.14, 0.94], 0.08, bakeliteDark)
      k.at({ pos: [0, -0.4, 0.82], rot: [-14, 0, 0] }, () => {
        k.plate(circle(0.68), 0.14, brass)
        around(8, 0.5).forEach((angle) => k.ball([Math.cos(angle) * 0.46, Math.sin(angle) * 0.46, 0.08], 0.12, ink))
        k.ball([0, 0, 0.1], 0.18, white)
      })
      k.both(() => k.limb([0.6, 0.5, 0], [0.8, 0.9, 0], 0.16, 0.12, brass))
      if (state < 3) k.at({ pos: [0, 1.02 + (state ? 0.24 : 0), 0], rot: [0, 0, tilt * 1.6] }, () => handset(k))
    })
    if (state === 1 || state === 2) k.both((side) => k.line([[1.9, 0.9 + side * 0.1, 0.2], [2.2, 1.3, 0.2]], '#fff6cf', [0, 0, 1], 1))
  },
})
const receiver = prop({ id: 'receiver', tall: 26, view: [14, -10, 0], build: (k) => k.at({ rot: [0, 0, 0] }, () => handset(k)) })

const plate = paint('#f0e6cc', { gloss: 0.35 })
const HOLES = 10
const holeAt = (i: number, far: number): V2 => { const angle = (0.98 - (i / (HOLES + 2)) * 0.98) * TAU; return [Math.cos(angle) * far, Math.sin(angle) * far] }
// What turns, over what stays
const bigDial = prop({
  id: 'bigDial', tall: 84, view: [0, 0, 0],
  build(k) {
    k.plate(circle(2, 44), 0.3, brass, { round: 0.08 })
    Array.from({ length: HOLES }, (_, i) => holeAt(i, 1.44)).forEach(([x, y]) => {
      k.ring([x, y, 0.26], 0.36, 0.09, oldBrass, [90, 0, 0])
      k.plate(circle(0.34, 16).map(([u, v]): V2 => [u + x, v + y]), 0.5, bakeliteDark)
    })
    k.ring([0, 0, 0.26], 0.86, 0.08, oldBrass, [90, 0, 0])
    k.plate(circle(0.8), 0.56, plate)
    // A scorpion where the number should be
    k.tube([[-0.3, -0.3, 0.32], [0.14, -0.3, 0.32], [0.42, -0.04, 0.32], [0.34, 0.34, 0.32], [0, 0.48, 0.32], [-0.2, 0.3, 0.32]], 0.13, 0.06, bakelite)
    k.ball([-0.36, -0.28, 0.32], [0.24, 0.18, 0.1], bakelite)
    for (const y of [-0.06, -0.52]) k.tube([[-0.46, -0.28, 0.32], [-0.66, y, 0.32]], 0.07, 0.09, bakelite)
  },
})
const dialPlate = prop({
  id: 'dialPlate', tall: 100, view: [0, 0, 0],
  build(k) {
    k.plate(circle(2.36, 44), 0.3, bakelite, { round: 0.12 })
    k.ring([0, 0, 0.26], 2.2, 0.1, brass, [90, 0, 0])
    k.plate(circle(2, 40), 0.62, plate)
    Array.from({ length: HOLES }, (_, i) => holeAt(i, 1.44)).forEach(([x, y], i) => k.box([x, y, 0.34], [0.06 + (i % 3) * 0.05, 0.16, 0.03], 0.02, ink))
  },
})

const iris = paint('#3fa9e8', { glow: true })
const LENS = [0.12, 0.5, 1, 0.3]
// An eye that has all the time in the world, and then narrows
const bigLens = prop({
  id: 'bigLens', tall: 66, view: [0, 0, 0], frames: LENS.map((t) => ({ t })),
  build(k, open) {
    k.plate(circle(2.1, 40), 0.7, brass, { round: 0.14 })
    k.ring([0, 0, 0.5], 1.96, 0.15, oldBrass, [90, 0, 0])
    around(12).forEach((angle) => k.ball([Math.cos(angle) * 1.92, Math.sin(angle) * 1.92, 0.62], 0.12, white))
    k.plate(circle(1.76, 36), 1.06, paint('#dff3ff', { gloss: 0.8 }))
    k.plate(circle(1.2, 30), 1.14, iris)
    k.plate(circle(0.98, 28), 1.22, paint('#1f6fb8', { glow: true }))
    k.plate(circle(0.26 + (1 - open) * 0.36, 22), 1.3, ink)
    const shut = 1 - open
    // Blades close in from the rim
    around(8).forEach((angle) => k.at({ rot: [0, 0, (angle / TAU) * 360] }, () => k.plate([[1.84, -0.9], [1.84, 0.9], [1.84 - shut * 1.24, 0.5], [1.84 - shut * 1.4, -0.3]], 1.4, paint('#8a5a2c', { gloss: 0.3 }))))
    if (open > 0.4) k.ball([-0.5, 0.56, 0.7], [0.26, 0.26, 0.06], paint('#ffffff', { glow: true }))
    k.tube([[-1.3, 0.9, 0.78], [-0.9, 1.3, 0.78], [-0.3, 1.52, 0.78]], 0.08, 0.05, paint('#ffffff', { glow: true }))
  },
})

const reed = paint('#d9a24a', { gloss: 0.35, grain: 0.3 })
const wing = paint('#7fe0a0', { glow: true })
const wingLight = paint('#d6ffe0', { glow: true })
// Plain, with a flag, and one that is somebody
const windNote = prop({
  id: 'windNote', tall: 36, view: [4, -10, 0], frames: steps(3),
  build(k, t) {
    const somebody = t === 1
    k.ball([0, -1.3, 0], [0.68, 0.5, 0.42], somebody ? paint('#1f8f6a', { gloss: 0.5 }) : reed, [0, 0, 18])
    k.limb([0.56, -1.14, 0], [0.56, 1.5, 0], 0.13, 0.11, reed)
    if (t > 0) k.plate(smooth([[0, 0], [0.8, -0.44], [1, -1.2], [0.66, -0.9], [0, -0.66]]), 0.12, wing, { pos: [0.6, 1.5, 0] })
    if (!somebody) return
    for (const x of [-0.26, 0.16]) k.ball([x, -1.12, 0.36], [0.17, 0.19, 0.1], paint('#fff6cf', { glow: true }))
    for (const x of [-0.22, 0.2]) k.ball([x, -1.12, 0.46], 0.08, ink)
    k.at({ pos: [-0.4, -0.86, -0.1] }, () => {
      for (const turn of [16, 48]) k.plate(smooth([[0, 0], [-0.7, 0.26], [-1.5, 0.12], [-0.8, -0.16]]), 0.08, wingLight, { rot: [0, 0, -turn] })
    })
  },
})

const toy = paint('#ffd24a', { gloss: 0.4 })
const spokes = (far: number, near: number): V2[] => around(10, Math.PI / 2).map((angle, i) => [Math.cos(angle) * (i % 2 ? near : far), Math.sin(angle) * (i % 2 ? near : far)])
// Well loved. Mind the teeth marks
const chewedStar = prop({
  id: 'chewedStar', tall: 40, view: [4, -12, 0], frames: Array.from({ length: 4 }, (_, i): { turn: V3 } => ({ turn: [0, 0, i * 18] })),
  build(k) {
    k.soft(0.16, () => {
      k.plate(smooth(spokes(1.9, 1), 3), 0.5, toy, { round: 0.2 })
      k.ball([0, 0, 0], [0.92, 0.92, 0.6], toy)
    })
    k.plate(spokes(0.9, 0.46), 1.16, glow)
    // One tip is shorter than the others
    for (const [x, y] of [[1.16, 1.0], [1.44, 0.72], [-1.3, -1.1], [-0.96, -1.44]] as const) k.ball([x, y, 0.2], [0.17, 0.17, 0.24], paint('#a86a24'))
    k.line([[-0.62, 0.86, 0.5], [-0.42, 1.06, 0.5]], '#b06a20')
  },
})

const pelt = paint('#3f5fd0', { grain: 0.3, light: '#a8c4ff', shade: '#1a2468' }, ([x, y, z]) => (Math.sin(x * 23 + z * 9) * Math.sin(y * 19 + z * 7) > 0.93 ? paint('#e6f0ff', { glow: true }) : null))
const farPelt = paint('#2c429c', { grain: 0.3, light: '#5a78d8', shade: '#141a50' })
const starlight = paint('#ffffff', { glow: true })
type Joints = Readonly<Record<'nose' | 'brow' | 'neck' | 'chest' | 'back' | 'hip' | 'tail' | 'tip' | 'elbow' | 'paw' | 'elbow2' | 'paw2' | 'knee' | 'heel' | 'knee2' | 'heel2', V2>>
const SITTING: Joints = {
  nose: [1.9, 1.62], brow: [1.14, 2.02], neck: [0.7, 1.36], chest: [0.8, 0.5], back: [0, 0.5], hip: [-0.8, -0.5], tail: [-1.6, -0.86], tip: [-2.36, -0.1],
  elbow: [0.86, -0.4], paw: [1.04, -1.36], elbow2: [0.6, -0.4], paw2: [0.66, -1.36], knee: [0, -0.86], heel: [0.2, -1.36], knee2: [-0.3, -0.9], heel2: [-0.2, -1.36],
}
const TUCKED: Joints = {
  nose: [2.3, 1.02], brow: [1.72, 1.56], neck: [1.16, 0.96], chest: [0.9, 0.1], back: [0, 0.86], hip: [-0.96, 0.4], tail: [-1.7, 0.7], tip: [-2.4, 0.84],
  elbow: [0.84, -0.66], paw: [0.2, -1.1], elbow2: [1.1, -0.66], paw2: [0.62, -1.24], knee: [-0.4, -0.4], heel: [0.24, -0.86], knee2: [-0.7, -0.5], heel2: [-0.1, -1.06],
}
const LEAPING: Joints = {
  nose: [2.62, 1.3], brow: [2.02, 1.76], neck: [1.44, 1.1], chest: [1.2, 0.3], back: [0.1, 0.8], hip: [-1.16, 0.6], tail: [-1.86, 1.16], tip: [-2.36, 1.9],
  elbow: [1.9, 0], paw: [2.8, 0.3], elbow2: [1.7, -0.3], paw2: [2.5, -0.44], knee: [-1.76, -0.06], heel: [-2.7, -0.3], knee2: [-1.4, -0.3], heel2: [-2.2, -0.8],
}
const halfway = (a: Joints, z: Joints) => Object.fromEntries(Object.entries(a).map(([name, [x, y]]) => [name, [(x + z[name as keyof Joints][0]) / 2, (y + z[name as keyof Joints][1]) / 2]])) as unknown as Joints
const DOG = [SITTING, TUCKED, halfway(TUCKED, LEAPING), LEAPING]
const BONES: readonly (readonly (keyof Joints)[])[] = [['nose', 'brow', 'neck', 'back', 'hip', 'tail', 'tip'], ['neck', 'chest', 'elbow', 'paw'], ['chest', 'back'], ['hip', 'knee', 'heel']]
// Sits, gathers, is on its way, and is as long as the sky
const starDog = prop({
  id: 'starDog', tall: 84, view: [0, 0, 0], frames: steps(DOG.length),
  build(k, t) {
    const j = DOG[Math.round(t * (DOG.length - 1))]!
    const at = (name: keyof Joints, z = 0): V3 => [j[name][0], j[name][1], z]
    k.soft(0.12, () => {
      k.tube([at('hip', -0.4), at('knee2', -0.44), at('heel2', -0.44)], 0.44, 0.19, farPelt)
      k.tube([at('chest', -0.36), at('elbow2', -0.4), at('paw2', -0.4)], 0.36, 0.2, farPelt)
    })
    k.soft(0.24, () => {
      k.tube([at('chest'), at('back'), at('hip')], 0.72, 0.58, pelt)
      k.tube([at('neck'), at('chest')], 0.52, 0.62, pelt)
      k.ball(at('brow'), [0.7, 0.62, 0.54], pelt)
      k.limb(at('brow'), at('nose'), 0.42, 0.29, pelt)
      k.tube([at('brow'), at('neck')], 0.46, 0.5, pelt)
      k.tube([at('hip'), at('tail'), at('tip')], 0.26, 0.12, pelt)
    })
    k.soft(0.12, () => {
      k.tube([at('hip', 0.36), at('knee', 0.42), at('heel', 0.42)], 0.5, 0.2, pelt)
      k.tube([at('chest', 0.32), at('elbow', 0.4), at('paw', 0.4)], 0.4, 0.21, pelt)
    })
    // The ear is late, as ears are
    const [x, y] = j.brow
    k.tube([[x - 0.16, y + 0.24, 0.44], [x - 0.66, y - 0.06 + t * 0.3, 0.6], [x - 0.74, y - 0.78 + t * 0.7, 0.54]], 0.26, 0.36, farPelt)
    k.ball([j.nose[0] + 0.18, j.nose[1] + 0.06, 0.1], 0.15, ink)
    k.ball([x + 0.26, y + 0.12, 0.46], [0.12, 0.15, 0.08], starlight)
    // Somebody once drew lines from star to star
    for (const names of BONES) k.tube(names.map((name) => at(name, 0.86)), 0.035, 0.035, paint('#cfe0ff', { glow: true }))
    for (const name of ['nose', 'neck', 'chest', 'back', 'hip', 'tail', 'tip', 'elbow', 'paw', 'knee', 'heel'] as const) {
      const [u, v] = j[name]
      const big = name === 'hip' || name === 'neck' || name === 'tip' ? 0.26 : 0.17
      k.ball([u, v, 0.9], [big, big * 0.3, 0.05], starlight)
      k.ball([u, v, 0.9], [big * 0.3, big, 0.05], starlight)
    }
  },
})

const enamel = paint('#5a9fd4', { gloss: 0.5 })
const rust = paint('#a8502c', { grain: 0.4 })
const china = paint('#f6f0e4', { gloss: 0.5 }, ([, y]) => (Math.abs(y - 0.3) < 0.1 ? paint('#3f6fc4', { gloss: 0.4 }) : null))
const KITCHEN: readonly ((k: Rig) => void)[] = [
  (k) => { drum(k, -0.1, 1.06, 1.5, enamel); drum(k, 0.7, 1.16, 0.18, white); drum(k, 0.74, 0.92, 0.18, ink); k.both(() => k.ring([1.2, 0.2, 0], 0.32, 0.11, white, [90, 0, 0])) },
  (k) => { for (const y of [-0.8, -0.44, -0.08, 0.28]) { k.ball([y * 0.2, y, 0], [1.3, 0.16, 1.3], china); k.ring([y * 0.2, y + 0.08, 0], 1.2, 0.07, paint('#3f6fc4')) } },
  (k) => { k.ball([0, -0.2, 0], [1.02, 0.86, 0.94], paint('#c9434a', { gloss: 0.5 })); k.ball([0, 0.68, 0], [0.56, 0.18, 0.56], paint('#c9434a', { gloss: 0.5 })); k.ball([0, 0.94, 0], 0.15, brass); k.tube([[0.86, -0.3, 0], [1.4, 0.1, 0], [1.6, 0.7, 0]], 0.24, 0.13, paint('#c9434a', { gloss: 0.5 })); k.ring([-1.12, -0.1, 0], 0.46, 0.12, brass, [90, 0, 0]) },
  (k) => { k.ball([0, 0, 0], [1.3, 0.34, 1.3], steel); k.ring([0, -0.1, 0], 1.24, 0.1, white); k.ball([0, 0.4, 0], 0.22, ink) },
  (k) => { k.limb([-0.2, 0, 0], [1.9, 0.1, 0], 0.13, 0.17, rust); k.ball([-0.9, 0, 0], [0.96, 0.3, 0.9], ink); k.ring([-0.9, 0.12, 0], 0.84, 0.12, steel) },
]
// A pot, plates, a teapot, a lid and a pan. One frame each
const crockery = prop({ id: 'crockery', tall: 30, view: [16, -18, 0], frames: steps(KITCHEN.length), build: (k, t) => KITCHEN[Math.round(t * (KITCHEN.length - 1))]!(k) })

// Upside down it is a hat
const bucket = prop({
  id: 'bucket', tall: 42, view: [-6, -16, 0],
  build(k) {
    for (let i = 0; i < 14; i++) drum(k, i * 0.16 - 1, 1.36 - i * 0.03, 0.18, paint(i === 4 || i === 9 ? '#6d7894' : '#9aa7c0', { gloss: 0.5 }))
    drum(k, -1.1, 1.5, 0.2, steel)
    drum(k, 1.2, 0.8, 0.1, paint('#7d89a6', { gloss: 0.4 }))
    k.tube([[-1.36, -0.8, 0.3], [-1.2, -1.6, 0.9], [0, -1.9, 1.3], [1.2, -1.6, 0.9], [1.36, -0.8, 0.3]], 0.1, 0.1, brass)
  },
})

const hide = paint('#7d6478', { grain: 0.55 })
const lining = paint('#4a3652', { grain: 0.3 })
const seam = paint('#5d4860', { grain: 0.4 })
// Flat, fuller, full, much too full, and open
const pouch = prop({
  id: 'pouch', tall: 98, view: [7, -10, 0], frames: [0, 0.34, 0.67, 1, 2].map((t) => ({ t })),
  build(k, t) {
    const full = Math.min(1, t)
    const open = t > 1 ? 1 : 0
    const wide = 1.5 + full * 0.9
    const top = 0.9 + full * 0.5
    k.soft(0.4, () => {
      k.ball([0, -0.9, 0], [wide, 1.1 + full * 0.5, 0.9 + full * 0.8], hide)
      k.ball([0, -0.1 + full * 0.3, 0], [wide * 0.78, 1, 0.8 + full * 0.5], hide)
    })
    for (const x of [-0.5, 0]) k.tube([[x * wide * 0.7, top, 0.7], [x * wide * 1.1, 0, 0.94 + full * 0.72], [x * wide * 1.2, -1.2, 0.86 + full * 0.8]], 0.06, 0.05, seam)
    // A patch that has been there for years
    k.at({ pos: [wide * 0.36, -1, 0.84 + full * 0.8], rot: [8, 20, 8] }, () => {
      k.box([0, 0, 0], [0.46, 0.44, 0.16], 0.06, paint('#4aa39a', { grain: 0.3 }))
      for (const [x, y] of [[-0.3, 0.3], [0, 0.32], [0.3, 0.3], [-0.3, -0.3], [0, -0.32], [0.3, -0.3]] as const) k.box([x, y, 0.17], [0.09, 0.04, 0.03], 0, paint('#f6e7c6'))
    })
    const rim = wide * 0.74
    if (open) {
      k.ball([0, top - 0.06, 0], [rim, 0.3, 0.9], lining)
      k.ball([0, top + 0.04, 0.05], [rim * 0.74, 0.2, 0.62], paint('#ffd84a', { glow: true }))
      k.ball([0, top + 0.1, 0.1], [rim * 0.46, 0.16, 0.4], glow)
    }
    // The clasp, two halves and a kiss
    for (const way of [-1, 1]) k.at({ pos: [0, top, 0], rot: [way * open * 52, 0, 0] }, () => {
      k.tube([[-rim, -0.1, way * 0.1], [-rim * 0.9, 0.3, way * 0.12], [0, 0.44, way * 0.12], [rim * 0.9, 0.3, way * 0.12], [rim, -0.1, way * 0.1]], 0.17, 0.17, brass)
      k.limb([way * 0.24, 0.5, way * 0.1], [way * -0.14, 0.92, way * 0.1], 0.12, 0.1, brass)
      k.ball([way * -0.2, 1.1, way * 0.12], 0.32, brass)
    })
  },
})
const amber = paint('#ffd84a', { glow: true })
const chargeCube = prop({
  id: 'chargeCube', tall: 18, view: [22, 0, 0], frames: Array.from({ length: 4 }, (_, i): { turn: V3 } => ({ turn: [0, i * 22.5 + 12, 0] })),
  build(k) {
    k.box([0, 0, 0], [0.8, 0.8, 0.8], 0.06, amber)
    k.box([0, 0, 0], [0.54, 0.54, 0.84], 0.04, glow)
    k.box([0, 0, 0], [0.84, 0.54, 0.54], 0.04, glow)
    for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) k.box([x, 0, z], [0.1, 0.86, 0.1], 0.02, oldBrass)
    for (const y of [-0.84, 0.84]) k.box([0, y, 0], [0.88, 0.1, 0.88], 0.03, brass)
  },
})

const LAMPS: readonly ((k: Rig, on: boolean) => void)[] = [
  // Of paper, from a feast
  (k, on) => {
    k.ball([0, 0, 0], [1, 0.9, 1], on ? paint('#ff9a4a', { glow: true }, ([, y]) => (Math.abs(((y + 4) % 0.42) - 0.21) < 0.05 ? paint('#d8602e', { glow: true }) : null)) : paint('#4a3a5c', { grain: 0.2 }))
    if (on) k.ball([0, -0.1, 0.5], [0.46, 0.44, 0.6], paint('#ffe27a', { glow: true }))
    k.ring([0, 0.86, 0], 0.4, 0.14, ink)
    k.ring([0, -0.86, 0], 0.4, 0.14, ink)
    k.limb([0, -0.9, 0], [0, -1.6, 0], 0.1, 0.16, on ? paint('#c9434a') : paint('#3f2f4a'))
  },
  // From the deck of a ship
  (k, on) => {
    k.limb([0, -0.6, 0], [0, 0.6, 0], 0.72, 0.6, on ? paint('#ffe27a', { glow: true }) : paint('#35415e', { gloss: 0.5 }))
    if (on) k.ball([0, -0.1, 0.4], [0.34, 0.5, 0.4], glow)
    k.ring([0, -0.8, 0], 0.62, 0.22, steel)
    k.ring([0, 0.76, 0], 0.5, 0.2, steel)
    k.cone([0, 0.8, 0], [0, 1.5, 0], 0.62, steel)
    around(4, 0.5).forEach((angle) => k.limb([Math.cos(angle) * 0.8, -0.7, Math.sin(angle) * 0.8], [Math.cos(angle) * 0.68, 0.7, Math.sin(angle) * 0.68], 0.06, 0.06, steel))
    k.ring([0, 1.6, 0], 0.26, 0.08, steel, [90, 0, 0])
  },
  // From a street, somewhere
  (k, on) => {
    k.plate([[-0.56, -0.9], [0.56, -0.9], [0.92, 0.6], [-0.92, 0.6]], 1.1, on ? paint('#fff0b8', { glow: true }) : paint('#2f3a58', { gloss: 0.5 }))
    if (on) k.ball([0, -0.2, 0.6], [0.3, 0.44, 0.1], paint('#ffffff', { glow: true }))
    k.box([0, 0.7, 0], [1.06, 0.12, 0.74], 0.04, ink)
    k.cone([0, 0.78, 0], [0, 1.44, 0], 0.7, ink)
    k.box([0, -1, 0], [0.66, 0.12, 0.62], 0.04, ink)
    k.box([0, -0.16, 0.58], [0.05, 0.74, 0.03], 0, ink)
  },
]
// Three kinds, each lit and then not
const lampKinds = prop({
  id: 'lampKinds', tall: 34, view: [6, -14, 0], frames: Array.from({ length: LAMPS.length * 2 }, (_, i) => ({ t: i })),
  build: (k, t) => LAMPS[Math.floor(t / 2)]!(k, t % 2 === 0),
})

const cord = paint('#f0c25a', { gloss: 0.45 })
// Tied, and that is that
const stringBow = prop({
  id: 'stringBow', tall: 24, view: [0, 0, 0],
  build(k) {
    k.both(() => {
      k.tube([[0, 0, 0], [0.7, 0.62, 0], [1.4, 0.56, 0], [1.44, -0.02, 0], [0.8, -0.2, 0], [0, 0, 0]], 0.17, 0.17, cord)
      k.tube([[0, -0.1, 0.06], [0.44, -0.7, 0.06], [0.56, -1.3, 0.06]], 0.15, 0.13, cord)
      k.ball([0.58, -1.44, 0.06], [0.2, 0.24, 0.18], brass)
    })
    k.ball([0, 0, 0.12], 0.3, cord)
  },
})
const night = paint('#2c2358', { grain: 0.2 })
const nightLight = paint('#6a55b8', { grain: 0.2 })
// Small, for what it holds
const cloakHand = prop({
  id: 'cloakHand', tall: 30, view: [0, 0, 0],
  build(k) {
    k.soft(0.12, () => {
      k.tube([[2.9, -0.5, -0.2], [1.8, -0.2, 0], [0.7, 0, 0]], 1.16, 0.62, night)
      k.ball([0, 0, 0], [0.74, 0.66, 0.5], nightLight)
    })
    // Four fingers over the cord
    for (const [y, x] of [[0.52, -0.36], [0.18, -0.52], [-0.18, -0.5], [-0.52, -0.32]] as const) k.limb([0.1, y, 0.42], [x, y, 0.44], 0.2, 0.2, paint('#8f78e0', { grain: 0.15 }))
    k.ring([0.86, -0.02, 0], 0.62, 0.18, cord, [0, 0, 90])
  },
})

export const ORRERY: Prop[] = [
  telephone, receiver, bigDial, dialPlate, bigLens, windNote, chewedStar, starDog, crockery, bucket, pouch, chargeCube, lampKinds, stringBow, cloakHand,
]
