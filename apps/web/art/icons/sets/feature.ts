import { arc, box, curve, cut, disc, join, mirror, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'
import { heartAt } from './care.ts'
import { orrery, stair } from './place.ts'
import { millWheel } from './program.ts'
import { helm } from './stance.ts'

const page = () => new Sketch(32)

// An upturned boat with a door in it
const cove = () => page()
  .fill(box(21, 3.6, 24, 12), 'slate', { bevel: 1.4 })
  .fill(join(disc(24.4, 2.8, 1.5), disc(27.4, 1.8, 1.2)), 'pearl', { bevel: 1.4, lift: 0.1 })
  .fill(within(oval(16, 21, 13.4, 14.4), box(0, 0, 32, 21)), 'wood', { bevel: 6, lift: 0.06 })
  .fill(within(within(oval(16, 21, 13.4, 14.4), box(0, 0, 32, 21)), join(box(0, 11, 32, 12), box(0, 16, 32, 17))), 'wood', { flat: 1, seam: false })
  .fill(stroke([[16, 6.4, 1.1], [16, 20, 1.1]]), 'coral', { bevel: 1.4 })
  .fill(join(disc(16, 17, 3.6), box(12.4, 17, 19.6, 23)), 'night', { flat: 0 })
  .fill(box(14, 17, 18, 23), 'spark', { flat: 4, seam: false })
  .fill(join(box(1.4, 20.8, 30.6, 27, 2.4), oval(16, 26, 14.6, 4)), 'lumen', { bevel: 3, lift: -0.06 })
  .fill(join(curve([[1.4, 27.4, 1.3], [6, 26, 1.6], [11, 28, 1.4], [16, 26.2, 1.6], [21, 28, 1.4], [26, 26.2, 1.6], [30.6, 27.6, 1.3]]), box(1.4, 27.6, 30.6, 30.6, 0.8)), 'tide', { bevel: 1.8, lift: 0.1 })

// Somebody has noticed you
const starter = () => page()
  .fill(join(poly([[4, 16], [5, 4.4], [13, 9]], 0.8), poly([[22, 16], [21, 4.4], [13, 9]], 0.8)), 'tide', { bevel: 2.4, lift: -0.06 })
  .fill(oval(13, 19.6, 11.2, 10.4), 'tide', { bevel: 7, lift: 0.04 })
  .fill(oval(13, 24, 5.4, 4), 'cream', { bevel: 3, seam: false, lift: 0.04 })
  .stamp(7, 16, ['###     ###', '#w#     #w#', '###     ###', '###     ###'], { '#': 'night0', w: 'pearl5' })
  .stamp(11, 22, ['####', ' ## '], { '#': 'night0' })
  .stamp(24, 2, ['####', '####', '####', '####', ' ## ', ' ## ', ' ## ', '    ', ' ## ', ' ## '], { '#': 'spark4' })

const care = () => {
  const tilt = -40
  return page()
    .fill(spin(box(3, 18.6, 19, 23, 2), tilt, 14, 21), 'wood', { bevel: 2.4, lift: 0.06 })
    .fill(spin(join(...[15.4, 18, 20.6, 23.2, 25.8].map((x) => box(x, 22, x + 1.4, 28.4, 0.4))), tilt, 14, 21), 'cream', { bevel: 1, lift: 0.1 })
    .fill(spin(box(13.4, 17, 29, 23.4, 2.4), tilt, 14, 21), 'brass', { bevel: 2.6, lift: 0.06 })
    .fill(heartAt(9, 8.8, 7), 'crimson', { bevel: 5, lift: 0.06 })
    .stamp(4, 6, [' ##', '#  '], { '#': 'pearl5' })
}

const harbour = () => {
  const tower = poly([[12, 11], [20, 11], [22, 27], [10, 27]], 0.3)
  return page()
    .fill(join(poly([[12, 8], [1.4, 3.4], [1.4, 11]], 0.2), poly([[20, 8], [30.6, 3.4], [30.6, 11]], 0.2)), 'lumen', { flat: 4 })
    .fill(tower, 'cream', { bevel: 4, lift: 0.06 })
    .fill(within(tower, join(box(0, 14, 32, 17.4), box(0, 21, 32, 24.4))), 'crimson', { bevel: 4, lift: 0.04, seam: false })
    .fill(box(10, 10, 22, 12.4, 0.6), 'slate', { bevel: 1.4 })
    .fill(box(12.6, 5.6, 19.4, 10.4), 'spark', { bevel: 3, lift: 0.14 })
    .fill(poly([[11, 6], [21, 6], [16, 1.4]], 0.4), 'crimson', { bevel: 2, lift: 0.08 })
    .fill(join(oval(16, 28.4, 13.4, 3), box(4, 26, 28, 30)), 'stone', { bevel: 2.4, lift: -0.02 })
    .fill(curve([[1.4, 29.6, 1.1], [7, 28.6, 1.3], [12, 30, 1.1], [18, 28.8, 1.3], [24, 30, 1.1], [30.6, 28.8, 1.2]]), 'tide', { bevel: 1.4, lift: 0.14 })
}

// What it is thinking about, and it is you
const bonds = () => page()
  .fill(join(disc(9, 13, 6.4), disc(16, 8.6, 7), disc(23.4, 12.4, 6.6), box(5, 12, 27, 20, 4)), 'pearl', { bevel: 4.4, lift: 0.1 })
  .fill(heartAt(16, 13, 6.4), 'crimson', { bevel: 4.4, lift: 0.06 })
  .stamp(11, 10, [' ##', '#  '], { '#': 'pearl5' })
  .fill(disc(9.4, 24, 2.6), 'pearl', { bevel: 2, lift: 0.1 })
  .fill(disc(4.6, 28.6, 1.7), 'pearl', { bevel: 1.6, lift: 0.1 })

const evolution = () => {
  const upper = curve([[15, 15, 1.4], [9.6, 9.6, 4.6], [4.8, 6, 2.6]])
  const lower = curve([[15, 18, 1.2], [10.6, 22, 3.8], [8, 25.6, 1.6]])
  const eyes = join(disc(8.6, 9.6, 2.2), disc(10.8, 22, 1.7))
  return page()
    .fill(join(curve([[15.4, 9, 0.6], [13, 4.4, 0.6], [10.4, 2.8, 1]]), curve([[16.6, 9, 0.6], [19, 4.4, 0.6], [21.6, 2.8, 1]])), 'wood', { flat: 2 })
    .fill(join(lower, mirror(lower, 16)), 'coral', { bevel: 3, lift: 0.04 })
    .fill(join(upper, mirror(upper, 16)), 'spark', { bevel: 3.6, lift: 0.04 })
    .fill(join(eyes, mirror(eyes, 16)), 'cream', { flat: 5, seam: false })
    .fill(curve([[16, 9, 1.7], [16, 15, 1.9], [16, 25.4, 0.8]]), 'wood', { bevel: 1.8, lift: 0.04 })
}

const tides = () => page()
  .fill(cut(disc(20.6, 10, 8.6), disc(24.6, 7, 7.4)), 'lumen', { bevel: 3.4, lift: 0.12 })
  .fill(join(star(27, 9.4, 4, 3, 1), star(6, 5.4, 4, 2.4, 0.9)), 'lumen', { flat: 5 })
  .fill(join(curve([[2.4, 27, 2], [4, 19, 3], [9.4, 13.6, 3], [15, 15, 1.7], [15, 18.6, 0.9]]), poly([[1.6, 30], [2.6, 20], [8, 14], [11, 20], [17, 25], [30.4, 23.6], [30.4, 30.4], [1.6, 30.4]], 0.4)), 'tide', { bevel: 4.4, lift: 0.06 })
  .fill(arc(16, 14, 13.4, 60, 150, 0.7), 'frost', { flat: 4, seam: false })
  .fill(curve([[16, 28, 0.7], [21, 27, 0.8], [26, 28.2, 0.7]]), 'frost', { flat: 3, seam: false })

// One eye, a long way down
const deep = () => page()
  .fill(join(curve([[1.4, 4.4, 1.6], [6, 3, 2], [11, 4.6, 1.8], [16, 3, 2], [21, 4.6, 1.8], [26, 3, 2], [30.6, 4.4, 1.6]]), box(1.4, 4.4, 30.6, 30.4, 1)), 'tide', { bevel: 3, lift: (_x, y) => 0.2 - y / 34 })
  .fill(join(curve([[4, 30, 2.6], [5.4, 22, 2.2], [10, 20, 1.6]]), curve([[28, 30, 2.6], [26.6, 22, 2.2], [22, 20, 1.6]]), poly([[3, 30.6], [10, 22], [22, 22], [29, 30.6]], 0.6)), 'gloom', { bevel: 3, lift: -0.02 })
  .fill(poly([[6, 17], [16, 10.6], [26, 17], [16, 23]], 1.2), 'night', { flat: 0 })
  .fill(oval(16, 16.8, 8, 4.6), 'ember', { bevel: 3, lift: 0.16 })
  .fill(oval(16, 16.8, 4.4, 1.2), 'night', { flat: 0, seam: false })
  .fill(join(disc(24.6, 9.4, 1.3), disc(27, 6.8, 0.9)), 'frost', { flat: 4 })

// The tide stopped, and the wheel did not
const mill = () => millWheel(page()
  .fill(box(5, 3.4, 8.4, 9), 'slate', { bevel: 1.4, lift: 0.1 })
  .fill(box(3, 11, 17, 28), 'cream', { bevel: 3, lift: 0.08 })
  .fill(poly([[1.2, 13], [9.6, 4], [18.4, 13]], 0.5), 'coral', { bevel: 2.6, lift: 0.08 })
  .fill(box(5, 16, 9, 20.4, 0.4), 'spark', { flat: 4 }), 20.4, 17.4, 10)
  .fill(disc(20.4, 17.4, 4.6), 'wood', { bevel: 2, lift: 0.16 })
  .fill(disc(20.4, 17.4, 2.2), 'brass', { bevel: 2, lift: 0.16 })
  .fill(join(curve([[1.4, 26.4, 1.2], [6, 25, 1.6], [11, 26.8, 1.4], [16, 25, 1.6], [21, 26.8, 1.4], [26, 25, 1.6], [30.6, 26.4, 1.2]]), box(1.4, 26.8, 30.6, 30.6, 0.8)), 'tide', { bevel: 2, lift: 0.14 })

// Rung softly, at the edge of the reeds
const calling = () => {
  const sketch = page()
    .fill(join(arc(16, 13, 12.6, 160, 206, 0.9), arc(16, 13, 12.6, -26, 20, 0.9)), 'spark', { flat: 5 })
    .fill(box(14, 0.8, 18, 8, 1.6), 'wood', { bevel: 1.8, lift: 0.12 })
    .fill(disc(16, 22, 2.6), 'bronze', { bevel: 2, lift: 0.08 })
    .fill(join(curve([[16, 10, 3.4], [16, 14, 5], [16, 18, 6.4]]), box(7.6, 18, 24.4, 21.4, 1.4)), 'brass', { bevel: 5, lift: 0.08 })
    .fill(box(9, 16.4, 23, 17.6), 'brass', { flat: 5, seam: false, inside: true })
    .stamp(12, 10, [' #', '# ', '# ', '# '], { '#': 'lumen5' })
  for (const [foot, tip, top] of [[2.6, 1.6, 18], [7, 6, 22.6], [11.6, 11, 25], [16, 16.6, 25.6], [20.6, 21.6, 25], [25, 26.2, 22], [29.4, 30.4, 17]] as const) sketch.fill(curve([[foot, 31, 1.6], [foot + (tip - foot) * 0.4, (31 + top) / 2, 1.5], [tip, top, 0.4]]), 'bloom', { bevel: 1.8, lift: 0.12 })
  return sketch
}

export const feature = {
  deep, cove, starter, care, harbour, bonds, evolution, tides,
  mill, mate: () => helm(32), stair: () => stair(32), orrery: () => orrery(32), calling,
}
