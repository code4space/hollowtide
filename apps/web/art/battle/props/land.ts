import type { V2, V3 } from '../../kit/math.ts'
import { paint, tint, type Rig } from '../../kit/rig.ts'
import { prop, steps, turning, type Prop } from './kit.ts'
import { GROWN } from './land-2.ts'

const TAU = Math.PI * 2
const around = (count: number) => Array.from({ length: count }, (_, i) => (i / count) * TAU)
const luck = (seed: number) => {
  const value = Math.sin(seed * 91.7 + 13.1) * 43758.5453
  return value - Math.floor(value)
}

const CLAY = ['#a24a38', '#b85a40', '#8e3d34'] as const
const ROWS = 9
const HOLE = [[1, 3.1], [2, 3.4], [3, 3.6], [4, 3.5], [5, 3.2], [6, 2.4]] as const

// Cold, warm, hot, and what is left of it
const wall = prop({
  id: 'wall', tall: 100, view: [8, -32, 0], frames: steps(4),
  build(k, t) {
    const heat = Math.min(1, t * 1.5)
    const gone = t === 1
    const seam = heat > 0.3 ? paint(tint('#ff8a2a', '#fff0b0', heat), { glow: true }) : paint('#d9c3a4')
    if (!gone) k.box([0, ROWS * 0.21, 0], [2.3, ROWS * 0.21, 0.2], 0.02, seam)
    for (let row = 0; row < ROWS; row++) {
      const shift = row % 2 ? 0.5 : 0
      for (let i = -2; i <= 2 + (row % 2); i++) {
        const x = i - shift
        const edge = row % 2 && (i === -2 || i === 3)
        const wide = edge ? 0.2 : 0.46
        const at = edge ? x + (i < 0 ? 0.26 : -0.26) : x
        const reach = HOLE.find(([level]) => level === row)?.[1] ?? 0
        if (gone && Math.abs(at) < reach / 2 - 0.1) continue
        // Top rows have crumbled too
        if (gone && row >= 7 && Math.abs(at) < 1.2) continue
        const near = Math.max(0, 1 - Math.hypot(at * 0.42, (row - 3.6) * 0.2))
        const warm = Math.min(1, heat * near * 1.5)
        const base = CLAY[Math.floor(luck(row * 7 + i) * 3)]!
        k.box([at, 0.21 + row * 0.42, 0], [wide, 0.18, 0.32], 0.05, paint(tint(base, '#ffb43a', warm), { glow: warm > 0.62, grain: warm > 0.3 ? 0 : 0.2 }))
      }
    }
  },
})

const brick = prop({ id: 'brick', tall: 13, frames: turning(4, 2), build: (k) => k.box([0, 0, 0], [0.9, 0.42, 0.5], 0.08, paint('#b85a40', { grain: 0.2 }, ([, y]) => (y > 0.34 ? paint('#ff9a3a', { glow: true }) : null))) })

const copper = paint('#d9803a', { gloss: 0.5 })
const brass = paint('#e8b04a', { gloss: 0.45 })
const kettle = prop({
  id: 'kettle', tall: 76, view: [8, -10, 0],
  build(k) {
    k.soft(0.12, () => {
      k.ball([0, 0.86, 0], [1.02, 0.78, 0.98], copper)
      k.tube([[0.7, 0.62, 0], [1.16, 0.86, 0], [1.38, 1.3, 0], [1.72, 1.5, 0]], 0.27, 0.13, copper)
    })
    k.ring([1.72, 1.5, 0], 0.13, 0.05, brass, [0, 0, -55])
    k.ring([0, 0.2, 0], 0.72, 0.09, brass)
    k.ring([0, 1.42, 0], 0.62, 0.08, brass)
    k.ball([0, 1.44, 0], [0.56, 0.22, 0.56], copper)
    k.ball([0, 1.74, 0], 0.15, brass)
    k.tube(Array.from({ length: 9 }, (_, i): V3 => [Math.cos((i / 8) * Math.PI) * 0.86, 1.3 + Math.sin((i / 8) * Math.PI) * 1.16, 0]), 0.09, 0.09, paint('#5b3a34'))
  },
})

const glaze = paint('#f3ead6', { gloss: 0.3 }, ([, y]) => (Math.abs(y - 0.55) < 0.1 ? paint('#d9803a') : null))
const cup = prop({
  id: 'cup', tall: 26, view: [26, -16, 0], frames: steps(3),
  build(k, t) {
    k.ball([0, 0.02, 0], [0.98, 0.08, 0.98], glaze)
    k.ring([0.84, 0.62, 0], 0.24, 0.08, glaze, [90, 0, 0])
    k.soft(0.08, () => { for (const [y, r] of [[0.24, 0.3], [0.38, 0.42], [0.54, 0.54], [0.72, 0.62], [0.9, 0.66]] as const) k.ring([0, y, 0], r, 0.1, glaze) })
    k.ball([0, 0.34, 0], [0.4, 0.2, 0.4], glaze)
    k.ball([0, 0.66 + t * 0.22, 0], [0.62, 0.06, 0.62], t > 0.4 ? paint('#ffb52a', { glow: true }) : paint('#8a6a54'))
  },
})

const fire = paint('#fff3c4', { glow: true })
const firebrick = paint('#b06a4a', { grain: 0.2 }, ([x, y]) => {
  const row = Math.floor(y / 0.24)
  return Math.abs(y / 0.24 - row - 0.5) > 0.4 || Math.abs((((x / 0.5 + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5) > 0.43 ? paint('#6d3d34') : null
})
const soot = paint('#3b3a4c', { gloss: 0.35, grain: 0.15 })
const arch = (wide: number, tall: number, count = 14): V2[] => [[wide, 0], ...Array.from({ length: count + 1 }, (_, i): V2 => [Math.cos((i / count) * Math.PI) * wide, tall - wide + Math.sin((i / count) * Math.PI) * wide]), [-wide, 0]]
const kilnDoor = prop({
  id: 'kilnDoor', tall: 116, view: [6, -8, 0], frames: steps(5),
  build(k, t) {
    k.plate(arch(1.5, 2.9), 0.8, firebrick, { pos: [0, 0, -0.44] })
    k.box([0, 3.02, -0.5], [0.34, 0.4, 0.3], 0.05, paint('#7d463a', { grain: 0.2 }))
    k.plate(arch(1.08, 2.36), 0.05, t ? paint('#ff9a3a', { glow: true }) : soot, { pos: [0, 0.08, 0.02] })
    if (t) k.plate(arch(0.9, 2.08), 0.05, paint('#ffd45a', { glow: true }), { pos: [0, 0.08, 0.05] })
    if (t) k.plate(arch(0.64, 1.66), 0.05, fire, { pos: [0, 0.08, 0.08] })
    for (const angle of around(18).slice(0, 10)) k.box([Math.cos(angle) * 1.24, 1.3 + Math.sin(angle) * 1.24, 0.04], [0.17, 0.12, 0.12], 0.03, paint('#d08a5c'), [0, 0, (angle * 180) / Math.PI])
    k.both(() => k.at({ pos: [1.1, 0.08, 0.1], rot: [0, t * 128, 0] }, () => {
      const leaf = arch(1.08, 2.36).filter(([x]) => x >= -0.001).map(([x, y]): V2 => [x - 1.1, y])
      k.plate([...leaf, [-1.1, 0]], 0.12, soot)
      for (const y of [0.5, 1.24]) k.box([-0.5, y, 0.1], [0.5, 0.07, 0.05], 0.02, paint('#6b6a80', { gloss: 0.4 }))
      k.ring([-0.94, 0.9, 0.14], 0.12, 0.04, brass, [90, 0, 0])
    }))
    k.box([0, -0.02, 0], [1.66, 0.1, 0.5], 0.04, paint('#6d3d34'))
  },
})

const glass = paint('#8fd6b4', { gloss: 0.6 })
const dose = paint('#7b3fa0', { glow: true }, ([x, y]) => (Math.sin(x * 9 + y * 7) > 0.72 ? paint('#c98af0', { glow: true }) : null))
const label = paint('#f6ecd2', {}, ([x, y]) => (Math.abs(x) < 0.09 && Math.abs(y) < 0.27 || Math.abs(y) < 0.09 && Math.abs(x) < 0.27 ? paint('#d4495c') : null))
// Fills up with everything bad
const bottle = prop({
  id: 'bottle', tall: 92, view: [6, -14, 0], frames: steps(5),
  build(k, t) {
    k.soft(0.16, () => {
      k.box([0, 0.86, 0], [0.86, 0.84, 0.6], 0.3, t < 0.9 ? glass : dose)
      k.limb([0, 1.6, 0], [0, 2.3, 0], 0.4, 0.27, t < 0.9 ? glass : dose)
    })
    if (t > 0 && t < 0.9) k.box([0, 0.06 + t * 0.86, 0.02], [0.84, t * 0.86, 0.62], 0.26, dose)
    k.ring([0, 2.52, 0], 0.27, 0.09, paint('#d9f5e6', { gloss: 0.5 }))
    k.box([0, 0.84, 0.62], [0.52, 0.42, 0.04], 0.04, label)
    k.box([-0.62, 0.9, 0.58], [0.05, 0.5, 0.04], 0.04, paint('#ecfff6', { glow: true }))
  },
})
const cork = prop({ id: 'cork', tall: 16, build: (k) => { k.limb([0, 0, 0], [0, 0.5, 0], 0.36, 0.44, paint('#c08a54', { grain: 0.4 })); k.ball([0, 0.72, 0], [0.46, 0.18, 0.46], paint('#d4495c')) } })

const slate = paint('#7f8294', { grain: 0.1 })
const slab = paint('#63667c', { grain: 0.1 }, ([x, y]) => {
  const [dx, dy] = [x - 0.74, y - 1.34]
  const far = Math.hypot(dx, dy)
  return far < 0.56 && Math.sin(Math.atan2(dy, dx) + far * 15) > 0.3 ? paint('#a8e4ff', { glow: true }) : null
})
const cold = paint('#dff6ff', { glow: true })
const moss = paint('#6fae52', { grain: 0.3 })
// The slab swings on its left edge
const stoneDoor = prop({
  id: 'stoneDoor', tall: 122, view: [6, 8, 0], frames: steps(5),
  build(k, t) {
    if (t) {
      k.box([0, 1.3, -0.28], [0.8, 1.24, 0.04], 0.02, paint('#8fd4ff', { glow: true }))
      k.box([0, 1.24, -0.22], [0.58, 1.14, 0.04], 0.02, cold)
      k.box([0, 1.1, -0.16], [0.32, 0.98, 0.04], 0.02, paint('#ffffff', { glow: true }))
    }
    k.at({ pos: [-0.74, 0.04, 0.06], rot: [0, -t * 104, 0] }, () => k.plate([[0, 0], [1.46, 0], [1.5, 2.46], [0.04, 2.5]], 0.2, slab))
    k.box([-1.12, 1.3, 0], [0.34, 1.34, 0.42], 0.14, slate, [0, 0, 2])
    k.box([1.12, 1.3, 0], [0.33, 1.34, 0.42], 0.14, slate, [0, 0, -2])
    k.box([0, 2.86, 0.02], [1.78, 0.34, 0.56], 0.18, slate, [0, 0, -2])
    k.soft(0.1, () => { for (const [x, y, r] of [[-1.3, 3.16, 0.2], [-0.94, 3.2, 0.26], [-0.5, 3.18, 0.16], [1.24, 3.1, 0.18], [1.5, 3, 0.14]] as const) k.ball([x, y, 0.12], [r * 1.5, r * 0.6, r * 1.6], moss) })
    k.box([0, -0.04, 0.1], [1.6, 0.1, 0.6], 0.06, slate)
  },
})

const beam = paint('#c4ecff', { shade: '#5aa7e0', light: '#ffffff' })
const crease = paint('#4f9fdc', { glow: true })
// Knuckles to the right
const lightFist = prop({
  id: 'lightFist', tall: 50, view: [10, -28, 0],
  build(k) {
    k.limb([-2.4, 0, 0], [-0.8, 0, 0], 0.34, 0.56, crease)
    k.box([-0.1, 0, 0], [0.72, 0.74, 0.62], 0.26, beam)
    for (const [i, y] of [0.6, 0.2, -0.2, -0.58].entries()) {
      k.limb([0.5, y, 0.36], [0.86, y, 0.2], 0.24, 0.27 - i * 0.01, beam)
      k.box([0.66, y - 0.2, 0.52], [0.34, 0.03, 0.08], 0.02, crease)
    }
    k.tube([[-0.4, 0.5, 0.6], [0.1, 0.44, 0.8], [0.42, 0.1, 0.82]], 0.24, 0.2, beam)
  },
})

const lime = paint('#b8a08a', { grain: 0.15 }, ([, y]) => (Math.sin(y * 13) > 0.6 ? paint('#8a7466', { grain: 0.25 }) : null))
const stalactite = prop({
  id: 'stalactite', tall: 78, view: [0, -20, 0],
  build(k) {
    k.soft(0.1, () => {
      k.cone([0, 2.6, 0], [0.05, 0, 0], 0.46, lime)
      k.cone([-0.66, 2.66, 0.1], [-0.6, 1.2, 0.1], 0.27, lime)
      k.cone([0.64, 2.7, 0], [0.6, 1.62, 0], 0.24, lime)
      k.box([0, 2.86, 0], [1.02, 0.2, 0.5], 0.16, lime)
    })
  },
})

const crag = (k: Rig, seed: number, stone: ReturnType<typeof paint>) => k.soft(0.12, () => {
  k.ball([0, 0, 0], [0.92, 0.84, 0.88], stone)
  for (const [i, angle] of around(6).entries()) k.box([Math.cos(angle) * 0.5, Math.sin(angle) * 0.46, (luck(seed + i) - 0.5) * 0.7], [0.4, 0.34, 0.38], 0.2, stone, [luck(i) * 60, i * 40, luck(i + seed) * 80])
})
const boulder = prop({ id: 'boulder', tall: 44, view: [0, 0, 0], frames: turning(4, 2), build: (k) => crag(k, 3, paint('#94867a', { grain: 0.08 }, ([x, y]) => (Math.abs(x * 0.6 - y + 0.1 + Math.sin(x * 9) * 0.06) < 0.04 ? paint('#6b5d54') : null))) })

export const LAND: Prop[] = [wall, brick, kettle, cup, kilnDoor, bottle, cork, stoneDoor, lightFist, stalactite, boulder, ...GROWN]
