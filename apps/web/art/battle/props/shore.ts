import type { V2, V3 } from '../../kit/math.ts'
import { paint, smooth, type Material, type Rig } from '../../kit/rig.ts'
import { prop, steps, type Prop } from './kit.ts'

const TAU = Math.PI * 2
const around = (count: number) => Array.from({ length: count }, (_, i) => (i / count) * TAU)
const near = (x: number, y: number, [a, b]: V2, reach: number) => Math.hypot(x - a, y - b) < reach

const brass = paint('#e0a63c', { gloss: 0.4 })
const iron = paint('#46506e', { gloss: 0.4 })
const snow = paint('#f4f8ff')
const ink = '#2b2140'
const scarlet = paint('#e2503f', { gloss: 0.25 })
const chalk = paint('#fff6e6', { gloss: 0.2 })

// A wall of revolution, open at the top
const bowl = (k: Rig, wall: readonly V2[], thick: number, look: Material) => wall.forEach(([radius, y]) => k.ring([0, y, 0], radius, thick, look))

const crystal = paint('#cbe8f8', { gloss: 0.55 })
const crystalDeep = paint('#8fc3e6', { gloss: 0.5 })
const CUP: V2[] = [[0.1, 0.8], [0.22, 0.86], [0.31, 0.95], [0.37, 1.06], [0.41, 1.18], [0.43, 1.3], [0.44, 1.42], [0.44, 1.54]]
const goblet = prop({
  id: 'goblet', tall: 40, view: [16, 0, 0], frames: steps(2),
  build(k, broken) {
    k.ball([0, 0.05, 0], [0.42, 0.07, 0.42], crystal)
    k.limb([0, 0.08, 0], [0, 0.74, 0], 0.06, 0.06, crystalDeep)
    k.ball([0, 0.44, 0], 0.11, brass)
    k.soft(0.14, () => bowl(k, broken ? CUP.slice(0, 4) : CUP, 0.07, crystal))
    if (broken) around(7).forEach((angle, i) => k.cone([Math.cos(angle) * 0.37, 1.04, Math.sin(angle) * 0.37], [Math.cos(angle) * 0.43, 1.18 + (i % 3) * 0.13, Math.sin(angle) * 0.43], 0.09, crystal))
    else {
      k.ball([0, 1.36, 0], [0.38, 0.05, 0.38], paint('#ff9ec4', { gloss: 0.3 }))
      k.ring([0, 1.6, 0], 0.44, 0.045, brass)
    }
  },
})

const plank = paint('#4b332c')
const rotten = paint('#7b5a42', { grain: 0.35 }, ([x, y]) => (Math.abs(((y + 4) % 0.26) - 0.13) < 0.03 || Math.abs(((x + 9 + Math.floor((y + 4) / 0.26) * 0.37) % 0.9) - 0.1) < 0.03 ? plank : null))
const rib = paint('#5f4336', { grain: 0.3 })
const ghost = paint('#7df0c0', { glow: true })
const weed = paint('#3f8a5c', { grain: 0.2 })
const canvas = paint('#d9cfae', { grain: 0.2 }, ([x, y]) => (Math.abs(Math.hypot(x - 0.05, y - 0.62) - 0.26) < 0.07 ? paint('#4fae92') : null))
// Half a ship, and the sea has kept the rest
const hull = prop({
  id: 'hull', tall: 104, view: [8, -14, 0],
  build(k) {
    k.plate([[-1.7, 0.34], [-1.36, 0.16], [-1.62, -0.06], [-1.28, -0.24], [-1.4, -0.52], [0.9, -0.62], [1.6, -0.3], [2.1, 0.3], [2.42, 1.02], [2.1, 1], [1.3, 0.6], [0.3, 0.44], [-0.6, 0.4]], 0.9, rotten)
    k.tube([[1.3, 0.62, 0.46], [2.1, 1.02, 0.44], [2.44, 1.06, 0.2]], 0.07, 0.06, brass)
    for (const [x, tall] of [[-1.5, 0.9], [-1.86, 0.62], [-2.18, 0.36]] as const) k.both(() => k.tube([[x, -0.5, 0.1], [x - 0.04, -0.3, 0.44], [x, 0.1, 0.5], [x + 0.06, tall, 0.42]], 0.085, 0.05, rib))
    k.limb([-2.3, -0.52, 0], [-1, -0.56, 0], 0.1, 0.12, rib)
    for (const [x, y, size] of [[-0.62, -0.06, 0.26], [0.4, 0.04, 0.19]] as const) {
      k.ball([x, y, 0.44], [size * 1.2, size, 0.06], paint('#1c1426'))
      k.ball([x + 0.04, y - 0.02, 0.48], [size * 0.42, size * 0.34, 0.05], ghost)
    }
    k.box([1.16, -0.06, 0.5], [0.34, 0.07, 0.04], 0.02, rib, [0, 0, 24])
    k.box([1.12, 0.06, 0.52], [0.32, 0.07, 0.04], 0.02, rib, [0, 0, -14])
    k.limb([0.2, 0.3, 0], [0.02, 2.2, 0], 0.1, 0.075, rib)
    k.cone([0.02, 2.16, 0], [0.12, 2.52, 0], 0.08, rib)
    k.limb([-0.86, 1.98, 0.08], [0.98, 2.16, 0.08], 0.055, 0.045, rib)
    k.plate([[-0.76, 1.3], [-0.7, 0.62], [-0.46, 0.78], [-0.3, 0.34], [-0.06, 0.6], [0.2, 0.22], [0.42, 0.56], [0.66, 0.4], [0.84, 1.46]], 0.05, canvas, { pos: [0.02, 0.66, 0.16], rot: [4, 0, 0] })
    for (const [x, y, long] of [[-1.1, 0.34, 0.5], [0.72, 0.5, 0.62], [1.7, 0.6, 0.44]] as const) k.tube([[x, y, 0.5], [x - 0.06, y - long * 0.5, 0.54], [x + 0.06, y - long, 0.5]], 0.07, 0.03, weed)
    for (const [x, y] of [[-0.2, -0.46], [0.02, -0.4], [0.96, -0.42], [-1.06, -0.42], [1.5, -0.12]] as const) k.ball([x, y, 0.47], 0.075, chalk)
  },
})

const rust = paint('#8a5a48')
const forged = paint('#59648a', { gloss: 0.45, grain: 0.15 }, ([x, y]) => (Math.sin(x * 9 + y * 5) * Math.sin(y * 7) > 0.72 ? rust : null))
const anchor = prop({
  id: 'anchor', tall: 68, view: [6, -16, 0],
  build(k) {
    k.ring([0, 2.42, 0], 0.22, 0.075, iron, [90, 0, 0])
    k.limb([0, 0.16, 0], [0, 2.2, 0], 0.17, 0.12, forged)
    k.limb([-0.66, 1.92, 0], [0.66, 1.92, 0], 0.095, 0.095, forged)
    k.both(() => {
      k.ball([0.7, 1.92, 0], 0.14, brass)
      k.tube([[0, 0.1, 0], [0.5, 0.16, 0], [0.9, 0.46, 0], [1.1, 0.9, 0]], 0.18, 0.1, forged)
      k.plate([[0, 0.42], [0.3, -0.12], [0.02, 0], [-0.3, -0.12]], 0.16, forged, { pos: [1.14, 0.98, 0], rot: [0, 0, -14] })
    })
    k.cone([0, 0.12, 0], [0, -0.16, 0], 0.2, forged)
  },
})

const fleece = paint('#fbfcff', {}, ([, y]) => (y < -0.5 ? paint('#c9d3f0') : null))
const PUFFS: readonly (readonly [number, number, number])[] = [[-1.5, 0.04, 0.42], [-1, 0.26, 0.56], [-0.42, 0.52, 0.66], [0.32, 0.58, 0.7], [0.96, 0.32, 0.6], [1.5, 0.04, 0.44], [-0.6, -0.04, 0.56], [0.1, -0.06, 0.62], [0.74, -0.06, 0.54]]
// Awake, content, and from behind
const cloud = prop({
  id: 'cloud', tall: 58, view: [4, 0, 0], frames: steps(3),
  build(k, t) {
    k.soft(0.08, () => PUFFS.forEach(([x, y, size], i) => k.ball([x, y, i > 5 ? 0.3 : 0], [size, size * 0.88, size * 0.8], fleece)))
    if (t === 1) return
    k.both(() => {
      if (t === 0) k.eye([0.36, 0.22, 0.86], [0.1, 0, 1], [0.17, 0.21], { iris: '#2f4f9f' })
      else k.line([[0.22, 0.18, 0.94], [0.3, 0.29, 0.94], [0.44, 0.29, 0.92], [0.52, 0.18, 0.9]], ink, [0, 0, 1], 2)
      k.ball([0.64, 0, 0.74], [0.15, 0.08, 0.06], paint('#ffb3c6'))
    })
    k.line([[-0.12, 0.04, 0.96], [-0.05, -0.03, 0.96], [0.05, -0.03, 0.96], [0.12, 0.04, 0.96]], ink)
  },
})

const ice = paint('#8fd0ee', { gloss: 0.4 }, ([x, y]) => (Math.abs(x * 0.7 + y - 0.3) < 0.05 ? paint('#d8f3ff') : null))
const floe = prop({
  id: 'floe', tall: 34, view: [27, 14, 0],
  build(k) {
    const slab: V2[] = [[-1.5, -0.2], [-1.16, -0.86], [-0.2, -1.02], [0.8, -0.94], [1.5, -0.36], [1.36, 0.44], [0.62, 0.92], [-0.6, 0.84], [-1.3, 0.5]]
    k.plate(slab.map(([x, y]): V2 => [x * 0.9, y * 0.9]), 0.46, paint('#5aa4d2', { gloss: 0.3 }), { pos: [0, -0.24, 0], rot: [90, 0, 0] })
    k.plate(slab, 0.2, ice, { rot: [90, 0, 0] })
    k.plate(slab.map(([x, y]): V2 => [x * 0.86, y * 0.82]), 0.08, snow, { pos: [0, 0.12, 0], rot: [90, 0, 0] })
    for (const [x, z, tall] of [[1.12, 0.36, 0.46], [1.24, 0.06, 0.3], [-1.16, -0.4, 0.4]] as const) k.cone([x, 0.04, z], [x * 1.08, tall, z], 0.16, ice)
  },
})

const winter = { sky: paint('#7fb9e6', { gloss: 0.3 }), ground: paint('#f4f8ff'), fir: paint('#2f7a63'), house: paint('#c65a48'), lit: paint('#ffe27a', { glow: true }), roof: paint('#ffffff'), light: paint('#e2f5ff', { glow: true }) }
const FLAKES: V2[] = [[-0.5, 0.5], [-0.16, 0.66], [0.2, 0.46], [0.5, 0.56], [0.62, 0.2], [-0.62, 0.14], [0.02, 0.26], [-0.32, 0.32], [0.36, 0.76], [0.4, 0.04]]
const isFir = (x: number, y: number, at: number, foot: number, tall: number) => y > foot && y < foot + tall && Math.abs(x - at) < (0.2 - ((y - foot) % (tall / 2)) * 0.32) * (1 - ((y - foot) / tall) * 0.4)
const inside = paint('#7fb9e6', { gloss: 0.35 }, ([x, y, z]) => {
  if (z < 0) return null
  if (Math.abs(Math.hypot(x + 0.02, y) - 0.84) < 0.035 && x < -0.3 && y > 0.1) return winter.light
  if (Math.abs(x - 0.18) < 0.05 && Math.abs(y + 0.26) < 0.06) return winter.lit
  if (Math.abs(x - 0.18) < 0.18 && y > -0.46 && y < -0.12) return winter.house
  if (y >= -0.12 && y < 0.1 && Math.abs(x - 0.18) < 0.25 - (y + 0.12)) return winter.roof
  if (isFir(x, y, -0.32, -0.42, 0.56) || isFir(x, y, 0.56, -0.4, 0.4)) return winter.fir
  if (y < -0.36 + Math.sin(x * 4) * 0.06) return winter.ground
  return FLAKES.some((spot) => near(x, y, spot, 0.055)) ? winter.ground : winter.sky
})
const onGlass = (points: readonly V2[]): V3[] => points.map(([x, y]) => [x, y, Math.sqrt(Math.max(0, 1.02 - x * x - y * y))])
const CRACKS: V2[][] = [
  [[0.1, 0.72], [-0.02, 0.5], [0.12, 0.34], [-0.1, 0.16], [0.02, -0.04]],
  [[-0.02, 0.5], [-0.26, 0.42], [-0.4, 0.2], [-0.62, 0.16]], [[0.12, 0.34], [0.36, 0.3], [0.46, 0.08], [0.7, 0.02]],
  [[-0.1, 0.16], [-0.3, -0.06], [-0.24, -0.3], [-0.42, -0.5]], [[0.02, -0.04], [0.2, -0.2], [0.14, -0.42], [0.36, -0.62]], [[-0.4, 0.2], [-0.5, -0.1], [-0.76, -0.2]], [[0.46, 0.08], [0.56, -0.2], [0.72, -0.34]],
]
// Whole, one crack, all over, and what is left
const globe = prop({
  id: 'globe', tall: 112, view: [6, 0, 0], frames: steps(4),
  build(k, t) {
    const stage = Math.round(t * 3)
    k.box([0, -1.24, 0], [0.8, 0.2, 0.7], 0.12, paint('#7a4a2c', { grain: 0.3 }))
    k.ring([0, -1.02, 0], 0.72, 0.1, brass)
    k.ball([0, -1.24, 0.68], [0.2, 0.12, 0.08], brass)
    if (stage < 3) {
      k.ball([0, 0, 0], 1, inside)
      CRACKS.slice(0, [0, 1, 7][stage]).forEach((crack) => k.line(onGlass(crack), '#ffffff', [0, 0, 1], 2))
      return
    }
    k.ball([0, -0.86, 0], [0.7, 0.24, 0.66], snow)
    around(11).forEach((angle, i) => k.cone([Math.cos(angle) * 0.72, -0.92, Math.sin(angle) * 0.68], [Math.cos(angle) * 0.98, -0.6 + (i % 3) * 0.2, Math.sin(angle) * 0.92], 0.13, crystal))
  },
})

const coal = paint('#2a2438', { gloss: 0.4 })
const snowman = prop({
  id: 'snowman', tall: 78, view: [10, 26, 0],
  build(k) {
    k.ball([0, 0.52, 0], [0.74, 0.62, 0.7], snow)
    k.ball([0, 1.36, 0], [0.55, 0.5, 0.52], snow)
    k.ball([0, 2.04, 0], [0.42, 0.4, 0.4], snow)
    k.both(() => k.ball([0.16, 2.14, 0.36], [0.06, 0.075, 0.05], coal))
    k.cone([0, 2.02, 0.36], [0.02, 1.98, 0.86], 0.09, paint('#f08a3c'))
    k.line([[-0.18, 1.9, 0.4], [-0.08, 1.84, 0.42], [0.08, 1.84, 0.42], [0.18, 1.9, 0.4]], ink)
    for (const y of [1.54, 1.3, 0.76]) k.ball([0, y, y < 1 ? 0.7 : 0.5], 0.07, coal)
    k.ring([0, 1.74, 0], 0.38, 0.1, scarlet)
    k.tube([[0.2, 1.7, 0.4], [0.28, 1.44, 0.54], [0.24, 1.18, 0.56]], 0.1, 0.09, scarlet)
    k.at({ pos: [0.02, 2.38, 0], rot: [-6, 0, -8] }, () => {
      k.ring([0, 0, 0], 0.36, 0.06, coal)
      k.limb([0, 0.02, 0], [0, 0.42, 0], 0.3, 0.29, coal)
      k.ring([0, 0.12, 0], 0.29, 0.05, brass)
    })
    const stick = paint('#6d4a34', { grain: 0.2 })
    k.tube([[-0.44, 1.46, 0], [-0.92, 1.66, 0.1], [-1.16, 2, 0.1]], 0.06, 0.04, stick)
    k.tube([[0.44, 1.46, 0], [0.86, 1.3, 0.3], [0.98, 1.44, 0.5]], 0.06, 0.05, stick)
    k.limb([0.98, 0.3, 0.5], [0.98, 2.3, 0.5], 0.05, 0.05, stick)
    k.limb([0.98, 2.22, 0.5], [0.98, 2.66, 0.5], 0.12, 0.24, paint('#e0b45c', { grain: 0.4 }))
  },
})

const lettering = paint('#8a6a58')
const parchment = paint('#fbeccb', { grain: 0.06 }, ([x, y]) => {
  const row = Math.floor(-y / 0.2)
  if (row > 1 && row < 8 && Math.abs(((-y) % 0.2) - 0.1) < 0.035 && Math.abs(x) < 0.52 - (row % 3) * 0.08 && Math.sin(x * 23 + row * 5) > -0.55) return lettering
  return Math.abs(x) > 0.66 && Math.abs(x) < 0.71 ? paint('#e0a63c') : null
})
// Falls open
const scroll = prop({
  id: 'scroll', tall: 112, view: [4, 0, 0], frames: steps(5),
  build(k, t) {
    const long = 0.14 + t * 2.1
    const roller = (y: number, size: number) => {
      k.limb([-0.8, y, 0.04], [0.8, y, 0.04], size, size, paint('#f1ddb2'))
      k.both(() => { k.limb([0.82, y, 0.04], [0.96, y, 0.04], 0.09, 0.09, brass); k.ball([1.04, y, 0.04], 0.12, scarlet) })
    }
    k.plate([[-0.78, 0], [0.78, 0], [0.78, -long], [-0.78, -long]], 0.05, parchment)
    roller(0, 0.12)
    roller(-long, 0.22 - t * 0.08)
    if (t > 0.4) k.at({ pos: [0, -0.24, 0.06], scale: 0.2 }, () => k.plate([[-1, -0.5], [1, -0.5], [1.2, 0.8], [0.5, 0.1], [0, 1], [-0.5, 0.1], [-1.2, 0.8]], 0.2, brass))
  },
})

const crown = prop({
  id: 'crown', tall: 30, view: [16, -10, 0],
  build(k) {
    k.soft(0.04, () => bowl(k, [[0.78, 0], [0.8, 0.12], [0.82, 0.24]], 0.09, brass))
    around(8).forEach((angle, i) => {
      const [x, z] = [Math.cos(angle), Math.sin(angle)]
      const tall = i % 2 ? 0.66 : 0.94
      k.cone([x * 0.82, 0.2, z * 0.82], [x * 0.98, tall, z * 0.98], 0.19, brass)
      k.ball([x * 0.98, tall + 0.03, z * 0.98], i % 2 ? 0.08 : 0.12, i % 2 ? chalk : paint('#8fe0ff', { glow: true }))
      k.ball([x * 0.9, 0.1, z * 0.9], [0.09, 0.09, 0.09], i % 2 ? scarlet : paint('#6cc7f2', { gloss: 0.6 }))
    })
  },
})

const stamp = prop({
  id: 'stamp', tall: 64, view: [6, -10, 0],
  build(k) {
    const turned = paint('#8a4632', { gloss: 0.35, grain: 0.15 })
    k.ball([0, 1.9, 0], [0.34, 0.32, 0.34], turned)
    k.limb([0, 0.7, 0], [0, 1.66, 0], 0.27, 0.15, turned)
    k.ring([0, 1.6, 0], 0.17, 0.06, brass)
    k.ring([0, 0.62, 0], 0.28, 0.08, brass)
    k.limb([0, 0.34, 0], [0, 0.52, 0], 0.5, 0.36, brass)
    k.ball([0, 0.16, 0], [0.64, 0.16, 0.64], brass)
    k.ball([0, 0.04, 0], [0.56, 0.1, 0.56], paint('#a62c3c'))
  },
})

const waxLine = paint('#ffb09c')
const wax = paint('#c9303c', { gloss: 0.45 }, ([x, y, z]) => (z > 0 && [0, 60, 120].some((turn) => {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  return Math.abs(x * s - y * c) < 0.075 && Math.abs(x * c + y * s) < 0.56
}) ? waxLine : null))
const waxSeal = prop({
  id: 'waxSeal', tall: 26, view: [0, 0, 0],
  build(k) {
    around(9).forEach((angle, i) => k.ball([Math.cos(angle) * 0.72, Math.sin(angle) * 0.72, -0.06], [0.3 + (i % 3) * 0.05, 0.3 + (i % 2) * 0.06, 0.16], paint('#a3222f', { gloss: 0.3 })))
    k.ball([0, 0, 0], [0.76, 0.76, 0.26], wax)
  },
})

const HEART: V2[] = smooth([[0, -0.9], [0.62, -0.28], [0.9, 0.3], [0.62, 0.74], [0.24, 0.66], [0, 0.4], [-0.24, 0.66], [-0.62, 0.74], [-0.9, 0.3], [-0.62, -0.28]])
const rose = paint('#ff5f8f', { gloss: 0.4 })
const fold = paint('#d9c39c')
const paper = paint('#fff4da', {}, ([x, y]) => (Math.abs(y - 0.06 - Math.abs(x) * 0.62) < 0.07 || (y < 0 && Math.abs(y + 0.06 + (0.9 - Math.abs(x)) * -0.5 + 0.34) < 0.05) ? fold : null))
const envelope = prop({
  id: 'envelope', tall: 20, view: [0, 0, 0], frames: [{ turn: [0, -34, 0] }, {}, { turn: [0, 34, 0] }, { turn: [40, 0, 0] }],
  build(k) {
    k.plate([[-1, -0.62], [1, -0.62], [1, 0.62], [-1, 0.62]], 0.14, paper)
    k.plate(HEART.map(([x, y]): V2 => [x * 0.3, y * 0.3 + 0.02]), 0.16, rose, { pos: [0, 0, 0.06] })
  },
})
const heart = prop({ id: 'heart', tall: 20, view: [0, 0, 0], frames: [{ turn: [0, -28, 0] }, {}, { turn: [0, 28, 0] }], build: (k) => k.plate(HEART, 0.44, rose, { round: 0.12 }) })
// Points to the right
const heartArrow = prop({
  id: 'heartArrow', tall: 22, view: [0, 0, 0],
  build(k) {
    k.limb([-2.1, 0, 0], [1.4, 0, 0], 0.09, 0.09, brass)
    k.plate(HEART, 0.4, rose, { pos: [1.72, 0, 0], rot: [0, 0, 90], round: 0.08 })
    for (const x of [-2.2, -1.8]) k.both(() => k.plate([[0, 0], [0.3, 0], [-0.16, 0.6], [-0.5, 0.6]], 0.08, paint('#ffc4d6'), { pos: [x, 0, 0] }))
    for (const x of [-2.2, -1.8]) k.plate([[0, 0], [0.3, 0], [-0.16, -0.6], [-0.5, -0.6]], 0.08, rose, { pos: [x, 0, 0] })
  },
})

const pupil = paint(ink)
const patina = paint('#4fae9a', { gloss: 0.25 })
const copper = paint('#d9824a', { gloss: 0.4 })
const COCK: V2[] = smooth([[-0.16, 0], [0.34, 0.06], [0.62, 0.36], [0.6, 0.86], [0.86, 1.02], [0.6, 1.16], [0.5, 1.36], [0.26, 1.24], [0.2, 0.8], [-0.2, 0.62], [-0.56, 1.1], [-1.06, 1.2], [-1.3, 0.86], [-0.94, 0.82], [-1.1, 0.5], [-0.7, 0.44]], 3)
// Its foot stays, its arrow goes round
const weathervane = prop({
  id: 'weathervane', tall: 124, view: [12, 0, 0], frames: Array.from({ length: 8 }, (_, i) => ({ t: i / 8 })),
  build(k, t) {
    k.limb([0, -1.7, 0], [0, 1.12, 0], 0.1, 0.055, iron)
    k.ball([0, -0.66, 0], 0.17, brass)
    k.ball([0, 0.86, 0], 0.13, brass)
    around(4).forEach((angle, i) => {
      const [x, z] = [Math.cos(angle + 0.4), Math.sin(angle + 0.4)]
      k.limb([0, -0.66, 0], [x * 0.98, -0.66, z * 0.98], 0.045, 0.045, iron)
      k.ball([x * 1.08, -0.66, z * 1.08], 0.15, i ? patina : scarlet)
    })
    k.at({ pos: [0, 1.12, 0], rot: [0, t * 360, 0] }, () => {
      k.limb([-1.24, 0, 0], [1.3, 0, 0], 0.07, 0.07, brass)
      k.plate([[0, 0.34], [0.62, 0], [0, -0.34]], 0.16, scarlet, { pos: [1.2, 0, 0] })
      k.plate([[-0.42, 0.3], [0.16, 0.3], [0.36, 0], [0.16, -0.3], [-0.42, -0.3], [-0.2, 0]], 0.12, patina, { pos: [-1.3, 0, 0] })
      k.plate(COCK, 0.22, copper, { pos: [0.06, 0.1, 0] })
      k.plate(smooth([[0.2, 1.3], [0.28, 1.66], [0.4, 1.44], [0.5, 1.68], [0.6, 1.42], [0.56, 1.24]], 2), 0.14, scarlet, { pos: [0.06, 0.1, 0] })
      k.ball([0.52, 1.24, 0.1], 0.07, pupil)
      k.ball([0.52, 1.24, -0.1], 0.07, pupil)
    })
  },
})


const buoyRed = paint('#d9483b', { gloss: 0.3 }, ([, y]) => (Math.abs(y) < 0.3 ? chalk : null))
// Swings to one side, hangs, swings to the other
const buoyBell = prop({
  id: 'buoyBell', tall: 100, view: [10, -18, 0], frames: steps(3),
  build(k, t) {
    k.ball([0, 0, 0], [0.98, 0.42, 0.98], buoyRed)
    k.ring([0, 0.16, 0], 0.86, 0.09, iron)
    k.limb([0, 0.3, 0], [0, 0.46, 0], 0.6, 0.5, scarlet)
    for (const angle of around(4)) {
      const [x, z] = [Math.cos(angle + 0.5), Math.sin(angle + 0.5)]
      k.limb([x * 0.66, 0.4, z * 0.66], [x * 0.26, 2.34, z * 0.26], 0.07, 0.055, iron)
    }
    k.ring([0, 1.1, 0], 0.52, 0.05, iron)
    k.ball([0, 2.4, 0], [0.36, 0.12, 0.36], scarlet)
    k.ball([0, 2.62, 0], [0.17, 0.2, 0.17], paint('#ffe27a', { glow: true }))
    k.at({ pos: [0, 2.26, 0], rot: [0, 0, (t - 0.5) * 62] }, () => {
      k.limb([0, 0, 0], [0, -0.3, 0], 0.05, 0.05, iron)
      k.soft(0.1, () => { k.limb([0, -0.46, 0], [0, -0.78, 0], 0.27, 0.34, brass); k.ring([0, -0.88, 0], 0.4, 0.09, brass) })
      k.ball([Math.sin((t - 0.5) * 2) * 0.12, -1, 0], 0.13, iron)
    })
  },
})

// The far half and the near half, for somebody in between
const lifebuoy = prop({
  id: 'lifebuoy', tall: 42, view: [24, 0, 0], frames: steps(2),
  build(k, near) {
    const count = 28
    const spot = (i: number, radius = 1): V3 => { const angle = (i / count) * TAU; return [Math.cos(angle) * radius, 0, (near ? 1 : -1) * Math.sin(angle) * radius] }
    k.soft(0.03, () => { for (let i = 0; i < count / 2; i++) k.limb(spot(i), spot(i + 1), 0.19, 0.19, Math.floor((i + 1.5) / 3.5) % 2 ? scarlet : chalk) })
    for (const i of [2, 7, 12]) k.ring(spot(i), 0.2, 0.05, brass, [90, 0, 0])
  },
})

export const SHORE: Prop[] = [goblet, hull, anchor, cloud, floe, globe, snowman, scroll, crown, stamp, waxSeal, envelope, heart, heartArrow, weathervane, buoyBell, lifebuoy]
