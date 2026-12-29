import type { Hue } from '../kit/palette.ts'
import { box, curve, cut, disc, join, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'
import { heartAt } from './care.ts'

const page = () => new Sketch(24)

const peg = (sketch: Sketch, x: number, top: number, hue: Hue) => sketch
  .fill(join(disc(x, top + 2.6, 2.6), poly([[x - 1.4, top + 4], [x + 1.4, top + 4], [x + 3, 19], [x - 3, 19]], 0.4)), hue, { bevel: 2.6, lift: 0.08 })
// Three went in, three stand
const nobodyFalls = () => peg(peg(peg(page(), 4.6, 6, 'coral'), 19.4, 6, 'bloom'), 12, 2.4, 'tide')
  .fill(box(1, 18.4, 23, 22.4, 1), 'wood', { bevel: 1.8, lift: 0.1 })

const ownHands = () => {
  const sketch = page()
    .fill(star(12, 10.6, 9, 11.4, 7, -90), 'spark', { bevel: 2, lift: 0.1 })
    .fill(box(8, 16, 17, 22.8, 0.8), 'tide', { bevel: 1.8, lift: 0.1 })
    .fill(box(5.4, 8, 18.8, 18.4, 3), 'coral', { bevel: 3, lift: 0.06 })
  for (const x of [5, 8.6, 12.2, 15.8]) sketch.fill(box(x, 5.4, x + 3.4, 12.6, 1.5), 'coral', { bevel: 1.8, lift: 0.12 })
  return sketch.fill(stroke([[6.4, 14.6, 1.7], [13.6, 14.4, 1.7]]), 'coral', { bevel: 1.7, lift: 0.16 })
}

// More than half of it is still there
const everybodyWhole = () => {
  const heart = heartAt(12, 11.6, 9.6)
  return page()
    .fill(heart, 'slate', { bevel: 3, lift: 0.2 })
    .fill(within(heart, box(0, 9, 24, 24)), 'bloom', { bevel: 4, lift: 0.12, seam: false })
    .stamp(3, 9, ['##  ####  ####  ##', '  ##    ##    ##  '], { '#': 'lumen5' })
    .stamp(5, 12, ['#', '#', ' #'], { '#': 'pearl5' })
}

const swallowTheDark = () => {
  const frill = join(...Array.from({ length: 10 }, (_, i) => disc(12 + Math.cos((i * Math.PI) / 5) * 8.4, 11 + Math.sin((i * Math.PI) / 5) * 8, 2.6)))
  return page()
    .fill(join(curve([[8, 18, 0.7], [6.6, 21, 0.7], [4.4, 22.4, 0.9]]), curve([[16, 18, 0.7], [17.4, 21, 0.7], [19.6, 22.4, 0.9]])), 'brass', { flat: 4 })
    .fill(frill, 'gloom', { bevel: 2.4, lift: 0.16 })
    .fill(oval(12, 11, 7.4, 7), 'night', { flat: 0 })
    .stamp(7, 6, ['    ##    ', '    ##    ', '          ', '##      ##', '##      ##', '          ', '          ', '  ##  ##  ', '  ##  ##  '], { '#': 'spark5' })
}

const letItRise = () => {
  const loaf = join(within(oval(12, 17, 10.4, 9), box(0, 0, 24, 18)), box(2, 15.4, 22, 21, 2.4))
  const steam = (x: number) => curve([[x, 7, 0.6], [x - 1, 5, 0.7], [x + 1, 3, 0.7], [x, 1, 0.5]])
  return page()
    .fill(join(steam(7), steam(12), steam(17)), 'pearl', { flat: 4 })
    .fill(loaf, 'brass', { bevel: 5, lift: 0.04 })
    .fill(join(stroke([[6, 15.6, 0.9], [8.4, 11, 0.8]]), stroke([[11, 15.6, 0.9], [13.4, 10.4, 0.8]]), stroke([[16, 15.6, 0.9], [18, 11.6, 0.8]])), 'ember', { flat: 4 })
}

// It turns its whole face to look
const eyesOnIt = () => page()
  .fill(join(...[0, 90, 180, 270].map((turn) => spin(poly([[10, 0.6], [14, 0.6], [12, 5]], 0.2), turn, 12, 12))), 'crimson', { bevel: 1.4, lift: 0.14 })
  .fill(cut(disc(12, 12, 9.6), disc(12, 12, 7.2)), 'brass', { bevel: 2, lift: 0.1 })
  .fill(disc(12, 12, 7.4), 'cream', { flat: 5 })
  .fill(disc(12, 12, 4.7), 'gale', { bevel: 3, lift: 0.08 })
  .fill(disc(12, 12, 2.2), 'night', { flat: 0, seam: false })
  .stamp(10, 9, ['##', '# '], { '#': 'pearl5' })

export const vow = { nobodyFalls, ownHands, everybodyWhole, swallowTheDark, letItRise, eyesOnIt }
