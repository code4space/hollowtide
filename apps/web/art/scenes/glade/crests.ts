import { arc, cut, disc, join, oval, poly, star, type Shape } from '../../icons/kit/shapes.ts'
import type { Hue } from '../../icons/kit/palette.ts'
import { Sketch } from '../../icons/kit/sketch.ts'
import { saveImage } from '../title/sheet.ts'

const SIZE = 22
const MID = SIZE / 2

const row = (name: string, size: number, sketches: readonly Sketch[]) =>
  saveImage(`glade/${name}`, size * sketches.length, size, (layer) => sketches.forEach((sketch, i) => layer.paste(sketch.toCanvas(), i * size, 0)))

const gem = (shape: Shape, hue: Hue, bevel = 4) => new Sketch(SIZE).fill(shape, hue, { bevel })
const shine = (sketch: Sketch, x: number, y: number) => sketch.dot(x, y, 'pearl5').dot(x + 1, y, 'pearl5').dot(x, y + 1, 'pearl5')
const rib = (x: number) => poly([[MID - 0.5, 18], [x, 4], [x + 1, 4], [MID + 0.5, 18]])

// Each tier has a silhouette of its own, so nobody has to know the colours
const CRESTS: readonly Sketch[] = [
  // A pebble, a drop, a fan of shell, a cut stone
  shine(gem(oval(MID, 12, 6.5, 5.2), 'stone'), 8, 9),
  shine(gem(join(disc(MID, 13, 5.6), poly([[MID, 2], [15.6, 11], [6.4, 11]], 0.6)), 'frost'), 8, 12),
  [6, 15].reduce(
    (sketch, x) => sketch.fill(rib(x), 'bloom', { flat: 0, inside: true, seam: false }),
    gem(join(poly([[MID, 18.5], [2.5, 8], [19.5, 8]], 0.4), disc(5.6, 7.4, 3), disc(MID, 5.8, 3.6), disc(16.4, 7.4, 3)), 'bloom', 3),
  ),
  shine(gem(poly([[MID, 2], [18.5, MID], [MID, 20], [3.5, MID]], 0.6), 'tide', 5), 9, 7),
  // Five points, a wheel of six, a blazing sun
  shine(gem(star(MID, 11.6, 5, 9.4, 4.6, -90, 0.6), 'venom', 4), 9, 9),
  gem(join(star(MID, MID, 6, 10, 4.8, -90, 0.4), disc(MID, MID, 5.6)), 'gold', 4).fill(disc(MID, MID, 2.7), 'coral', { bevel: 2 }),
  gem(star(MID, MID, 12, 10.6, 6.6, -90), 'ember', 4).fill(disc(MID, MID, 5.4), 'gold', { bevel: 3 }).fill(disc(MID, MID, 2.4), 'cream', { bevel: 2 }),
  // The old carving
  gem(disc(MID, MID, 10), 'night', 4)
    .fill(join(arc(MID, MID, 6.8, 120, 400, 0.4, 0.9), arc(12.2, 10.4, 3.4, 40, 260, 0.9, 0.7), disc(12, 11.4, 1)), 'gale', { flat: 5, seam: false }),
].map((sketch) => sketch.outline())

const MARK = 13
const C = MARK / 2
// Waiting, Perfect, Good, Missed, Startled
const MARKS: readonly Sketch[] = [
  new Sketch(MARK).fill(cut(disc(C, C, 3.6), disc(C, C, 2.1)), 'pearl', { flat: 2 }).outline(),
  new Sketch(MARK).fill(star(C, C, 4, 6.2, 2.5), 'gold', { bevel: 2 }).dot(6, 6, 'pearl5').dot(5, 6, 'pearl5').dot(7, 6, 'pearl5').dot(6, 5, 'pearl5').dot(6, 7, 'pearl5').outline(),
  new Sketch(MARK).fill(disc(C, C, 4.2), 'brass', { bevel: 3 }).outline(),
  new Sketch(MARK).stamp(3, 3, ['a     a', 'aa   aa', ' aa aa ', '  aaa  ', ' aa aa ', 'aa   aa', 'a     a'], { a: 'steel1' }).outline(),
  new Sketch(MARK).fill(star(C, C, 8, 6.2, 3.7), 'crimson', { bevel: 2 }).stamp(6, 3, ['a', 'a', 'a', 'a', ' ', 'a'], { a: 'pearl5' }).outline(),
]

// A step somebody left in the grass
const PAW = new Sketch(12).fill(oval(6, 8, 2.9, 2.3), 'gale', { bevel: 2 }).fill(disc(2.6, 5, 1.1), 'gale', { flat: 4 }).fill(disc(6, 3, 1.2), 'gale', { flat: 4 }).fill(disc(9.4, 5, 1.1), 'gale', { flat: 4 }).outline()

export function drawCrests() {
  row('crests', SIZE, CRESTS)
  row('marks', MARK, MARKS)
  row('paw', 12, [PAW])
}
