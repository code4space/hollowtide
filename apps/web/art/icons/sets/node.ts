import { box, curve, cut, disc, join, oval, poly, spin, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

// Markers stay near white, one accent each
const marker = () => new Sketch(32)
const WHITE = { bevel: 3, lift: 0.16 }

const battle = () => {
  const sketch = marker()
  for (const side of [-45, 45]) {
    const tilt = (shape: Shape) => spin(shape, side, 16, 15)
    sketch
      .fill(tilt(poly([[16, -2.4], [18.6, 1], [18.6, 20], [13.4, 20], [13.4, 1]])), 'pearl', { ...WHITE, bevel: 2.6 })
      .fill(tilt(box(14.6, 22, 17.4, 29)), 'pearl', { bevel: 1.6 })
      .fill(tilt(box(10.4, 19.6, 21.6, 22.8, 1.2)), 'coral', { bevel: 2 })
      .fill(tilt(disc(16, 29.4, 1.8)), 'coral', { bevel: 1.8 })
  }
  return sketch
}

const rival = () => marker()
  .fill(within(oval(16, 29.4, 12.4, 8.4), box(2, 0, 30, 30.6)), 'pearl', { ...WHITE, bevel: 4 })
  .fill(disc(16, 12.6, 7.4), 'pearl', { ...WHITE, bevel: 5 })
  .fill(join(poly([[7.6, 14], [6.4, 7], [10, 7.4], [10.6, 2.6], [15, 5], [18.6, 1.6], [20.4, 5.4], [25, 5], [23.4, 9.4], [25.6, 13.6], [22, 11.4], [15, 9.4], [10.4, 11]], 0.4)), 'gloom', { bevel: 3 })
  .fill(join(curve([[9, 20.4, 1.6], [16, 22.8, 2], [23, 20.4, 1.6]]), stroke([[21, 22, 1.8], [23.4, 28.4, 2.2]])), 'coral', { bevel: 2 })
  .stamp(12, 13, ['#    #', '#    #', '#    #'], { '#': 'night0' })

const elite = () => marker()
  .fill(curve([[9, 12, 2.6], [4.4, 11, 2.6], [2.8, 6.6, 1.8], [5.4, 2.4, 0.6]]), 'coral', { bevel: 2.4 })
  .fill(curve([[23, 12, 2.6], [27.6, 11, 2.6], [29.2, 6.6, 1.8], [26.6, 2.4, 0.6]]), 'coral', { bevel: 2.4 })
  .fill(join(oval(16, 14.6, 9.4, 9.2), box(10.6, 18, 21.4, 28.4, 2)), 'pearl', { ...WHITE, bevel: 5 })
  .fill(join(oval(11.8, 16, 2.7, 3), oval(20.2, 16, 2.7, 3), poly([[16, 19.4], [14.4, 22], [17.6, 22]], 0.3)), 'night', { flat: 0, seam: false })
  .stamp(13, 25, ['#    #', '#    #', '#    #'], { '#': 'night0' })

const event = () => {
  const tilt = (shape: Shape) => spin(shape, 38, 16, 16)
  return marker()
    .fill(tilt(join(box(9.6, 11, 22.4, 30.6, 4), box(13, 4, 19, 14, 1))), 'frost', { bevel: 3, lift: 0.1 })
    .fill(tilt(box(12.4, 14.4, 19.6, 27.6, 1)), 'cream', { bevel: 1.4, lift: 0.16 })
    .fill(tilt(box(14, 17, 18, 18.4)), 'coral', { flat: 3, seam: false })
    .fill(tilt(box(14, 20.4, 18, 21.8)), 'coral', { flat: 3, seam: false })
    .fill(tilt(box(12.2, 3.4, 19.8, 6.2, 1)), 'frost', { bevel: 1.4, lift: 0.16 })
    .fill(tilt(box(13.6, 0, 18.4, 3.8, 0.6)), 'wood', { bevel: 1.6 })
}

const camp = () => marker()
  .fill(join(stroke([[16, 7, 1], [13, 2.4, 1]]), stroke([[16, 7, 1], [19, 2.4, 1]])), 'wood', { bevel: 1.2 })
  .fill(poly([[16, 4.4], [30, 27.6], [2, 27.6]], 0.6), 'pearl', { ...WHITE, bevel: 4 })
  .fill(poly([[16, 4.4], [30, 27.6], [19, 27.6]], 0.4), 'pearl', { flat: 2, seam: false })
  .fill(poly([[16, 12.4], [21.4, 27.8], [10.6, 27.8]]), 'night', { flat: 0, seam: false })
  .fill(join(curve([[16, 25, 2.6], [15.6, 21.4, 1.4], [16.6, 18, 0.3]])), 'spark', { bevel: 2, lift: 0.1 })

const hidden = () => {
  const tilt = (shape: Shape) => spin(shape, 45, 16, 16)
  return marker()
    .fill(tilt(join(box(14.2, 12, 17.8, 31, 0.8), box(17, 23, 22.4, 25.8, 0.6), box(17, 27.6, 21.4, 30.6, 0.6))), 'pearl', { ...WHITE, bevel: 2 })
    .fill(tilt(cut(disc(16, 4.6, 6.6), disc(16, 4.6, 3))), 'pearl', { ...WHITE, bevel: 2.4 })
    .fill(tilt(box(12.6, 12, 19.4, 14.6, 1)), 'coral', { bevel: 1.6 })
}

const warden = () => marker()
  .fill(poly([[2.4, 7.4], [10, 14.4], [16, 3.2], [22, 14.4], [29.6, 7.4], [26.8, 23], [5.2, 23]], 0.6), 'lumen', { bevel: 4, lift: 0.12 })
  .fill(join(disc(3.4, 7, 2.2), disc(16, 3.6, 2.4), disc(28.6, 7, 2.2)), 'pearl', { ...WHITE, bevel: 2 })
  .fill(box(4.6, 22.4, 27.4, 28.6, 1.4), 'lumen', { bevel: 2.6, lift: 0.1 })
  .fill(poly([[16, 20.4], [20, 25.4], [16, 30.4], [12, 25.4]]), 'coral', { bevel: 3 })

const unknown = () => marker()
  .fill(curve([[8.6, 11.4, 2.8], [10, 6.2, 3], [16, 4.4, 3.1], [22.4, 7.4, 3.1], [22, 12.6, 3.1], [17, 16, 3], [16, 20.4, 2.6]]), 'pearl', { ...WHITE, bevel: 3 })
  .fill(disc(16, 27, 3.1), 'pearl', { ...WHITE, bevel: 3 })

const lamp = () => marker()
  .fill(cut(disc(16, 5.6, 4.6), disc(16, 5.6, 2.6)), 'pearl', { ...WHITE, bevel: 1.6 })
  .fill(poly([[16, 6.6], [24.4, 12], [7.6, 12]], 0.8), 'pearl', { ...WHITE, bevel: 2.4 })
  .fill(box(8.6, 12, 23.4, 26, 1.4), 'spark', { bevel: 5, lift: 0.14 })
  .fill(curve([[16, 22.6, 2.4], [15.6, 19, 1.5], [16.4, 14.8, 0.4]]), 'lumen', { flat: 5, seam: false })
  .fill(join(box(8, 12, 10.6, 26), box(21.4, 12, 24, 26)), 'pearl', { ...WHITE, bevel: 1.6 })
  .fill(box(6.6, 25.6, 25.4, 29.6, 1), 'pearl', { ...WHITE, bevel: 2 })

const vane = () => marker()
  .fill(box(14.8, 4, 17.2, 29), 'pearl', { ...WHITE, bevel: 1.4 })
  .fill(poly([[16, 24.6], [23.4, 30.4], [8.6, 30.4]], 0.5), 'pearl', { ...WHITE, bevel: 2 })
  .fill(join(box(9, 19.6, 23, 21.6), disc(9, 20.6, 1.9), disc(23, 20.6, 1.9)), 'coral', { bevel: 1.8 })
  .fill(join(box(6, 9.6, 25, 12.4), poly([[21.6, 5.4], [30.4, 11], [21.6, 16.6]], 0.3), poly([[1.6, 5.6], [6.4, 5.6], [10.6, 11], [6.4, 16.4], [1.6, 16.4], [4.8, 11]], 0.3)), 'pearl', { ...WHITE, bevel: 2.4 })
  .fill(disc(16, 3.4, 2.2), 'coral', { bevel: 2 })

const spring = () => marker()
  .fill(join(curve([[15.6, 23, 1.4], [14.6, 11, 1.8], [9.4, 6.6, 1.8], [5.4, 11, 1.4], [5, 15.4, 0.6]]), curve([[16.4, 23, 1.4], [17.4, 11, 1.8], [22.6, 6.6, 1.8], [26.6, 11, 1.4], [27, 15.4, 0.6]])), 'frost', { bevel: 2, lift: 0.14 })
  .fill(join(disc(16, 5.4, 2.4), poly([[16, 0.8], [14, 4.6], [18, 4.6]])), 'frost', { bevel: 2.4, lift: 0.14 })
  .fill(join(within(oval(16, 21, 13.4, 9.6), box(0, 21, 32, 32)), box(11, 28, 21, 31, 0.8)), 'pearl', { ...WHITE, bevel: 3.4 })
  .fill(oval(16, 21, 13.4, 2.6), 'tide', { bevel: 2, lift: 0.1 })

const seal = () => marker()
  .fill(join(...Array.from({ length: 12 }, (_, i) => disc(16 + Math.cos((i * Math.PI) / 6) * 11.4, 16 + Math.sin((i * Math.PI) / 6) * 11.4, 3))), 'pearl', { ...WHITE, bevel: 2.6 })
  .fill(disc(16, 16, 11.6), 'pearl', { ...WHITE, bevel: 3 })
  .fill(disc(16, 16, 9), 'tide', { bevel: 3, lift: 0.04 })
  .fill(join(...[11.6, 16, 20.4].map((y) => curve([[8, y + 1, 0.9], [11, y - 0.8, 1.2], [14.4, y + 0.9, 1.1], [17.8, y - 0.8, 1.2], [21, y + 0.9, 1.1], [24.4, y - 0.8, 0.9]]))), 'pearl', { flat: 5, seam: false, clip: disc(16, 16, 8) })

export const node = { battle, rival, elite, event, camp, hidden, warden, unknown, lamp, vane, spring, seal }
