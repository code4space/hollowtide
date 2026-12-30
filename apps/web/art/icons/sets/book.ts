import type { Hue } from '../kit/palette.ts'
import { box, disc, join, poly, shift, spin, star, stroke } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

// Somebody's pages, a little too long in the water
const leaf = poly([[5, 3], [18, 3], [18, 18], [15.4, 19.4], [12.4, 18], [9, 19.6], [5, 18.4]], 0.2)
const loose = (sketch: Sketch, tilt: number, dx: number, dy: number, ink: Hue) => {
  const lay = (shape: Shape) => shift(spin(shape, tilt, 12, 12), dx, dy)
  return sketch
    .fill(lay(leaf), 'cream', { bevel: 1.8, lift: 0.1 })
    .fill(lay(join(...[6.4, 9.4, 12.4].map((y, i) => stroke([[7.4, y, 0.5], [15.6 - i * 1.6, y, 0.5]])))), ink, { flat: 3, seam: false })
}
const notes = () => loose(loose(page(), -16, -1.6, -0.6, 'stone'), 12, 1.8, 1.4, 'tide')
  .fill(join(disc(5.4, 19.4, 2.3), poly([[5.4, 14.4], [3.6, 18.4], [7.2, 18.4]], 0.2)), 'tide', { bevel: 2, lift: 0.14 })

const ANCHOR = ['   ##   ', '   ##   ', ' ###### ', '   ##   ', '#  ##  #', '## ## ##', ' ###### ', '   ##   ']
const log = () => page()
  .fill(box(5, 3.4, 21, 22.4, 1.2), 'tide', { bevel: 1.8, lift: -0.24 })
  .fill(box(6, 17, 20.4, 21.2, 0.4), 'cream', { flat: (_, y) => (y > 20 ? 2 : 4) })
  .fill(box(3.4, 1.8, 19.6, 18.4, 1.2), 'tide', { bevel: 1.8 })
  .fill(box(3.4, 1.8, 6.8, 18.4, 1), 'tide', { bevel: 1.6, lift: -0.18 })
  .stamp(9, 5, ANCHOR, { '#': 'cream5' })
  .fill(box(16.4, 12.6, 22.4, 15.6, 0.6), 'brass', { bevel: 1.6, lift: 0.08 })

// Thick enough to stop a door
const RIBBONS = [[5, 22.4, 'spark'], [9.6, 23.4, 'bloom'], [14.2, 22.4, 'tide']] as const
const memoir = () => {
  const sketch = page()
  for (const [x, foot, hue] of RIBBONS) sketch.fill(poly([[x - 1.6, 14], [x + 1.6, 14], [x + 1.6, foot], [x, foot - 1.8], [x - 1.6, foot]]), hue, { bevel: 1.2, lift: 0.16 })
  const pages = poly([[16, 3], [21.4, 1.8], [21.4, 14.4], [16, 17]])
  return sketch
    .fill(poly([[3, 2.6], [7, 0.8], [22.6, 0.8], [22.6, 15.4], [18, 17.8], [3, 17.8]], 0.3), 'crimson', { bevel: 1.6, lift: -0.2 })
    .fill(pages, 'cream', { bevel: 1.4, lift: 0.1 })
    .stamp(18, 3, Array.from({ length: 12 }, () => '# #'), { '#': 'cream2' })
    .fill(box(1.6, 2.6, 17, 17.4, 1), 'crimson', { bevel: 2, lift: 0.06 })
    .fill(join(...[[3, 4], [15.6, 4], [3, 16], [15.6, 16]].map(([x, y]) => box(x! - 1.6, y! - 1.6, x! + 1.6, y! + 1.6, 0.5))), 'brass', { bevel: 1.2, lift: 0.12 })
    .fill(star(9.4, 10, 4, 5.4, 1.8), 'spark', { bevel: 2, lift: 0.14 })
}

export const book = { notes, log, memoir }
