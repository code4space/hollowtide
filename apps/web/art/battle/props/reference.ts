import type { V2 } from '../../kit/math.ts'
import { paint, smooth } from '../../kit/rig.ts'
import { prop, steps, turning } from './kit.ts'

const TAU = Math.PI * 2
const around = (count: number) => Array.from({ length: count }, (_, i) => (i / count) * TAU)

const brass = paint('#e0a63c', { gloss: 0.35 })
const wood = paint('#7a4a2c', { grain: 0.3 })
const pale = paint('#f6e7c6')
const iron = paint('#3d4258', { gloss: 0.4 })
const swirl = paint('#2f7fc0', { gloss: 0.3 }, ([x, y]) => (Math.sin(Math.atan2(y, x) * 2 + Math.hypot(x, y) * 7) > 0.2 ? paint('#dff3ff', { gloss: 0.3 }) : null))

const outline = (count: number, shape: (angle: number) => number, turn = 0): V2[] => around(count).map((angle) => [Math.cos(angle + turn) * shape(angle), Math.sin(angle + turn) * shape(angle)])

const shield = prop({
  id: 'shield', tall: 92, view: [4, -18, 0],
  build(k) {
    const face = smooth([[0, -1.3], [0.86, -0.5], [0.94, 0.72], [0, 0.98], [-0.94, 0.72], [-0.86, -0.5]])
    k.plate(face.map(([x, y]) => [x * 1.12, y * 1.1]), 0.12, brass)
    k.plate(face, 0.24, swirl)
    k.ball([0, 0.1, 0.16], [0.24, 0.24, 0.16], brass)
    for (const angle of around(6)) k.ball([Math.cos(angle) * 0.98, Math.sin(angle) * 0.9, 0.08], 0.07, pale)
  },
})

const lampGlow = paint('#fff0b0', { glow: true })
const lamp = prop({
  id: 'lamp', tall: 34, frames: steps(2),
  build(k, t) {
    k.ring([0, 1.36, 0], 0.16, 0.04, brass, [90, 0, 0])
    k.cone([0, 0.9, 0], [0, 1.24, 0], 0.5, iron)
    k.ball([0, 0.5, 0], [0.4, 0.44, 0.4], t ? lampGlow : paint('#6a6684'))
    k.both(() => k.limb([0.42, 0.06, 0.1], [0.42, 0.92, 0.1], 0.05, 0.05, brass))
    k.box([0, 0, 0], [0.42, 0.1, 0.36], 0.05, iron)
  },
})

const cannonball = prop({ id: 'cannonball', tall: 16, build: (k) => k.ball([0, 0, 0], 1, paint('#2b2c3c', { gloss: 0.6 })) })

const sail = paint('#efe3c8', { grain: 0.1 }, ([x]) => (Math.abs(((x + 4) % 0.5) - 0.25) < 0.08 ? paint('#c9584a') : null))
const hullWood = paint('#6d3f2a', { grain: 0.25 }, ([, y]) => (Math.abs(y - 0.42) < 0.08 ? paint('#e0a63c') : null))
const ship = prop({
  id: 'ship', tall: 128, view: [6, -8, 0],
  build(k) {
    k.plate(smooth([[-2.2, 0.62], [-1.7, -0.5], [1.3, -0.5], [2.3, 0.5], [2.1, 0.62], [1.1, 0.34], [-1.3, 0.34], [-1.7, 0.74]]), 0.8, hullWood)
    for (const x of [-1.1, -0.4, 0.3, 1]) {
      k.box([x, -0.02, 0.44], [0.17, 0.15, 0.06], 0.03, paint('#2a1c20'))
      k.limb([x, -0.02, 0.4], [x, 0, 0.78], 0.1, 0.11, iron)
    }
    for (const [x, tall] of [[-0.9, 2.5], [0.6, 2.9]] as const) {
      k.limb([x, 0.3, 0], [x, tall, 0], 0.07, 0.05, wood)
      k.plate(smooth([[-0.62, 0], [0.62, 0], [0.74, 0.7], [0.56, 1.4], [-0.56, 1.4], [-0.46, 0.7]]), 0.06, sail, { pos: [x + 0.06, tall - 1.56, 0.12] })
    }
    k.plate([[0, 0], [0.5, 0.14], [0, 0.3]], 0.04, paint('#2b2140'), { pos: [0.62, 2.86, 0] })
    k.limb([2.1, 0.52, 0], [3, 0.9, 0], 0.07, 0.03, wood)
  },
})

const moonFace = paint('#f7ecc2', { gloss: 0.1 }, ([x, y]) => ([[-0.3, 0.3, 0.2], [0.35, -0.1, 0.26], [-0.1, -0.5, 0.16], [0.4, 0.5, 0.12]].some(([a, b, r]) => Math.hypot(x - a!, y - b!) < r!) ? paint('#e2d29a') : null))
const moon = prop({ id: 'moon', tall: 88, view: [0, 0, 0], build: (k) => k.ball([0, 0, 0], 1, moonFace) })

const petalPaint = paint('#ff9ec4', { gloss: 0.1 }, ([x, y]) => (Math.abs(x) < 0.05 && y < 0.7 ? paint('#ff6fa6') : null))
// Closed, then wide open
const blossom = prop({
  id: 'blossom', tall: 92, view: [24, 0, 0], frames: steps(5),
  build(k, t) {
    const leaf: V2[] = smooth([[0, 0], [0.42, 0.5], [0.34, 1.12], [0, 1.36], [-0.34, 1.12], [-0.42, 0.5]])
    for (const [ring, count, lean, size] of [[0, 7, 78, 1], [1, 6, 52, 0.84], [2, 5, 30, 0.64]] as const) {
      around(count).forEach((angle) => k.at({ rot: [0, (angle * 180) / Math.PI + ring * 28, 0] }, () => k.at({ pos: [0, 0.1, 0.1], rot: [6 + t * lean, 0, 0], scale: size * (0.72 + t * 0.28) }, () => k.plate(leaf, 0.06, petalPaint))))
    }
    k.ball([0, 0.16, 0], [0.3, 0.18, 0.3], paint('#ffd84a', { glow: true }))
    k.both(() => k.plate(smooth([[0, 0], [0.5, 0.2], [1.3, 0.1], [0.6, -0.16]]), 0.06, paint('#4f9b46'), { pos: [0.1, 0, 0], rot: [-30, -20, 8] }))
  },
})

const star = prop({ id: 'star', tall: 18, view: [0, 0, 0], frames: turning(3, 1), build: (k) => k.plate(outline(10, (angle) => (Math.round((angle / TAU) * 10) % 2 ? 0.44 : 1), Math.PI / 2), 0.2, paint('#ffe27a', { glow: true })) })

export const REFERENCE = [shield, lamp, cannonball, ship, moon, blossom, star]
