import { box, curve, cut, disc, join, mirror, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

// One of each, and nobody is heavier
const balanced = () => {
  const strings = join(stroke([[5, 6, 0.4], [2.4, 13, 0.4]]), stroke([[5, 6, 0.4], [7.6, 13, 0.4]]))
  const pan = within(oval(5, 13, 4.2, 4.4), box(0, 13, 24, 24))
  return page()
    .fill(join(strings, mirror(strings, 12)), 'steel', { flat: 4 })
    .fill(join(box(10.8, 4, 13.2, 20), box(7, 19.4, 17, 22.4, 1)), 'steel', { bevel: 1.6, lift: 0.06 })
    .fill(box(3.4, 4.8, 20.6, 7.2, 1), 'steel', { bevel: 1.4, lift: 0.14 })
    .fill(disc(12, 3.8, 2.4), 'bloom', { bevel: 2, lift: 0.1 })
    .fill(disc(5, 11.6, 2.3), 'coral', { bevel: 2, lift: 0.1 })
    .fill(disc(19, 11.6, 2.3), 'tide', { bevel: 2, lift: 0.1 })
    .fill(join(pan, mirror(pan, 12)), 'steel', { bevel: 1.8, lift: 0.1 })
}

// Over before breakfast
const burst = () => page()
  .fill(join(...[-90, -56, -22, 22, 56, 90].map((turn) => spin(poly([[10.4, 7], [13.6, 7], [12, 0.6]], 0.3), turn, 12, 16)), poly([[10, 8], [14, 8], [12, 0.4]], 0.3)), 'ember', { bevel: 1.8, lift: 0.1 })
  .fill(within(disc(12, 16.4, 7.4), box(0, 0, 24, 17)), 'spark', { bevel: 5, lift: 0.1 })
  .fill(join(box(1, 17, 23, 19.4, 0.8), box(4, 20.6, 20, 22.6, 0.8)), 'ember', { bevel: 1.6, lift: 0.04 })

const HEART = [' ### ### ', '#########', '#########', '#########', ' ####### ', '  #####  ', '   ###   ', '    #    ']
// Never fall, never hurry
const sustain = () => page()
  .fill(poly([[3, 3.4], [12, 1.4], [21, 3.4], [20.4, 13], [12, 22.6], [3.6, 13]], 0.4), 'bloom', { bevel: 2.8, lift: 0.08 })
  .fill(poly([[5.8, 6], [12, 4.4], [18.2, 6], [17.6, 12.2], [12, 18.6], [6.4, 12.2]], 0.2), 'bloom', { flat: 0, seam: false })
  .stamp(8, 7, HEART, { '#': 'cream4' })
  .stamp(9, 8, ['##', '# '], { '#': 'pearl5' })

// One leaves it, another sets it off
const combo = () => {
  const link = cut(box(0.4, 7.6, 13.4, 16.4, 4.2), box(3.4, 10.4, 10.4, 13.6, 1.5))
  const lay = (dx: number, dy = 0): Shape => spin((x, y) => link(x - dx, y - dy), -45, 12, 12)
  return page()
    .fill(lay(0.4), 'crimson', { bevel: 1.8, lift: 0.1 })
    .fill(lay(9.6), 'gold', { bevel: 1.8, lift: 0.1 })
    .fill(within(lay(0.4), poly([[0, 12], [12, 0], [15, 9], [9, 9]])), 'crimson', { bevel: 1.8, lift: 0.1 })
    .fill(star(5.4, 6, 4, 4.6, 1.5), 'lumen', { flat: 5 })
    .fill(star(18.6, 18.4, 4, 4, 1.3), 'lumen', { flat: 5 })
}

// A cloud of one's own, with a cord to pull
const weather = () => page()
  .fill(box(11.4, 13, 12.6, 20), 'cream', { flat: 4 })
  .fill(cut(disc(12, 20.4, 2.5), disc(12, 20.4, 0.9)), 'brass', { bevel: 1.4, lift: 0.1 })
  .fill(disc(17.6, 5.4, 4.2), 'spark', { bevel: 3, lift: 0.12 })
  .fill(join(disc(5.6, 10, 4.2), disc(11, 7, 5.6), disc(17.8, 10, 4.2), box(4, 9, 20, 14.2, 2)), 'pearl', { bevel: 3.4, lift: 0.1 })
  .stamp(4, 16, ['  #', ' ##', '## ', '#  '], { '#': 'tide4' })
  .stamp(17, 16, ['  #', ' ##', '## ', '#  '], { '#': 'tide4' })

// Sand that lies down runs nowhere
const control = () => {
  const bulb = poly([[4, 4], [7.6, 4.6], [11, 10.8], [12, 11], [12, 13], [11, 13.2], [7.6, 19.4], [4, 20]], 0.2)
  const glass = join(bulb, mirror(bulb, 12))
  return page()
    .fill(glass, 'frost', { bevel: 2.4, lift: 0.1 })
    .fill(within(glass, join(oval(7, 19, 4.6, 4), oval(17, 19, 4.6, 4))), 'spark', { bevel: 2, lift: 0.14, seam: false })
    .fill(join(box(1.2, 2.4, 5, 21.6, 1.2), box(19, 2.4, 22.8, 21.6, 1.2)), 'venom', { bevel: 1.8, lift: 0.1 })
    .stamp(7, 7, [' #', '# '], { '#': 'pearl5' })
}

// Everything kept for this
const ultimate = () => {
  const sketch = page().fill(box(1, 14.4, 23, 22, 2), 'wood', { bevel: 1.6, lift: 0.04 }).fill(box(2.8, 16.2, 21.2, 20.2, 0.6), 'night', { flat: 0, seam: false })
  for (const x of [3, 8, 13, 18]) sketch.fill(box(x, 16, x + 4 - (x > 13 ? 1 : 0), 20), 'spark', { flat: (_, y) => (y < 17 ? 5 : y > 19 ? 2 : 4), seam: false })
  return sketch.fill(star(12, 8.4, 5, 7.8, 3.6, -90, 0.3), 'spark', { bevel: 4, lift: 0.1 })
}

// Only the tail of it, and the tail is enough
const slayer = () => {
  const fluke = curve([[11.4, 11, 2.2], [7.4, 7.6, 3], [3.4, 5, 2], [1.4, 1.6, 0.4]])
  return page()
    .fill(join(fluke, mirror(fluke, 12), curve([[12, 9, 2.6], [12, 14, 2.4], [12, 21, 4.4]])), 'gloom', { bevel: 3.4, lift: 0.16 })
    .fill(join(curve([[1.4, 19.4, 1], [4.6, 18, 1.4], [8, 19.4, 1.2], [12, 18.2, 1.4], [16, 19.4, 1.2], [19.4, 18, 1.4], [22.6, 19.2, 1]]), box(1, 19.4, 23, 22.8, 0.8)), 'tide', { bevel: 2, lift: 0.14 })
    .stamp(5, 14, ['#', ' ', ' '], { '#': 'frost5' }).stamp(17, 13, ['# ', '  ', ' #'], { '#': 'frost5' })
    .stamp(7, 18, ['###  ####'], { '#': 'frost5' })
}

export const strategy = { balanced, burst, sustain, combo, weather, control, ultimate, slayer }
