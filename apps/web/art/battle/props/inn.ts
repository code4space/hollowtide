import type { V2, V3 } from '../../kit/math.ts'
import { paint, type Rig } from '../../kit/rig.ts'
import { prop, steps } from './kit.ts'

const TAU = Math.PI * 2
const around = (count: number, from = 0) => Array.from({ length: count }, (_, i) => from + (i / count) * TAU)
const circle = (radius: number, count = 24): V2[] => around(count).map((angle) => [Math.cos(angle) * radius, Math.sin(angle) * radius])

const stave = paint('#a8683c', { grain: 0.3 }, ([x, , z]) => (Math.abs(((Math.atan2(x, z) / TAU + 1) * 20) % 1 - 0.5) < 0.05 ? paint('#6d3d28') : null))
const iron = paint('#3a4166', { gloss: 0.4 })
const copper = paint('#e0814a', { gloss: 0.5 })
const deep = paint('#a9532f', { gloss: 0.4 })
const brass = paint('#f4bf4b', { gloss: 0.4 })
const beam = paint('#5a3424', { grain: 0.3 })
const plank = paint('#d9a866', { grain: 0.35 })
const night = paint('#262b52')
const lit = paint('#ffd66a', { glow: true })
const hot = paint('#fff6cf', { glow: true })
const cream = paint('#f6ead0', { gloss: 0.3 })
const ink = paint('#1b1433')

// Round, with a cross in it
function porthole(k: Rig, x: number, y: number, size: number, on: boolean, depth: number) {
  k.at({ pos: [x, y, depth], rot: [0, x * 24, 0] }, () => {
    k.ring([0, 0, 0], size, 0.09, brass, [90, 0, 0])
    k.plate(circle(size), 0.08, on ? lit : night)
    if (on) k.ball([0, -size * 0.2, 0.04], [size * 0.55, size * 0.6, 0.05], hot)
    k.box([0, 0, 0.08], [size, 0.045, 0.04], 0, iron)
    k.box([0, 0, 0.08], [0.045, size, 0.04], 0, iron)
  })
}

const DARK = 0
const [UPSTAIRS, STOVE] = [0.3, 0.6]
// Asleep, one light, every light, and the door
export const caskInn = prop({
  id: 'caskInn', tall: 138, view: [5, -10, 0], frames: steps(4),
  build(k, t) {
    const open = t === 1
    k.soft(0.06, () => {
      const belly: readonly V2[] = [[1.52, -1.7], [1.72, -1.1], [1.82, -0.4], [1.82, 0.3], [1.72, 1], [1.52, 1.6]]
      for (const [r, y] of belly) k.ring([0, y, 0], r - 0.34, 0.4, stave)
      k.ball([0, 0, 0], [1.62, 1.9, 1.62], stave)
    })
    for (const [r, y] of [[1.72, -1.6], [1.94, 0.52], [1.7, 1.5]] as const) k.ring([0, y, 0], r - 0.02, 0.1, iron)
    // One hoop makes way for the door
    k.tube(Array.from({ length: 28 }, (_, i): V3 => { const angle = 0.52 + (i / 27) * (TAU - 1.04); return [Math.sin(angle) * 1.93, -0.62, Math.cos(angle) * 1.93] }), 0.1, 0.1, iron)
    k.ring([0, -2.02, 0], 1.6, 0.16, beam)

    // The pot is the roof
    k.ring([0, 1.92, 0], 1.66, 0.16, copper)
    k.soft(0.06, () => { for (const y of [2.08, 2.36, 2.64]) k.ring([0, y, 0], 1.2, 0.3, copper) })
    k.ring([0, 2.86, 0], 1.54, 0.12, deep)
    k.ball([0, 2.9, 0], [1.6, 0.46, 1.6], copper)
    k.ball([0, 3.42, 0], [0.26, 0.18, 0.26], brass)
    k.both(() => k.ring([1.66, 2.4, 0], 0.32, 0.11, brass, [90, 0, 0]))
    // And its spout is the chimney
    k.tube([[-0.9, 2.9, -0.3], [-0.96, 3.5, -0.3], [-0.84, 3.96, -0.3]], 0.21, 0.18, iron)
    k.ring([-0.83, 4, -0.3], 0.18, 0.08, brass)

    porthole(k, -0.92, 0.98, 0.36, t > UPSTAIRS - 0.1, 1.5)
    porthole(k, 0.92, 0.98, 0.36, t > STOVE - 0.1, 1.5)

    // A door that is wider than it has to be
    k.box([0, -0.98, 1.84], [0.82, 1.02, 0.14], 0.08, beam)
    k.box([0, -1, 1.97], [0.68, 0.92, 0.06], 0.05, open ? paint('#ff9f3e', { glow: true }) : night)
    if (open) for (const [low, color] of [[0.18, lit], [0.5, hot]] as const) k.box([0, -1 - low, 2 + low * 0.04], [0.68 - low * 0.3, 0.92 - low, 0.05], 0.05, color)
    const leaf = (way: number) => k.at({ pos: [way * 0.68, -1, 2.04], rot: [0, open ? way * 108 : 0, 0] }, () => {
      k.box([-way * 0.33, 0, 0], [0.32, 0.9, 0.05], 0.03, paint('#c2503f', { grain: 0.25 }))
      for (const y of [-0.5, 0.5]) k.box([-way * 0.33, y, 0.05], [0.32, 0.05, 0.03], 0, iron)
      k.ball([-way * 0.56, 0, 0.09], 0.07, brass)
    })
    leaf(-1)
    leaf(1)
    // Red and white, so that nobody misses it
    Array.from({ length: 6 }, (_, i) => k.box([-0.95 + i * 0.38, 0.2, 2.2], [0.19, 0.06, 0.38], 0.03, i % 2 ? cream : paint('#c23a3a'), [24, 0, 0]))
    k.box([0, -2.02, 2.2], [1, 0.1, 0.4], 0.05, plank)

    k.both(() => {
      k.limb([1.2, -0.1, 1.5], [1.2, -0.1, 1.86], 0.05, 0.05, iron)
      k.box([1.2, -0.42, 1.86], [0.15, 0.2, 0.15], 0.04, t === DARK ? night : hot)
      k.box([1.2, -0.18, 1.86], [0.19, 0.05, 0.19], 0.02, iron)
      k.box([1.2, -0.65, 1.86], [0.19, 0.05, 0.19], 0.02, iron)
    })
  },
})

// Back at the end of the round
export const waitSign = prop({
  id: 'waitSign', tall: 50, view: [3, -8, 0],
  build(k) {
    k.both(() => k.ring([1.24, 1.16, 0], 0.12, 0.05, iron, [90, 0, 0]))
    k.box([0, 0, 0], [1.76, 1.04, 0.14], 0.08, beam)
    k.box([0, 0, 0.1], [1.6, 0.88, 0.1], 0.05, cream)
    k.both(() => k.ball([1.42, 0.7, 0.22], 0.08, brass))
    k.both(() => k.ball([1.42, -0.7, 0.22], 0.08, brass))
    // Sand, most of it still above
    k.at({ pos: [-0.78, 0, 0.24] }, () => {
      for (const y of [-0.62, 0.62]) k.box([0, y, 0], [0.42, 0.08, 0.08], 0.03, paint('#c23a3a'))
      k.plate([[-0.34, 0.54], [0.34, 0.54], [0.05, 0], [0.34, -0.54], [-0.34, -0.54], [-0.05, 0]], 0.06, night)
      k.plate([[-0.22, 0.34], [0.22, 0.34], [0, 0.04]], 0.09, brass)
      k.plate([[-0.2, -0.5], [0.2, -0.5], [0, -0.32]], 0.09, brass)
    })
    // And what is for dinner
    k.at({ pos: [0.66, -0.12, 0.24] }, () => {
      k.plate([[-0.62, 0.1], [0.62, 0.1], [0.4, -0.36], [-0.4, -0.36]], 0.08, paint('#4c83cf'))
      k.box([0, 0.12, 0.04], [0.68, 0.07, 0.05], 0.03, ink)
      for (const x of [-0.26, 0.04, 0.34]) k.line([[x, 0.3, 0], [x + 0.08, 0.46, 0], [x, 0.62, 0]], '#8a5a3c', [0, 0, 1])
    })
  },
})

export const soupBowl = prop({
  id: 'soupBowl', tall: 17, view: [20, 0, 0], frames: steps(2),
  build(k, full) {
    k.soft(0.08, () => { for (const [r, y] of [[0.62, 0.02], [0.82, 0.2], [0.92, 0.42]] as const) k.ring([0, y, 0], r - 0.14, 0.18, cream); k.ball([0, 0.06, 0], [0.62, 0.2, 0.62], cream) })
    k.ring([0, 0.56, 0], 0.9, 0.1, cream)
    k.ring([0, 0.36, 0], 0.96, 0.045, paint('#c23a3a'))
    k.ring([0, -0.18, 0], 0.4, 0.09, cream)
    k.ball([0, 0.5, 0], [0.84, 0.07, 0.84], full ? paint('#e8913a', { gloss: 0.4 }) : paint('#cdb890'))
    if (!full) return
    k.ball([-0.3, 0.57, 0.3], [0.17, 0.06, 0.14], paint('#9be15d'))
    k.ball([0.34, 0.57, 0.14], [0.15, 0.06, 0.13], paint('#ffd66a'))
    k.ball([0.04, 0.57, 0.52], [0.13, 0.05, 0.1], paint('#9be15d'))
  },
})
