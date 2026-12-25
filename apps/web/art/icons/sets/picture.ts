import { box, curve, cut, disc, join, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

// Small still lifes for empty and broken screens, 80 by 56
const canvas = () => new Sketch(80, 56)

function shore(sketch: Sketch) {
  sketch.fill(oval(40, 47, 37, 7.4), 'cream', { bevel: 7, lift: 0.02 })
  sketch.fill(within(oval(40, 47, 37, 7.4), oval(18, 53, 30, 5)), 'cream', { flat: 2, seam: false })
  return sketch
    .stamp(12, 46, ['##', '  '], { '#': 'cream2' }).stamp(62, 45, ['##'], { '#': 'cream2' }).stamp(54, 50, ['###'], { '#': 'cream2' })
}

const lay = (shape: Shape) => spin(shape, 18, 40, 36)
const glass = lay(join(box(20, 26, 48, 44, 8), box(46, 31, 60, 39, 2)))
const bottle = () => shore(canvas())
  .fill(lay(box(58, 31.6, 65, 38.4, 1)), 'wood', { bevel: 3, lift: 0.1 })
  .fill(glass, 'gale', { bevel: 8, lift: 0.04 })
  .fill(lay(box(25, 30.4, 44, 39.6, 3)), 'cream', { bevel: 5, lift: 0.1 })
  .fill(lay(join(box(28, 33, 41, 34), box(28, 36, 38, 37))), 'cream', { flat: 1, seam: false })
  .fill(lay(box(32.6, 30, 35.6, 40)), 'crimson', { bevel: 2, seam: false })
  .fill(lay(box(24, 27.6, 44, 29)), 'frost', { flat: 5, seam: false })
  .fill(lay(box(48, 32.2, 56, 33.4)), 'frost', { flat: 5, seam: false })
  .fill(oval(30, 47.6, 17, 3), 'cream', { bevel: 3, lift: 0.08 })
  .fill(star(66, 20, 4, 5, 1.4), 'lumen', { flat: 5 }).fill(star(14, 28, 4, 3.4, 1), 'lumen', { flat: 5 })

const lamp = () => shore(canvas())
  .fill(spin(box(37, 10, 43, 48, 0.6), 9, 40, 46), 'wood', { bevel: 3 })
  .fill(spin(box(34, 26, 48, 29.4, 0.6), 9, 40, 46), 'wood', { bevel: 1.8, lift: 0.08 })
  .fill(curve([[46, 12, 1], [56, 11, 1], [58, 17, 1]]), 'slate', { bevel: 1.4 })
  .fill(box(51, 18, 65, 21, 1), 'brass', { bevel: 1.8 })
  .fill(box(52.4, 21, 63.6, 33, 0.6), 'night', { bevel: 5, lift: 0.1 })
  .fill(box(51, 33, 65, 36, 1), 'brass', { bevel: 1.8 })
  .stamp(54, 22, ['#   #', ' # # ', '  #  ', '  ## ', ' #  #'], { '#': 'night4' })
  .fill(stroke([[58, 32, 0.8], [58, 28, 0.8]]), 'cream', { flat: 4 })
  .fill(curve([[58, 26, 1.2], [60, 22, 1.4], [57, 15, 1.8], [61, 8, 1.4], [59, 3, 0.8]]), 'slate', { bevel: 1.8, lift: 0.14 })
  .fill(poly([[12, 45], [30, 42], [31, 45.4], [13, 49]], 0.4), 'wood', { bevel: 2, lift: 0.06 })
  .fill(poly([[17, 40], [20, 39], [27, 50], [23, 51]], 0.4), 'wood', { bevel: 2, lift: 0.02 })

const nest = () => {
  const sketch = shore(canvas())
  sketch.fill(oval(40, 42, 21, 8.6), 'wood', { bevel: 7, lift: 0 }).fill(oval(40, 39, 15.6, 4.8), 'night', { bevel: 5, lift: -0.1 })
  for (const [x, y, dx, dy] of [[21, 43, 14, 5], [30, 48, 18, -2], [44, 49, 14, -5], [24, 39, 9, -4], [48, 36, 12, 4], [54, 46, 7, -5], [34, 45, 11, 3]] as const) {
    sketch.fill(stroke([[x, y, 0.9], [x + dx, y + dy, 0.7]]), 'wood', { flat: 4 })
  }
  return sketch
    .fill(within(curve([[33, 41, 1.8], [40, 38, 2.2], [47, 41, 1.8]]), box(0, 0, 80, 42)), 'gale', { bevel: 2, lift: 0.08 })
    .fill(curve([[50, 38, 0.6], [57, 28, 2.4], [66, 20, 1]]), 'pearl', { bevel: 2, lift: 0.12 })
    .fill(stroke([[50, 38, 0.4], [65, 21, 0.4]]), 'pearl', { flat: 2, inside: true, seam: false })
    .stamp(26, 20, [' # ', '###', ' # '], { '#': 'lumen4' }).stamp(16, 30, ['#'], { '#': 'lumen4' })
}

const crate = () => shore(canvas())
  .fill(poly([[24, 22], [56, 22], [58, 47], [22, 47]], 0.6), 'wood', { bevel: 4, lift: -0.06 })
  .fill(poly([[27, 25], [53, 25], [54, 32], [26, 32]]), 'night', { flat: 0 })
  .fill(join(box(22, 32, 58, 38), box(22, 40, 58, 47)), 'wood', { bevel: 3, lift: 0.06 })
  .fill(join(box(22, 22, 27, 47.6), box(53, 22, 58, 47.6)), 'wood', { bevel: 2, lift: 0.12 })
  .fill(spin(box(24, 14, 60, 19, 0.6), -12, 42, 16), 'wood', { bevel: 2.4, lift: 0.14 })
  .stamp(23, 34, ['#'], { '#': 'slate4' }).stamp(56, 34, ['#'], { '#': 'slate4' }).stamp(23, 43, ['#'], { '#': 'slate4' }).stamp(56, 43, ['#'], { '#': 'slate4' })
  .fill(cut(disc(40, 40, 4), disc(40, 40, 2.4)), 'cream', { flat: 3, seam: false })
  .fill(join(disc(66, 45, 3), oval(70, 46, 2, 1.4)), 'crimson', { bevel: 3 })

export const picture = { bottle, lamp, nest, crate }
