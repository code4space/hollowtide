import { arc, box, curve, cut, disc, join, mirror, oval, poly, star, stroke, within } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'
import { heartAt } from './care.ts'

const small = () => new Sketch(24)

// A top that has not stopped yet
const playful = () => small()
  .fill(join(arc(12, 12, 11, 150, 196, 0.5, 0.9), arc(12, 12, 11, -30, 16, 0.5, 0.9)), 'steel', { flat: 4 })
  .fill(box(10.8, 1.6, 13.2, 8, 0.6), 'wood', { bevel: 1.2, lift: 0.08 })
  .fill(join(oval(12, 9.8, 8.6, 3.4), poly([[3.8, 10], [20.2, 10], [13.4, 20], [12, 23], [10.6, 20]], 0.4)), 'coral', { bevel: 4.4, lift: 0.02 })
  .fill(within(poly([[3.6, 9], [20.4, 9], [12, 22.6]], 0.6), box(0, 12, 24, 14.6)), 'spark', { bevel: 4, lift: 0.08, seam: false })
  .fill(oval(12, 8.4, 5, 1.2), 'coral', { flat: 5, seam: false })

// Two eyes over the edge of a blanket
const shy = () => small()
  .fill(join(disc(12, 11.6, 8.6), disc(4.6, 5, 2.8), disc(19.4, 5, 2.8)), 'gloom', { bevel: 5, lift: 0.1 })
  .stamp(7, 8, ['##     ##', 'w#     w#', '##     ##', '##     ##'], { '#': 'night0', w: 'pearl5' })
  .stamp(4, 11, ['##            ##'], { '#': 'coral3' })
  .fill(join(box(1.4, 14, 22.6, 22.6, 2), disc(6.4, 14.4, 2.3), disc(17.6, 14.4, 2.3)), 'spark', { bevel: 2.6, lift: 0 })
  .fill(join(disc(6, 19.4, 1.2), disc(12, 17.6, 1.2), disc(18, 19.6, 1.2)), 'cream', { flat: 5, seam: false })

// Somebody is on the other side of the keyhole
const curious = () => small()
  .fill(box(4, 1.4, 20, 22.6, 3), 'brass', { bevel: 2.6, lift: 0.04 })
  .fill(join(disc(12, 9.6, 5.2), poly([[9.6, 11], [14.4, 11], [16, 19.8], [8, 19.8]], 0.4)), 'night', { flat: 0 })
  .fill(oval(12, 9.6, 4, 3.4), 'cream', { flat: 5, seam: false })
  .fill(disc(12.6, 9.6, 2.1), 'gale', { bevel: 1.8, lift: 0.08, seam: false })
  .stamp(12, 9, ['##', '##'], { '#': 'night0' })
  .stamp(5, 3, ['#            #'], { '#': 'wood1' })
  .stamp(5, 20, ['#            #'], { '#': 'wood1' })

const sleepy = () => small()
  .fill(join(curve([[9.6, 16, 7], [11, 10, 5.4], [15.6, 5.4, 3], [20, 9.4, 1.8], [20.6, 13, 1.2]]), box(3, 13, 17, 19)), 'gloom', { bevel: 4.6, lift: 0.08 })
  .clear(box(0, 19.6, 24, 24))
  .fill(star(10.4, 11.6, 4, 2.9, 1), 'spark', { flat: 4, seam: false })
  .fill(disc(14.8, 7.6, 0.9), 'spark', { flat: 4, seam: false })
  .fill(disc(20.6, 15.4, 2.5), 'pearl', { bevel: 2.2, lift: 0.1 })
  .fill(box(1.4, 16.6, 18.4, 22, 2.5), 'pearl', { bevel: 2.2, lift: 0.08 })

// It was never here
const mischievous = () => {
  const half = join(curve([[12, 11, 3.6], [7.6, 9.8, 5], [2.6, 5, 0.6]]), oval(7.4, 12, 5.4, 5))
  const eye = poly([[4.2, 9.4], [9.8, 11.4], [9, 14], [5.4, 13.8]], 0.5)
  return small()
    .fill(curve([[19, 14, 0.9], [21.6, 17.4, 1.2], [20.4, 21.8, 0.5]]), 'crimson', { bevel: 1.4 })
    .fill(curve([[18, 15, 0.9], [17.6, 18.6, 1.2], [15, 22, 0.5]]), 'crimson', { bevel: 1.4, lift: 0.08 })
    .fill(join(half, mirror(half, 12)), 'venom', { bevel: 4.4, lift: 0.04 })
    .fill(join(eye, mirror(eye, 12)), 'cream', { flat: 5, seam: false })
    .stamp(8, 11, ['##     ##', '##     ##', '##     ##'], { '#': 'night0' })
}

// Room for one more under it
const protective = () => small()
  .fill(box(11.2, 9, 12.8, 20.4), 'wood', { flat: 3 })
  .fill(curve([[12, 19.6, 0.9], [11.2, 22, 0.9], [8.8, 21.4, 0.8]]), 'wood', { flat: 3, seam: false })
  .fill(cut(disc(12, 11.6, 10.4), box(0, 11.6, 24, 24), disc(5, 12.8, 2.6), disc(12, 12.8, 2.6), disc(19, 12.8, 2.6)), 'crimson', { bevel: 6, lift: 0.04 })
  .fill(within(cut(oval(12, 11.6, 3.8, 10.4), disc(12, 12.8, 2.6)), box(0, 0, 24, 11.6)), 'cream', { bevel: 6, lift: 0.06, seam: false })
  .fill(join(disc(17.4, 19.2, 3), disc(17.8, 16.6, 2)), 'spark', { bevel: 2.4, lift: 0.08 })
  .stamp(17, 16, ['#', ' '], { '#': 'night0' })
  .stamp(20, 17, ['#'], { '#': 'ember3' })

const affectionate = () => small()
  .fill(heartAt(16.4, 8.2, 5.6), 'crimson', { bevel: 4, lift: 0.04 })
  .fill(heartAt(8.8, 13.6, 7), 'coral', { bevel: 4.8, lift: 0.1 })
  .stamp(4, 11, [' ##', '#  '], { '#': 'pearl5' })
  .fill(heartAt(19, 19.2, 2.8), 'coral', { bevel: 2, lift: 0.1 })

export const nature = { playful, shy, curious, sleepy, mischievous, protective, affectionate }
