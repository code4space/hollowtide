import { box, curve, cut, disc, join, oval, poly, spin, stroke } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const brew = () => new Sketch(24)
  .fill(join(disc(11.4, 15.6, 6.8), box(9, 7, 13.8, 12)), 'pearl', { bevel: 3 })
  .fill(cut(disc(11.4, 15.6, 5.7), box(0, 0, 24, 12.4)), 'ember', { bevel: 4, seam: false, lift: 0.1 })
  .fill(box(8, 6.6, 14.8, 9, 0.8), 'pearl', { bevel: 1.6 })
  .fill(disc(11, 4, 2), 'spark', { bevel: 2.2, lift: 0.1 })
  .fill(disc(16.5, 4.5, 1.6), 'spark', { bevel: 1.8, lift: 0.1 })
  .fill(disc(20, 9, 1.2), 'spark', { bevel: 1.4, lift: 0.1 })
  .stamp(7, 13, ['#', '#', ' #'], { '#': 'pearl5' })
  .stamp(10, 14, ['  oo', '  oo', 'o   ', '   o'], { o: 'spark4' })

const anchor = () => new Sketch(24)
  .fill(cut(disc(11, 4.4, 3), disc(11, 4.4, 1.1)), 'steel', { bevel: 1.6 })
  .fill(curve([[2, 13.4, 0.5], [3.8, 18, 1.6], [11, 20.8, 2], [18.2, 18, 1.6], [20, 13.4, 0.5]]), 'steel', { bevel: 2 })
  .fill(box(9.4, 6.4, 12.6, 21), 'steel', { bevel: 1.8 })
  .fill(box(4.8, 7.6, 17.2, 10.2, 1), 'steel', { bevel: 1.6 })
  .fill(curve([[11, 4.4, 1], [15.6, 2.8, 1.1], [20.4, 5, 1.2], [21, 9.6, 1.2], [16.6, 12.6, 1.2], [10.6, 14, 1.2], [6.6, 13.4, 1]]), 'brass', { bevel: 1.3, lift: 0.08 })

const fog = () => new Sketch(24)
  .fill(box(3.4, 7, 20.6, 22.6, 4.6), 'frost', { bevel: 1.6 })
  .fill(box(5.6, 8.4, 18.4, 20.6, 3), 'night', { flat: 1, seam: false })
  .fill(join(disc(8.6, 16.6, 2.6), disc(13, 13.8, 3.4), disc(16.6, 17, 2.4), box(5.6, 17, 18.4, 20.6, 2.6)), 'pearl', { bevel: 3, lift: 0.1, seam: false, clip: box(5.6, 8.4, 18.4, 20.6, 3) })
  .fill(box(6.4, 5, 17.6, 8, 1), 'wood', { bevel: 1.6 })
  .fill(box(7.4, 1.6, 16.6, 5.4, 1.4), 'wood', { bevel: 1.8, lift: 0.1 })

const secondWind = () => {
  const sketch = new Sketch(24).fill(stroke([[12, 11, 1], [12, 22.2, 1]]), 'wood', { bevel: 1 })
  for (const turn of [0, 90, 180, 270]) {
    const hue = turn % 180 ? 'coral' : 'cream'
    sketch
      .fill(spin(poly([[12, 10], [12, 1.2], [19.6, 4.4]], 0.3), turn, 12, 10), hue, { bevel: 3 })
      .fill(spin(poly([[12, 10], [12, 1.2], [14.6, 6.4]]), turn, 12, 10), hue, { flat: 1, seam: false })
  }
  return sketch.fill(disc(12, 10, 1.6), 'spark', { bevel: 1.4 })
}

const balm = () => new Sketch(24)
  .fill(disc(15.2, 8.6, 7), 'steel', { bevel: 1.8 })
  .fill(disc(15.2, 8.6, 4.8), 'tide', { bevel: 3 })
  .stamp(12, 7, ['  ## ', ' #  #', '#   #'], { '#': 'frost5' })
  .fill(join(oval(10.6, 18.6, 9, 3.4), box(1.6, 14.6, 19.6, 18.6)), 'steel', { bevel: 3 })
  .fill(oval(10.6, 14.6, 9, 3.4), 'steel', { bevel: 1.4, lift: 0.1 })
  .fill(oval(10.6, 14.2, 6.8, 2.4), 'cream', { bevel: 2.4, lift: 0.14 })
  .stamp(9, 12, [' ## ', '#   '], { '#': 'cream5' })

const ward = () => new Sketch(24)
  .fill(join(
    stroke([[12, 22, 2.1], [12, 13, 1.8], [12.8, 7, 1.5], [11.6, 2.8, 1.6]]),
    curve([[12, 17, 1.6], [6.8, 14, 1.5], [4.4, 9.4, 1.4], [3.2, 6, 1.6]]), stroke([[6.4, 13, 1.2], [8.2, 7.6, 1.5]]),
    curve([[12, 15, 1.6], [17, 12.6, 1.5], [19.4, 8, 1.4], [20.8, 5, 1.6]]), stroke([[17.6, 12, 1.2], [16.4, 6, 1.5]]),
  ), 'coral', { bevel: 2.2 })
  .fill(stroke([[14, 19.4, 0.9], [18, 21.6, 1.2]]), 'tide', { bevel: 1.2 })
  .fill(box(9, 17.6, 15, 20.4, 0.8), 'tide', { bevel: 1.6 })

export const item = { brew, anchor, fog, secondWind, balm, ward }
