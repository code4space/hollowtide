import type { Hue, Tone } from '../kit/palette.ts'
import { arc, box, curve, cut, disc, join, oval, poly, spin, star, stroke, type Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

// A war pennant, already moving
const press = () => page()
  .fill(stroke([[4.4, 22.4, 1.1], [8.6, 4.4, 1.1]]), 'wood', { bevel: 1.2, lift: 0.06 })
  .fill(poly([[9.4, 0.8], [11, 5], [8.6, 6.6], [7, 5]], 0.2), 'steel', { bevel: 1.4, lift: 0.14 })
  .fill(poly([[8.6, 6], [14, 5], [22.6, 9.4], [15, 11.4], [20, 16.4], [12.4, 15.6], [6.4, 16.8]], 0.3), 'crimson', { bevel: 3, lift: 0.08 })
  .fill(curve([[8.4, 8.8, 0.8], [12, 8.2, 0.8], [16.6, 9.2, 0.4]]), 'coral', { flat: 4, seam: false })

// Three shields, and no way between them
const shieldAt = (x: number, y: number, size: number): Shape =>
  poly([[x - 5 * size, y - 6 * size], [x + 5 * size, y - 6 * size], [x + 5 * size, y + 1.6 * size], [x, y + 7.4 * size], [x - 5 * size, y + 1.6 * size]], 0.3)
const brace = () => page()
  .fill(shieldAt(4.8, 8.4, 0.78), 'steel', { bevel: 1.8, lift: -0.02 })
  .fill(shieldAt(19.2, 8.4, 0.78), 'steel', { bevel: 1.8, lift: -0.1 })
  .fill(shieldAt(12, 13.2, 1.16), 'brass', { bevel: 1.8, lift: 0.06 })
  .fill(shieldAt(12, 13, 0.8), 'tide', { bevel: 3, lift: 0.08 })
  .fill(box(7.8, 11.2, 16.2, 13.6), 'frost', { flat: 5, seam: false })

// One long breath, and it helps
const mend = () => page()
  .fill(join(curve([[1.6, 9.6, 0.8], [9, 9.2, 1.4], [15.6, 8.8, 1.5], [18.6, 5.8, 1.4], [15.4, 2.8, 1.3], [12.6, 5, 0.9]])), 'gale', { bevel: 1.8, lift: 0.14 })
  .fill(join(curve([[2.8, 14, 0.7], [8, 13.6, 1.2], [11, 14.8, 1.3], [11.8, 18.2, 1.3], [8.6, 20, 1.1], [7, 17.8, 0.8]])), 'gale', { bevel: 1.8, lift: 0.06 })
  .fill(join(box(16, 11.4, 19.6, 22, 0.8), box(12.6, 14.9, 23, 18.5, 0.8)), 'bloom', { bevel: 1.8, lift: 0.1 })
  .stamp(17, 13, ['#', '#'], { '#': 'lumen5' })

// A spyglass that has found something
const gap = () => {
  const tilt = (shape: Shape) => spin(shape, -42, 12, 12)
  return page()
    .fill(tilt(box(-1, 10.4, 6, 15, 0.8)), 'brass', { bevel: 2, lift: 0.04 })
    .fill(tilt(box(5, 9.4, 12.4, 16, 0.6)), 'tide', { bevel: 2.8, lift: 0.08 })
    .fill(tilt(box(12, 8.2, 18.4, 17.2, 0.6)), 'tide', { bevel: 3.4, lift: 0.02 })
    .fill(tilt(join(box(4.4, 9, 6.2, 16.4, 0.4), box(11.2, 8, 13.2, 17.4, 0.4))), 'brass', { bevel: 1.4, lift: 0.1 })
    .fill(tilt(box(17.4, 7.2, 20, 18.2, 0.8)), 'brass', { bevel: 1.6, lift: 0.12 })
    .fill(star(19, 5, 4, 5.2, 1.5), 'lumen', { flat: 5 })
    .fill(box(18, 4, 20, 6), 'spark', { flat: 4, seam: false })
}

const toll = () => page()
  .fill(cut(disc(12, 3.2, 2.6), disc(12, 3.2, 1)), 'bronze', { bevel: 1.2 })
  .fill(disc(12, 20.2, 2.4), 'bronze', { bevel: 2, lift: -0.04 })
  .fill(join(curve([[12, 7.4, 3.8], [12, 12, 5], [12, 16.6, 6.2]]), poly([[5.4, 15.4], [18.6, 15.4], [20.4, 19], [3.6, 19]], 0.5)), 'brass', { bevel: 5, lift: 0.04 })
  .fill(box(4, 17.4, 20, 19.2, 0.4), 'brass', { flat: 2, seam: false, inside: true })
  .fill(join(arc(12, 10, 9.6, 158, 208, 0.7), arc(12, 10, 9.6, -28, 22, 0.7)), 'spark', { flat: 4 })
  .stamp(8, 7, ['##', '# ', '# ', '# '], { '#': 'lumen5' })

// Burned down to the end, and still lit
const notYet = () => page()
  .fill(join(oval(12, 20.4, 9, 2.6), box(3, 18.8, 21, 20.4, 1)), 'brass', { bevel: 2, lift: 0.04 })
  .fill(join(box(8.4, 11.6, 15.6, 20.4, 0.8), oval(8.6, 14, 1.4, 2.6), oval(15.8, 16, 1.2, 3)), 'cream', { bevel: 3, lift: 0.08 })
  .fill(box(11.5, 9.6, 12.5, 12.6), 'night', { flat: 0, seam: false })
  .fill(curve([[12, 7.4, 3.3], [11.6, 4.4, 2.3], [12.7, 2.2, 1.1], [12.2, 0.8, 0.3]]), 'ember', { bevel: 3.4, lift: 0.06 })
  .fill(curve([[12, 8.4, 1.8], [12, 5.4, 0.9]]), 'spark', { bevel: 2, seam: false, lift: 0.14 })
  .stamp(3, 6, [' # ', '###', ' # '], { '#': 'lumen4' })
  .stamp(19, 4, ['#'], { '#': 'lumen4' })
  .stamp(18, 9, [' # ', '###', ' # '], { '#': 'lumen4' })

// Raised by everyone at once
const allHands = () => {
  const finger = (x: number, top: number, lean: number) => stroke([[x, 12, 1.75], [x + lean, top, 1.55]])
  return page()
    .fill(join(finger(7.6, 5, -1), finger(11, 2.6, -0.2), finger(14.4, 3.2, 0.6), finger(17.4, 6.4, 1.4), curve([[7.4, 16, 2], [4.6, 13.4, 1.7], [2.6, 10.8, 1.5]]), box(5.8, 10.6, 19, 18, 2.6)), 'cream', { bevel: 2.4, lift: 0.08 })
    .fill(join(stroke([[9.3, 6.6, 0.3], [9.4, 11.4, 0.3]]), stroke([[12.8, 6, 0.3], [12.7, 11.4, 0.3]]), stroke([[16.2, 7.4, 0.3], [15.8, 11.4, 0.3]])), 'cream', { flat: 1, seam: false })
    .fill(curve([[8.6, 14.4, 0.5], [12, 13.4, 0.5], [16, 14.4, 0.4]]), 'cream', { flat: 2, seam: false })
    .fill(box(6.4, 17.6, 18, 22.6, 0.8), 'crimson', { bevel: 2, lift: 0.08 })
    .fill(box(6.4, 17.6, 18, 19, 0.2), 'spark', { flat: 4, seam: false })
}

// Round goes the bow, and the sail with it
const comeAbout = () => page()
  .fill(stroke([[11.4, 1.8, 0.8], [11.4, 16, 0.8]]), 'wood', { flat: 3 })
  .fill(curve([[12.8, 2.6, 0.4], [16, 7, 2.6], [16.2, 11, 3.2]]), 'cream', { bevel: 3, lift: 0.1, clip: box(12.4, 0, 24, 13.8) })
  .fill(poly([[10, 4.4], [10, 13.6], [4, 13.6]], 0.3), 'coral', { bevel: 2, lift: 0.1 })
  .fill(poly([[3.4, 15], [20, 15], [17, 18.8], [6.4, 18.8]], 0.3), 'wood', { bevel: 2, lift: 0.08 })
  .fill(arc(12, 11, 10.4, 40, 148, 1.2, 1.2), 'spark', { bevel: 1.2, lift: 0.1 })
  .fill(poly([[0.8, 17.6], [2, 11.6], [6.6, 15.6]], 0.2), 'spark', { flat: 4 })

// The moon decides, for once in your favour
const turnTide = () => page()
  .fill(cut(disc(17.6, 6, 5), disc(20, 4.4, 4.2)), 'lumen', { bevel: 2.2, lift: 0.14 })
  .fill(join(curve([[2.6, 20, 2.2], [4.4, 13, 3.4], [9.4, 8.4, 3], [13.8, 10, 1.9], [13.4, 13.4, 1]]), poly([[1.4, 22.6], [2.4, 14], [8, 11], [10, 16], [15, 19], [22.6, 17.2], [22.6, 22.6]], 0.3)), 'tide', { bevel: 3.6, lift: 0.08 })
  .fill(curve([[4.6, 17, 0.7], [6.2, 12.6, 0.9], [10, 10.4, 0.8]]), 'frost', { flat: 5, seam: false })
  .fill(curve([[8.6, 20.4, 0.6], [13, 21, 0.7], [18, 19.8, 0.6]]), 'frost', { flat: 4, seam: false })

// The brass trumpet every captain shouts through
const horn = () => new Sketch(32)
  .fill(cut(disc(12.6, 22, 5.6), disc(12.6, 22, 3.2)), 'crimson', { bevel: 1.8, lift: 0.04 })
  .fill(stroke([[3.4, 24.6, 1.5], [9.4, 20.4, 2.1], [18.4, 14, 3.4], [23, 10.6, 5.6]]), 'brass', { bevel: 3.4, lift: 0.08 })
  .fill(spin(oval(24.6, 9.4, 3.8, 8.4), 36, 24.6, 9.4), 'brass', { bevel: 1.8, lift: 0.12 })
  .fill(spin(oval(25.2, 9, 2.2, 6), 36, 25.2, 9), 'bronze', { flat: 1, seam: false })
  .fill(spin(box(1, 22.4, 4.4, 28, 1), 36, 3, 25), 'brass', { bevel: 1.4, lift: 0.1 })
  .fill(stroke([[7.8, 19.2, 0.8], [10, 22.4, 0.8]]), 'crimson', { flat: 3, seam: false })

// Courage, one lamp at a time
const lamp = (lit: boolean) => {
  const sketch = new Sketch(12, 14)
    .fill(box(2.6, 4, 9.4, 11, 0.8), lit ? 'spark' : 'night', lit ? { bevel: 3.4, lift: 0.16 } : { flat: 1 })
    .fill(join(box(2, 2.6, 10, 4.6, 0.4), box(4.6, 1.2, 7.4, 3)), lit ? 'brass' : 'slate', { flat: lit ? 3 : 4 })
    .fill(box(2, 10.6, 10, 12.8, 0.3), lit ? 'brass' : 'slate', { flat: lit ? 2 : 3 })
  return lit ? sketch.stamp(5, 5, [' #', '##', '##', '##'], { '#': 'lumen5' }) : sketch.stamp(4, 6, ['#', '#'], { '#': 'slate3' })
}
const rivalLamp = () => new Sketch(12, 14)
  .fill(box(2.6, 4, 9.4, 11, 0.8), 'crimson', { bevel: 3.4, lift: 0.16 })
  .fill(join(box(2, 2.6, 10, 4.6, 0.4), box(4.6, 1.2, 7.4, 3)), 'slate', { flat: 5 })
  .fill(box(2, 10.6, 10, 12.8, 0.3), 'slate', { flat: 4 })
  .stamp(5, 5, [' #', '##', '##', '##'], { '#': 'coral5' })

// Signal cloth, cut in nine for every size
const cloth = (hue: Hue, band: Hue, tones: readonly [Tone, Tone, Tone], rim?: Hue) => {
  const sketch = new Sketch(20, 16)
  const inset = rim ? 2 : 1
  if (rim) sketch.fill(box(1, 1, 19, 15), rim, { flat: (_, y) => (y > 14 ? 3 : 4) })
  const tone = (light: Tone, plain: Tone, dark: Tone) => (_: number, y: number): Tone => (y < inset + 1 ? light : y > 15 - inset ? dark : plain)
  return sketch
    .fill(box(inset, inset, 20 - inset, 16 - inset), hue, { flat: tone(...tones), seam: false })
    .fill(box(18 - inset, inset, 19 - inset, 16 - inset), hue, { flat: tones[2], seam: false })
    .fill(box(inset, inset, 5, 16 - inset), band, { flat: tone(5, 3, 2), seam: false })
    .fill(box(5, inset, 6, 16 - inset), hue, { flat: tones[2], seam: false })
}

export const command = { press, brace, mend, gap, toll, notYet, allHands, comeAbout, turnTide }
export const captain = {
  horn, resolve: () => lamp(true), resolveOut: () => lamp(false), resolveRival: rivalLamp,
  cloth: () => cloth('cream', 'crimson', [5, 4, 2]), clothOn: () => cloth('lumen', 'crimson', [5, 5, 3], 'gold'), clothOff: () => cloth('slate', 'slate', [3, 2, 1]),
}
