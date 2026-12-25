import { hex } from '../../kit/color.ts'
import { Canvas } from '../../kit/png.ts'
import type { Hue } from '../kit/palette.ts'
import { arc, box, curve, cut, disc, join, mirror, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'
import { signs } from './signs.ts'

const target = () => new Sketch(24)
  .fill(cut(disc(12, 12, 8.4), disc(12, 12, 5.8)), 'crimson', { bevel: 1.6, lift: 0.1 })
  .fill(join(...[0, 90, 180, 270].map((turn) => spin(poly([[10.4, 1.2], [13.6, 1.2], [12, 7.8]], 0.3), turn, 12, 12))), 'lumen', { bevel: 1.6, lift: 0.1 })
  .fill(box(11, 11, 13, 13), 'crimson', { flat: 4 })

const turn = () => new Sketch(24)
  .fill(join(poly([[6, 4], [18, 4], [17.4, 8.4], [13, 12], [17.4, 15.6], [18, 20], [6, 20], [6.6, 15.6], [11, 12], [6.6, 8.4]], 0.2)), 'frost', { bevel: 2 })
  .fill(join(poly([[8, 7], [16, 7], [12.4, 11], [11.6, 11]]), box(11.5, 10, 12.5, 18), poly([[12, 14.4], [16, 18.6], [8, 18.6]])), 'spark', { flat: 3, seam: false })
  .fill(box(4, 1.6, 20, 5, 1), 'brass', { bevel: 1.8 })
  .fill(box(4, 19, 20, 22.4, 1), 'brass', { bevel: 1.8 })

const lock = () => new Sketch(24)
  .fill(cut(join(disc(12, 8, 6), box(6, 8, 18, 13)), disc(12, 8, 3.2), box(8.8, 8, 15.2, 14)), 'steel', { bevel: 1.8 })
  .fill(box(3.6, 10.6, 20.4, 22.2, 2), 'brass', { bevel: 3 })
  .fill(join(disc(12, 15, 2), poly([[12, 14], [13.8, 19.6], [10.2, 19.6]])), 'night', { flat: 0, seam: false })

const check = () => new Sketch(24)
  .fill(poly([[2.4, 12.4], [5.6, 9], [9.6, 13], [18.4, 3.6], [21.6, 7], [9.6, 20]], 0.6), 'bloom', { bevel: 2.8, lift: 0.08 })

const arrow = () => new Sketch(24)
  .fill(poly([[2.4, 8.8], [11.6, 8.8], [11.6, 3], [21.6, 12], [11.6, 21], [11.6, 15.2], [2.4, 15.2]], 0.5), 'brass', { bevel: 3, lift: 0.06 })

const close = () => new Sketch(24)
  .fill(join(stroke([[5.4, 5.4, 2.6], [18.6, 18.6, 2.6]]), stroke([[18.6, 5.4, 2.6], [5.4, 18.6, 2.6]])), 'crimson', { bevel: 2.8, lift: 0.06 })

const coinflip = () => new Sketch(24)
  .fill(arc(12, 12, 9.8, 150, 250, 0.7, 1.5), 'frost', { bevel: 1.4, lift: 0.1 })
  .fill(arc(12, 12, 9.8, -30, 70, 0.7, 1.5), 'frost', { bevel: 1.4, lift: 0.1 })
  .fill(spin(oval(12.8, 12.8, 5, 7), 24, 12, 12), 'brass', { bevel: 2, lift: -0.2 })
  .fill(spin(oval(11.6, 11.8, 5, 7), 24, 12, 12), 'spark', { bevel: 1.6 })
  .fill(spin(poly([[11.6, 7.4], [14, 11.8], [11.6, 16.2], [9.2, 11.8]]), 24, 12, 12), 'brass', { flat: 2, seam: false })

const chest = () => new Sketch(32)
  .fill(box(2.6, 14, 29.4, 28.6, 1), 'wood', { bevel: 3 })
  .fill(join(within(oval(16, 14.4, 13.4, 10.6), box(0, 0, 32, 14.6)), box(2.6, 12, 29.4, 15.4)), 'wood', { bevel: 5, lift: 0.08 })
  .fill(join(box(5.4, 3, 9.6, 28.6), box(22.4, 3, 26.6, 28.6)), 'brass', { bevel: 2, inside: true })
  .fill(box(2, 13.4, 30, 16.6, 0.6), 'brass', { bevel: 1.6 })
  .fill(box(12.6, 12, 19.4, 20.4, 1), 'brass', { bevel: 2, lift: 0.1 })
  .fill(join(disc(16, 15.6, 1.2), box(15.4, 15.6, 16.6, 18.6)), 'night', { flat: 0, seam: false })

const scroll = () => new Sketch(32)
  .fill(box(6.4, 5, 25.6, 27, 0.6), 'cream', { bevel: 3, lift: 0.08 })
  .stamp(10, 11, ['aaaaaaaaaaa', '           ', '           ', 'bbbbbbbbbbbb', '            ', 'bbbbbbbbb   ', '            ', 'bbbbbbbbbbb '], { a: 'crimson3', b: 'stone3' })
  .fill(box(3.4, 2.4, 28.6, 7.6, 2.4), 'cream', { bevel: 2.6 })
  .fill(box(3.4, 24.4, 28.6, 29.6, 2.4), 'cream', { bevel: 2.6 })
  .fill(join(box(1.6, 3.4, 4.6, 6.6, 1), box(27.4, 3.4, 30.4, 6.6, 1), box(1.6, 25.4, 4.6, 28.6, 1), box(27.4, 25.4, 30.4, 28.6, 1)), 'wood', { bevel: 1.6 })
  .fill(disc(22.6, 22.6, 3), 'crimson', { bevel: 2.4 })

function trophy(metal: Hue, grade: 1 | 2 | 3) {
  const sketch = new Sketch(32)
  if (grade > 1) {
    const handle = cut(oval(8.4, 9.4, 6, 5.6), oval(8.6, 9.2, 3.4, 3))
    sketch.fill(join(handle, mirror(handle, 16)), metal, { bevel: 1.8, lift: -0.06 })
  }
  sketch
    .fill(box(14.2, 17, 17.8, 25), metal, { bevel: 2, lift: -0.08 })
    .fill(join(within(oval(16, 5, 8.4, 14), box(0, 5, 32, 32))), metal, { bevel: 5 })
    .fill(box(6.6, 3, 25.4, 6.6, 1.2), metal, { bevel: 1.8, lift: 0.1 })
    .fill(box(10.6, 22.4, 21.4, 25.6, 1), metal, { bevel: 1.8 })
    .fill(box(8.4, 25.2, 23.6, 30, 0.8), 'wood', { bevel: 2 })
  if (grade === 3) sketch.fill(star(16, 11.8, 5, 4.4, 2, -90), 'lumen', { flat: 5 })
  if (grade === 2) sketch.fill(curve([[12, 12.6, 0.8], [14, 10.6, 0.9], [16, 12.4, 0.9], [18, 10.6, 0.9], [20, 12.6, 0.8]]), 'tide', { flat: 3, seam: false })
  return sketch
}

// Dithered rim, no blur
function shadow() {
  const canvas = new Canvas(96, 32)
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  for (let y = 0; y < 32; y++) for (let x = 0; x < 96; x++) {
    const reach = Math.hypot((x - 47.5) / 47, (y - 15.5) / 15)
    if ((1 - reach) * 3.4 > (bayer[(y % 4) * 4 + (x % 4)]! + 0.5) / 16) canvas.set(x, y, hex('#140d2a'), 104)
  }
  return canvas
}

export const ui = {
  ...signs,
  target, turn, lock, check, arrow, close, coinflip, chest, scroll,
  trophy: () => trophy('spark', 3), trophyBronze: () => trophy('bronze', 1), trophySilver: () => trophy('steel', 2), trophyGold: () => trophy('spark', 3), shadow,
}
