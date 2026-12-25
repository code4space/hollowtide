import { box, curve, cut, disc, join, oval, poly, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const sky = () => new Sketch(32)
const cloud = (x: number, y: number, size = 1): Shape => join(
  disc(x - 6 * size, y + 1 * size, 4 * size), disc(x - 1 * size, y - 2.4 * size, 5 * size), disc(x + 5.4 * size, y, 4.4 * size), box(x - 9 * size, y, x + 9 * size, y + 5 * size, 2.4 * size),
)

const springTide = () => sky()
  .fill(join(curve([[1.4, 27, 2], [4, 16, 3.6], [11, 7, 4.2], [20, 5.6, 3.4], [25, 10.4, 2], [22.6, 14.6, 1]]), poly([[1, 30], [2.4, 17], [9, 8], [15, 8], [11.4, 16], [13, 23], [20, 27], [31, 26], [31, 30.6], [1, 30.6]], 0.4)), 'tide', { bevel: 5, lift: 0.06 })
  .fill(curve([[5.6, 26, 0.9], [7, 18, 1], [11.6, 11.4, 0.8]]), 'frost', { flat: 4, seam: false })
  .fill(curve([[10.8, 27, 0.8], [10, 21.6, 0.8]]), 'frost', { flat: 3, seam: false })
  .fill(join(disc(12, 5.2, 2.2), disc(16.6, 3.6, 2.4), disc(21.6, 4.4, 2.2), disc(25.4, 8, 1.9), disc(24.6, 12.4, 1.6)), 'pearl', { bevel: 2, lift: 0.2 })
  .fill(curve([[14, 27.4, 1.2], [19, 26, 1.4], [24, 27.6, 1.2], [30, 25.6, 1.3]]), 'pearl', { bevel: 1.4, lift: 0.2 })
  .stamp(27, 15, [' # ', '###', '###', ' # '], { '#': 'frost4' })

const kilnHeat = () => sky()
  .fill(curve([[5, 10, 0.6], [7, 6.6, 1.2], [5.4, 3.4, 0.4]]), 'ember', { flat: 4 })
  .fill(curve([[16, 7.4, 0.6], [18, 4, 1.3], [16.4, 0.8, 0.4]]), 'ember', { flat: 4 })
  .fill(curve([[26, 10, 0.6], [28, 6.6, 1.2], [26.4, 3.4, 0.4]]), 'ember', { flat: 4 })
  .fill(join(within(oval(16, 22, 12.6, 13), box(0, 0, 32, 22.4)), box(3.4, 21, 28.6, 30.4, 0.8)), 'stone', { bevel: 4, lift: 0.02 })
  .stamp(6, 14, ['      ####      ####  ', '                      ', '                      ', '  ####             ###'], { '#': 'stone1' })
  .fill(join(disc(16, 23.6, 6), box(10, 23.6, 22, 30.6)), 'night', { flat: 0 })
  .fill(join(curve([[16, 28.6, 4.2], [15.4, 24, 2.6], [17, 20, 0.6]]), curve([[12.6, 28.6, 1.8], [11.8, 24.6, 0.4]]), curve([[19.4, 28.6, 1.8], [20.4, 24, 0.4]])), 'ember', { bevel: 3, lift: 0.1, clip: box(10.6, 0, 21.4, 30) })
  .fill(curve([[16, 28.8, 2.2], [16.2, 24.8, 0.8]]), 'spark', { flat: 5, seam: false })
  .fill(box(2.6, 28.6, 29.4, 30.8, 0.6), 'stone', { bevel: 1.4, lift: -0.14 })

const thunderhead = () => sky()
  .fill(cloud(17.4, 8.6, 1.2), 'slate', { bevel: 6, lift: 0.04 })
  .fill(cloud(13.4, 12, 1.24), 'gloom', { bevel: 6, lift: 0.04 })
  .fill(poly([[16.6, 14], [22, 14], [18.6, 20.4], [22.4, 20.4], [12.4, 31.4], [15, 23.4], [11, 23.4]], 0.2), 'spark', { bevel: 3, lift: 0.14 })
  .fill(join(stroke([[7, 20.6, 0.9], [4.6, 26, 0.9]]), stroke([[26.4, 19.6, 0.9], [24, 25, 0.9]])), 'frost', { flat: 4 })

const overgrowth = () => sky()
  .fill(curve([[16, 31, 2], [13, 24, 2], [18.4, 17, 1.9], [14, 9.4, 1.6], [18, 3.6, 0.9]]), 'bloom', { bevel: 2, lift: -0.16 })
  .fill(curve([[13.4, 23, 0.8], [7, 21, 3.8], [1.4, 24.6, 0.5]]), 'bloom', { bevel: 3.4, lift: 0.1 })
  .fill(curve([[17.6, 18, 0.8], [24.4, 16, 3.8], [30.6, 19.4, 0.5]]), 'bloom', { bevel: 3.4, lift: 0.06 })
  .fill(curve([[14.6, 11, 0.8], [8.4, 8.6, 3.2], [3, 11.2, 0.5]]), 'bloom', { bevel: 3, lift: 0.16 })
  .fill(curve([[14, 27, 0.8], [22, 27, 3], [28.4, 30, 0.5]]), 'bloom', { bevel: 3, lift: 0 })
  .fill(star(20.8, 6.4, 5, 5.8, 3.4, -90, 0.8), 'venom', { bevel: 3, lift: 0.14 })
  .fill(disc(20.8, 6.6, 1.9), 'spark', { bevel: 1.6, lift: 0.1 })

const longDusk = () => sky()
  .fill(join(...[-90, -54, -126, -20, -160].map((turn) => arcRay(turn))), 'spark', { flat: 4 })
  .fill(within(disc(16, 19.6, 9), box(0, 0, 32, 20)), 'coral', { bevel: 5, lift: 0.14 })
  .fill(box(2.4, 19.4, 29.6, 22, 1), 'gloom', { bevel: 1.4, lift: 0.2 })
  .fill(box(5, 23.2, 24, 25.6, 1), 'gloom', { bevel: 1.4, lift: 0.08 })
  .fill(box(10, 26.8, 28, 29.2, 1), 'gloom', { bevel: 1.4, lift: -0.04 })
  .stamp(11, 22, ['  ######  '], { '#': 'coral4' })
  .fill(cut(disc(25, 6.4, 4.6), disc(27.6, 5, 4.2)), 'pearl', { bevel: 2, lift: 0.16 })

function arcRay(degrees: number): Shape {
  const [dx, dy] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
  return stroke([[16 + dx * 11.4, 19 + dy * 11.4, 0.9], [16 + dx * 15.4, 19 + dy * 15.4, 0.9]])
}

export const weather = { springTide, kilnHeat, thunderhead, overgrowth, longDusk }
