import { arc, box, curve, cut, disc, join, mirror, oval, poly, spin, stroke } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

// What hangs over somebody in a fight with a Sleeper
const anchor = () => {
  const fluke = poly([[1.2, 11.4], [6.6, 14.2], [2.2, 18]], 0.2)
  return page()
    .fill(cut(disc(12, 4, 3.2), disc(12, 4, 1.4)), 'steel', { bevel: 1.4, lift: 0.1 })
    .fill(box(6.4, 7.4, 17.6, 9.8, 1), 'wood', { bevel: 1.4, lift: 0.08 })
    .fill(join(box(10.6, 6.4, 13.4, 21), arc(12, 11.6, 8.6, 15, 165, 1.4)), 'steel', { bevel: 1.8, lift: 0.04 })
    .fill(join(fluke, mirror(fluke, 12)), 'steel', { bevel: 1.8, lift: 0.12 })
    .stamp(11, 8, ['#', '#', '#'], { '#': 'steel5' })
}

const bolt = () => page()
  .fill(poly([[14.6, 0.8], [4, 13.4], [10.4, 13.4], [7.6, 23.2], [20, 9.6], [13.4, 9.6]], 0.3), 'spark', { bevel: 2.6, lift: 0.12 })
  .stamp(11, 4, ['  #', ' # ', '#  '], { '#': 'pearl5' })

const lamp = () => page()
  .fill(arc(12, 5.4, 3.4, 180, 360, 0.8), 'brass', { bevel: 1.2 })
  .fill(join(box(6.6, 5, 17.4, 7.6, 0.8), box(5.6, 18.4, 18.4, 21.6, 0.8)), 'brass', { bevel: 1.4, lift: 0.06 })
  .fill(box(7, 7.4, 17, 18.6, 1.6), 'spark', { bevel: 3.4, lift: 0.12 })
  .fill(oval(12, 13.6, 2.2, 3.4), 'pearl', { flat: 5, seam: false })

const bubble = () => page()
  .fill(disc(12, 12, 10.4), 'frost', { bevel: 5, lift: 0.04 })
  .fill(disc(12.6, 12.8, 7.6), 'frost', { flat: 2, seam: false })
  .fill(oval(13, 15, 4, 3), 'ember', { flat: 3, seam: false })
  .stamp(6, 5, ['  ###', ' ##  ', '##   ', '#    '], { '#': 'pearl5' })

// An arm that feels about for you
const hand = () => page()
  .fill(curve([[21.4, 23, 4.2], [20, 14, 3.8], [14.6, 6.4, 3.2], [7, 5.6, 2.7], [3.6, 10.6, 2.2], [7.2, 14, 1.8], [10.4, 11.6, 1.3]]), 'gloom', { bevel: 3, lift: 0.1 })
  .fill(join(disc(17.4, 17.4, 1.5), disc(16.6, 12.4, 1.4), disc(12.6, 8.8, 1.3), disc(8, 8.4, 1.1)), 'pearl', { flat: 4 })

const wave = () => page()
  .fill(join(curve([[2.6, 20, 1.8], [3.6, 12.4, 2.6], [9, 6, 2.8], [15, 7, 2], [16.4, 11, 1.2]]), poly([[1.4, 23], [2, 14], [8, 9], [10.4, 15.6], [16, 19.4], [22.6, 18.4], [22.6, 23]], 0.3)), 'tide', { bevel: 3.4, lift: 0.08 })
  .fill(curve([[4.6, 14, 0.8], [8, 8.4, 0.9], [13, 6.6, 0.8]]), 'pearl', { flat: 5, seam: false })
  .fill(curve([[9, 21, 0.6], [14, 20.6, 0.6], [20, 21.4, 0.6]]), 'frost', { flat: 4, seam: false })

const clock = () => page()
  .fill(disc(12, 12, 10.6), 'brass', { bevel: 2.4, lift: 0.06 })
  .fill(disc(12, 12, 7.8), 'cream', { bevel: 2, lift: 0.1 })
  .fill(join(stroke([[12, 12, 0.9], [12, 6.4, 0.7]]), spin(stroke([[12, 12, 0.9], [12, 7.8, 0.8]]), -60, 12, 12)), 'night', { flat: 1, seam: false })
  .fill(disc(12, 12, 1.4), 'crimson', { flat: 3, seam: false })

// Both cheeks full, and it will not say with what
const breath = () => page()
  .fill(join(...[-64, -34, 0, 34, 64].map((turn) => spin(poly([[10.8, 4], [11.4, 0.6], [12.6, 0.6], [13.2, 4]], 0.2), turn, 12, 13))), 'brass', { bevel: 1, lift: 0.1 })
  .fill(oval(12, 13.4, 10, 9), 'ember', { bevel: 5, lift: 0.1 })
  .fill(join(oval(6.4, 16, 2.6, 2.2), oval(17.6, 16, 2.6, 2.2)), 'spark', { flat: 5, seam: false })
  .fill(join(disc(8, 10, 2.1), disc(16, 10, 2.1)), 'pearl', { flat: 5 })
  .fill(join(disc(8.4, 10.2, 0.9), disc(15.6, 10.2, 0.9)), 'night', { flat: 1, seam: false })
  .fill(cut(oval(12, 16.4, 2.4, 2), oval(12, 16.4, 0.8, 0.5)), 'night', { flat: 2, seam: false })

export const sleeper = { anchor, bolt, lamp, bubble, hand, wave, clock, breath }
