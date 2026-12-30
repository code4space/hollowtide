import type { V2, V3 } from '../../kit/math.ts'
import { paint, smooth, type Rig } from '../../kit/rig.ts'
import { caskInn, soupBowl, waitSign } from './inn.ts'
import { prop, steps, type Prop } from './kit.ts'

const TAU = Math.PI * 2
const around = (count: number, from = 0) => Array.from({ length: count }, (_, i) => from + (i / count) * TAU)
const circle = (radius: number, count = 28): V2[] => around(count).map((angle) => [Math.cos(angle) * radius, Math.sin(angle) * radius])
const planks = (size: number, dark: string) => ([, y]: V3) => (Math.abs(((y + 9) % size) - size / 2) < 0.03 ? paint(dark) : null)

const ink = paint('#1b1433')
const brass = paint('#e0a63c', { gloss: 0.4 })
const cream = paint('#f6e7c6')
const wood = paint('#7a4a2c', { grain: 0.3 }, planks(0.4, '#4e2c1c'))
const beam = paint('#54301f', { grain: 0.3 })
const copper = paint('#dd7b3e', { gloss: 0.45 })
const rust = paint('#a8502c', { gloss: 0.35 })
const steel = paint('#5a6488', { gloss: 0.4 })
const moss = paint('#5d8f3a', { grain: 0.4 })
const leaf = paint('#8fd14f', { gloss: 0.2 })
const lit = paint('#ffe27a', { glow: true })
const hot = paint('#fff6cf', { glow: true })
const asleep = paint('#2a2f57')

// Eave to eave, a little out of true
interface House { wall: string; roof: string; lean: number; wide: number; tall: number; panes: readonly (readonly [x: number, y: number, size: number])[]; first: number }
function house(k: Rig, t: number, { wall, roof, lean, wide, tall, panes, first }: House) {
  const [skin, tiles, trim] = [paint(wall, { grain: 0.25 }), paint(roof, { grain: 0.35 }, planks(0.3, '#1c1740')), paint('#241d44')]
  const x = (at: number, up: number) => at + lean * up
  k.plate([[-wide, 0], [wide, 0], [x(wide * 1.06, tall), tall], [x(0, tall + wide * 1.5), tall + wide * 1.5], [x(-wide * 1.06, tall), tall]], 0.8, skin)
  for (const way of [-1, 1]) {
    const [eave, ridge]: [V2, V2] = [[x(way * wide * 1.3, tall - 0.24), tall - 0.24], [x(0, tall + wide * 1.62), tall + wide * 1.62]]
    k.plate([eave, ridge, [ridge[0], ridge[1] + 0.3], [eave[0] + way * 0.12, eave[1] + 0.2]], 1.1, tiles)
  }
  k.box([x(wide * 0.62, tall + wide), tall + wide * 1.1, -0.1], [0.2, 0.56, 0.2], 0.04, trim)
  k.box([x(wide * 0.62, tall + wide), tall + wide * 1.1 + 0.58, -0.1], [0.28, 0.09, 0.28], 0.03, tiles)
  panes.forEach(([px, py, size], i) => {
    const on = t === 1 || (t > 0 && i === first)
    const spot: V3 = [x(px, py), py, 0.4]
    k.box(spot, [size + 0.09, size * 1.25 + 0.09, 0.07], 0.03, trim)
    k.box([spot[0], spot[1], 0.47], [size, size * 1.25, 0.05], 0.02, on ? lit : asleep)
    if (on) k.ball([spot[0], spot[1] - size * 0.2, 0.5], [size * 0.55, size * 0.7, 0.05], hot)
    k.box([spot[0], spot[1], 0.54], [0.04, size * 1.25, 0.03], 0, trim)
    k.box([spot[0], spot[1] + size * 0.2, 0.54], [size, 0.04, 0.03], 0, trim)
    k.box([spot[0], spot[1] - size * 1.4, 0.5], [size + 0.16, 0.06, 0.14], 0.02, tiles)
  })
  k.box([0, 0.52, 0.42], [0.34, 0.54, 0.08], 0.05, trim)
  k.ball([0.2, 0.5, 0.54], 0.06, brass)
}
const crookedHouse = prop({
  id: 'crookedHouse', tall: 88, view: [2, -8, 0], frames: steps(3),
  build: (k, t) => house(k, t, { wall: '#46406f', roof: '#33305f', lean: 0.045, wide: 1.36, tall: 3.4, first: 2, panes: [[-0.78, 1.5, 0.28], [0.78, 1.5, 0.28], [-0.62, 2.7, 0.32], [0.62, 2.7, 0.32], [0.05, 4.1, 0.27]] }),
})
const narrowHouse = prop({
  id: 'narrowHouse', tall: 104, view: [2, 8, 0], frames: steps(3),
  build: (k, t) => house(k, t, { wall: '#3b4a74', roof: '#4a2f58', lean: -0.04, wide: 1.02, tall: 4.7, first: 3, panes: [[-0.52, 1.5, 0.24], [0.52, 1.5, 0.24], [0, 2.6, 0.34], [0, 3.8, 0.34], [0, 5.2, 0.24]] }),
})

const board = paint('#d9a866', { grain: 0.35 }, ([x]) => (Math.abs(((x + 9) % 0.86) - 0.43) < 0.03 ? paint('#96683a') : null))
// Everybody reads it upside down first
const crateLabel = prop({
  id: 'crateLabel', tall: 46, view: [4, -12, 0],
  build(k) {
    k.box([0, 0, 0], [1.6, 1.12, 0.12], 0.06, board)
    for (const [x, y] of [[-1.4, 0.92], [1.4, 0.92], [-1.4, -0.92], [1.4, -0.92]] as const) k.ball([x, y, 0.14], 0.08, steel)
    for (const x of [-0.66, 0.66]) k.plate([[-0.2, -0.76], [0.2, -0.76], [0.2, 0.04], [0.5, 0.04], [0, 0.74], [-0.5, 0.04], [-0.2, 0.04]], 0.1, paint('#c23a3a'), { pos: [x, 0.08, 0.13] })
    k.box([0, -0.88, 0.14], [1.16, 0.06, 0.03], 0, paint('#c23a3a'))
  },
})

const bigFloat = prop({
  id: 'bigFloat', tall: 58, view: [8, -16, 0],
  build(k) {
    k.limb([0, -1.9, 0], [0, 2.1, 0], 0.09, 0.09, ink)
    k.ball([0, 0, 0], [1.1, 1.2, 1.1], paint('#fff8ea', { gloss: 0.5 }, ([, y]) => (y < 0 ? paint('#dc3b3f', { gloss: 0.5 }) : y < 0.12 ? ink : null)))
    k.limb([0, 1.1, 0], [0, 1.4, 0], 0.2, 0.14, paint('#dc3b3f', { gloss: 0.4 }))
    k.ball([0, 2.14, 0], 0.17, paint('#ffd84a', { glow: true }))
  },
})

const hide = paint('#8a5a3c', { gloss: 0.2, grain: 0.2 })
// There is always a boot
const oldBoot = prop({
  id: 'oldBoot', tall: 40, view: [8, -14, 0],
  build(k) {
    k.soft(0.18, () => {
      k.limb([0, 1.5, 0], [0.04, 0.1, 0], 0.5, 0.52, hide)
      k.limb([0.1, -0.08, 0], [1.1, -0.2, 0], 0.5, 0.42, hide)
      k.ball([1.24, -0.16, 0], [0.46, 0.4, 0.46], hide)
    })
    k.box([0.56, -0.6, 0], [1.16, 0.1, 0.46], 0.08, ink)
    k.box([-0.2, -0.76, 0], [0.34, 0.14, 0.42], 0.05, ink)
    k.ring([0, 1.74, 0], 0.44, 0.12, paint('#6b4029'))
    k.ball([0, 1.72, 0], [0.4, 0.08, 0.4], ink)
    for (const y of [0.3, 0.68, 1.06]) k.line([[0.36, y, 0.34], [0.52, y + 0.1, 0.1]], '#f6e7c6', [0.7, 0, 0.7])
    k.box([1.3, 0.12, 0.3], [0.2, 0.16, 0.06], 0.02, paint('#c2577f'), [0, 30, 12])
    // Somebody moved in
    k.both(() => k.ball([0.15, 1.92, 0.22], 0.12, hot))
    k.both(() => k.ball([0.15, 1.93, 0.33], 0.05, ink))
  },
})

// Wound tight, turn beside turn
const wound = paint('#dd7b3e', { gloss: 0.45 }, ([x, y]) => (Math.hypot(x, y) % 0.26 < 0.07 ? paint('#8a3d24') : null))
const SPOKES = 3
const winch = prop({
  id: 'winch', tall: 92, view: [8, -38, 0], frames: Array.from({ length: 4 }, (_, i) => ({ t: i / 4 })),
  build(k, t) {
    k.both(() => k.limb([0.9, -1.9, 0], [0.12, 0.1, 0], 0.16, 0.14, steel))
    k.box([0, -1.96, 0], [1.4, 0.14, 0.9], 0.06, wood)
    k.at({ rot: [0, 0, -t * 360] }, () => {
      k.at({ rot: [90, 0, 0] }, () => { for (const y of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) k.ring([0, y, 0], 1.34, 0.15, Math.abs(y) === 0.36 ? rust : copper) })
      k.plate(circle(1.4), 1.36, wound)
      k.ring([0, 0, -0.76], 1.6, 0.1, brass, [90, 0, 0])
      k.ring([0, 0, 0.76], 1.6, 0.1, brass, [90, 0, 0])
      around(SPOKES).forEach((angle) => k.limb([0, 0, 0.76], [Math.cos(angle) * 1.6, Math.sin(angle) * 1.6, 0.76], 0.08, 0.08, brass))
      // The handle gives its turning away
      k.limb([1.06, 0, 0.76], [1.06, 0, 1.3], 0.09, 0.09, steel)
      k.ball([1.06, 0, 1.4], 0.2, paint('#c23a3a', { gloss: 0.4 }))
    })
    k.ball([0, 0, 0.84], 0.24, steel)
  },
})

const roman = around(12)
const cuckooClock = prop({
  id: 'cuckooClock', tall: 122, view: [3, 0, 0], frames: steps(3),
  build(k, open) {
    k.plate([[-1.5, -1.7], [1.5, -1.7], [1.62, 0.9], [0, 2.3], [-1.62, 0.9]], 0.9, wood)
    k.both(() => k.plate([[2.1, 0.62], [2.0, 0.34], [-0.06, 2.36], [0, 2.76]], 1.3, beam))
    k.soft(0.12, () => k.both(() => { for (const [x, y, r] of [[0.34, 2.36, 0.34], [0.86, 1.92, 0.3], [1.36, 1.44, 0.32], [1.84, 0.96, 0.26]] as const) k.ball([x, y + 0.1, 0.4], [r, r * 0.6, 0.4], moss) }))
    k.box([0, -1.78, 0], [1.78, 0.14, 0.62], 0.05, beam)
    k.soft(0.08, () => k.both(() => { for (const x of [0.5, 1.1, 1.6]) k.ball([x, -1.66, 0.5], [0.3, 0.12, 0.16], moss) }))
    k.plate(circle(1.06), 0.14, brass, { pos: [0, -0.42, 0.46] })
    k.plate(circle(0.92), 0.16, cream, { pos: [0, -0.42, 0.48] })
    roman.forEach((angle, i) => k.box([Math.sin(angle) * 0.76, -0.42 + Math.cos(angle) * 0.76, 0.58], [i % 3 ? 0.03 : 0.045, i % 3 ? 0.06 : 0.12, 0.03], 0, beam, [0, 0, (-angle / TAU) * 360]))
    k.box([0, 1.2, 0.46], [0.42, 0.46, 0.05], 0.03, ink)
    if (open > 0) k.box([0, 1.12, 0.5], [0.36, 0.36, 0.03], 0.02, paint('#ffb44a', { glow: true }))
    k.both(() => k.at({ pos: [0.44, 1.2, 0.54], rot: [0, open * 118, 0] }, () => {
      k.box([-0.22, 0, 0], [0.21, 0.44, 0.04], 0.02, paint('#c2503f'))
      k.ball([-0.36, 0, 0.06], 0.05, brass)
    }))
    k.both(() => {
      k.limb([0.6, -1.9, 0.1], [0.6, -2.5, 0.1], 0.04, 0.04, brass)
      k.soft(0.05, () => { for (const [y, r] of [[-2.6, 0.2], [-2.78, 0.25], [-2.96, 0.2], [-3.1, 0.11]] as const) k.ball([0.6, y, 0.1], [r, 0.14, r], beam) })
    })
  },
})

const pendulum = prop({
  id: 'pendulum', tall: 34, view: [0, 0, 0],
  build(k) {
    k.plate(circle(1), 0.3, brass, { round: 0.1 })
    k.plate(circle(0.8), 0.4, paint('#ffcf5a', { gloss: 0.5 }))
    k.plate(smooth([[0, -0.62], [0.42, -0.1], [0.3, 0.32], [0, 0.66], [-0.3, 0.32], [-0.42, -0.1]]), 0.5, moss)
    k.line([[0, -0.6, 0.3], [0, 0.5, 0.3]], '#3a5f26')
    k.limb([0, 1, 0], [0, 1.3, 0], 0.12, 0.1, brass)
  },
})

// Not a cuckoo. It does its best
const springLeaf = prop({
  id: 'springLeaf', tall: 40, view: [4, -10, 0], frames: steps(3),
  build(k, bow) {
    k.at({ rot: [0, 0, -46 * bow] }, () => {
      const coil = Array.from({ length: 40 }, (_, i): V3 => [Math.cos((i / 8) * TAU) * 0.2, (i / 39) * 1.3, Math.sin((i / 8) * TAU) * 0.2])
      k.tube(coil, 0.07, 0.07, brass)
      k.at({ pos: [0, 1.3, 0], rot: [0, 0, -34 * bow] }, () => {
        k.plate(smooth([[0, 0], [0.62, 0.5], [0.6, 1.12], [0, 1.9], [-0.6, 1.12], [-0.62, 0.5]]), 0.34, leaf, { round: 0.12 })
        k.line([[0, 0.1, 0.24], [0, 1.7, 0.24]], '#5d8f3a')
        k.both(() => k.ball([0.25, 1.02, 0.24], [0.13, bow > 0.4 ? 0.05 : 0.18, 0.06], ink))
        k.both(() => k.ball([0.44, 0.76, 0.22], [0.13, 0.08, 0.05], paint('#ff9f8a')))
        k.cone([0, 0.74, 0.2], [0.02, 0.62, 0.7], 0.2, paint('#ffb44a'))
      })
    })
  },
})

export const DREAMS: Prop[] = [crookedHouse, narrowHouse, crateLabel, bigFloat, oldBoot, winch, cuckooClock, pendulum, springLeaf, caskInn, waitSign, soupBowl]
