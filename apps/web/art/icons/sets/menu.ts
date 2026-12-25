import type { Hue } from '../kit/palette.ts'
import { arc, box, curve, cut, disc, join, mirror, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(32)

const adventure = () => page()
  .fill(box(15, 2.4, 17, 23), 'wood', { bevel: 1.4 })
  .fill(poly([[13.6, 4.4], [13.6, 20], [3.6, 20], [7.4, 12]], 0.4), 'cream', { bevel: 4 })
  .fill(curve([[18.4, 3.8, 0.4], [22, 9.6, 3.2], [23, 17, 3], [18.8, 20, 0.6]]), 'coral', { bevel: 4 })
  .fill(poly([[18.4, 3.6], [24, 8.4], [27.4, 14.4], [27.8, 20], [18.4, 20]], 0.3), 'coral', { bevel: 4 })
  .fill(poly([[2.6, 21.4], [29.4, 21.4], [25.6, 28], [6.6, 28]], 0.6), 'wood', { bevel: 3 })
  .fill(box(2.2, 20.8, 29.8, 23.4, 0.8), 'brass', { bevel: 1.6 })
  .fill(join(curve([[2, 28.4, 1.4], [6, 26.8, 1.8], [11, 28.8, 1.6], [16, 26.8, 1.8], [21, 28.8, 1.6], [26, 26.8, 1.8], [30, 28.4, 1.4]]), box(1.6, 28.4, 30.4, 30.6, 0.8)), 'tide', { bevel: 2, lift: 0.1 })

const battle = () => {
  const sketch = page()
  for (const side of [-45, 45]) {
    const tilt = (shape: Shape) => spin(shape, side, 16, 15)
    sketch
      .fill(tilt(poly([[16, -2.4], [18.6, 1], [18.6, 20], [13.4, 20], [13.4, 1]])), 'steel', { bevel: 2.6, lift: 0.12 })
      .fill(tilt(box(16.1, 1, 20, 20)), 'steel', { flat: 2, seam: false, clip: tilt(box(16.1, 0, 18.5, 20)) })
      .fill(tilt(box(14.6, 22, 17.4, 29)), 'wood', { bevel: 1.6 })
      .fill(tilt(box(10.4, 19.6, 21.6, 22.8, 1.2)), 'brass', { bevel: 2 })
      .fill(tilt(disc(16, 29.4, 1.9)), side < 0 ? 'crimson' : 'tide', { bevel: 1.8 })
  }
  return sketch
}

// Someone is watching from the reeds
const encounter = () => {
  const blade = (foot: number, tip: number, top: number) => curve([[foot, 30, 2.1], [foot + (tip - foot) * 0.35, 21, 1.9], [tip, top, 0.4]])
  const sketch = page()
  for (const [foot, tip, top] of [[10, 8, 3], [22, 24.6, 3], [16, 15, 4]] as const) sketch.fill(blade(foot, tip, top), 'bloom', { bevel: 2, lift: -0.2 })
  sketch.fill(oval(16, 18.4, 9.4, 9), 'gloom', { bevel: 6 })
  for (const x of [12, 20]) sketch.fill(oval(x, 15.4, 2.8, 3.4), 'spark', { bevel: 3, lift: 0.16, seam: false }).fill(oval(x, 15.6, 1, 2.2), 'night', { flat: 0, seam: false })
  for (const [foot, tip, top] of [[5, 2.8, 7], [27, 29.4, 7], [9, 5.4, 15], [23, 26.8, 15], [13, 10.8, 20], [19, 21.4, 20], [16, 16.4, 19]] as const) sketch.fill(blade(foot, tip, top), 'bloom', { bevel: 2, lift: 0.04 })
  return sketch.fill(box(2, 27.6, 30, 30.8, 1.2), 'bloom', { bevel: 2, seam: false })
}

const collection = () => page()
  .fill(box(5.4, 3, 28.6, 29.6, 1.6), 'gale', { bevel: 2.4, lift: -0.2 })
  .fill(box(7, 24, 28, 28.4, 0.8), 'cream', { bevel: 2 })
  .fill(box(4, 2, 27, 26, 1.8), 'gale', { bevel: 2.4 })
  .fill(box(4, 2, 8.6, 26, 1.4), 'gale', { bevel: 2, lift: -0.16 })
  .fill(join(oval(17.8, 16.6, 4.4, 3.6), disc(12.8, 12.4, 1.9), disc(16, 9.2, 2), disc(20, 9.2, 2), disc(22.8, 12.4, 1.9)), 'lumen', { bevel: 3, lift: 0.1 })

const tower = () => page()
  .fill(poly([[9.4, 13], [22.6, 13], [25, 30.4], [7, 30.4]], 0.2), 'steel', { bevel: 5, lift: -0.04 })
  .fill(join(box(6.6, 9.4, 25.4, 14, 0.6), box(6.6, 5.8, 10.8, 11), box(13.8, 5.8, 18.2, 11), box(21.2, 5.8, 25.4, 11)), 'steel', { bevel: 2.4, lift: 0.06 })
  .fill(join(disc(16, 25, 3), box(13, 25, 19, 31)), 'night', { flat: 0 })
  .fill(join(disc(16, 17.6, 1.4), box(14.6, 17.4, 17.4, 20)), 'spark', { flat: 4 })
  .fill(box(15.2, 0.8, 16.8, 6.4), 'wood', { flat: 3 })
  .fill(poly([[16.8, 1], [24.4, 2.8], [16.8, 5.2]], 0.2), 'crimson', { bevel: 2 })
  .stamp(9, 16, ['###', '   ', '   ', '   ', '   ', '   ', ' ##'], { '#': 'steel1' })
  .stamp(20, 19, ['###', '   ', '   ', '   ', '   ', '   ', '   ', '###'], { '#': 'steel1' })

const journal = () => page()
  .fill(box(2, 7, 30, 28.4, 1.4), 'wood', { bevel: 2 })
  .fill(join(box(4, 5, 16, 25.6, 1), box(3.4, 6, 16, 26)), 'cream', { bevel: 3, lift: 0.1 })
  .fill(join(box(16, 5, 28, 25.6, 1), box(16, 6, 28.6, 26)), 'cream', { bevel: 3, lift: 0.04 })
  .stamp(6, 9, ['   #   ###', '# #       ', ' #   ###  ', '          ', '          ', '   #   ###', '# #       ', ' #   ###  '].map((row) => row.slice(0, 8)), { '#': 'bloom2' })
  .stamp(6, 19, ['ooooooo', '       ', 'ooooo  '], { o: 'stone3' })
  .stamp(18, 17, ['oooo  ', '      ', 'oooooo', '      ', 'ooo   '], { o: 'stone3' })
  .fill(poly([[17.4, 17.6], [19.6, 11], [28.4, 1.4], [30.4, 5.4], [23.6, 14.4]], 0.4), 'tide', { bevel: 3, lift: 0.1 })
  .fill(stroke([[16.8, 18.8, 0.5], [27, 5.4, 0.5]]), 'frost', { flat: 5, seam: false })

const almanac = () => page()
  .fill(box(6.4, 3.4, 28, 30, 1.6), 'bloom', { bevel: 2.4, lift: -0.24 })
  .fill(box(8, 24.6, 27.4, 28.8, 0.8), 'cream', { bevel: 2, lift: 0.08 })
  .fill(box(4.6, 1.8, 26, 26.4, 1.8), 'bloom', { bevel: 2.4, lift: 0.04 })
  .fill(box(4.6, 1.8, 9, 26.4, 1.4), 'bloom', { bevel: 2, lift: -0.16 })
  .fill(join(oval(17, 17, 4.6, 3.8), disc(11.8, 12.6, 2), disc(15.2, 9.2, 2.1), disc(19.4, 9.2, 2.1), disc(22.4, 12.6, 2)), 'lumen', { bevel: 3, lift: 0.12 })
  .fill(join(box(21, 1.8, 24.4, 8), poly([[21, 7], [24.4, 7], [24.4, 10.4], [22.7, 8.8], [21, 10.4]])), 'crimson', { bevel: 1.4, lift: 0.1 })

const settings = () => {
  const sketch = page()
  const spokes = join(...[0, 45, 90, 135].map((turn) => spin(box(14.6, 1.6, 17.4, 30.4, 1.2), turn, 16, 16)))
  return sketch
    .fill(spokes, 'wood', { bevel: 1.6, lift: 0.08 })
    .fill(cut(disc(16, 16, 11.4), disc(16, 16, 8.2)), 'brass', { bevel: 2 })
    .fill(disc(16, 16, 3), 'brass', { bevel: 2.6 })
    .fill(disc(16, 16, 1.1), 'wood', { flat: 1, seam: false })
}

const horn = () => page()
  .fill(box(2, 11.6, 9, 20.4, 1.4), 'brass', { bevel: 3 })
  .fill(poly([[7.6, 12], [16.4, 4.4], [16.4, 27.6], [7.6, 20]], 0.6), 'brass', { bevel: 4 })
  .fill(oval(16.8, 16, 2.2, 12), 'brass', { bevel: 2, lift: 0.14 })

const sound = () => horn()
  .fill(arc(17, 16, 6.4, -44, 44, 1.3), 'gale', { bevel: 1.4, lift: 0.12 })
  .fill(arc(17, 16, 11.6, -46, 46, 1.4), 'gale', { bevel: 1.4, lift: 0.12 })

const muted = () => horn()
  .fill(join(stroke([[21.6, 12, 1.6], [29, 20, 1.6]]), stroke([[29, 12, 1.6], [21.6, 20, 1.6]])), 'crimson', { bevel: 1.8, lift: 0.08 })

function face(sketch: Sketch, x: number, y: number, r: number, hue: Hue, ears: 'round' | 'point' | 'long') {
  const ear = { round: disc(x - r * 0.74, y - r * 0.74, r * 0.42), point: poly([[x - r * 0.95, y - r * 0.2], [x - r * 0.9, y - r * 1.45], [x - r * 0.1, y - r * 0.8]], 0.3), long: curve([[x - r * 0.4, y - r * 0.6, r * 0.28], [x - r * 0.66, y - r * 1.7, r * 0.24]]) }[ears]
  sketch
    .fill(join(ear, mirror(ear, x)), hue, { bevel: 2 })
    .fill(oval(x, y, r, r * 0.9), hue, { bevel: r * 0.8 })
    .fill(oval(x, y + r * 0.4, r * 0.5, r * 0.36), 'cream', { bevel: 2, seam: false })
  const eye = Math.round(r * 0.45)
  for (const side of [-eye - 1, eye]) sketch.stamp(Math.round(x) + side, Math.round(y) - 1, ['#', '#'], { '#': 'night0' })
  return sketch.stamp(Math.round(x) - 1, Math.round(y + r * 0.28), ['##'], { '#': 'night0' })
}

const team = () => {
  const sketch = page()
  face(sketch, 8, 13, 6.4, 'ember', 'point')
  face(sketch, 24, 13, 6.4, 'bloom', 'long')
  return face(sketch, 16, 21, 8.4, 'tide', 'round')
}

const rank = () => page()
  .fill(box(1.8, 20, 11.6, 30.4, 0.6), 'steel', { bevel: 2.4 })
  .fill(box(20.4, 23, 30.2, 30.4, 0.6), 'coral', { bevel: 2.4, lift: -0.1 })
  .fill(box(10.6, 14.6, 21.4, 30.4, 0.6), 'brass', { bevel: 2.4 })
  .stamp(15, 18, [' #', '##', ' #', ' #', ' #', '###'].map((row) => row.padEnd(3)), { '#': 'wood1' })
  .fill(star(16, 7.6, 5, 6.6, 3.1, -90, 0.2), 'spark', { bevel: 4 })

function bust(sketch: Sketch, x: number, hue: Hue, hair: Hue) {
  return sketch
    .fill(within(oval(x, 29.4, 7.4, 8.4), box(0, 0, 32, 30.6)), hue, { bevel: 4 })
    .fill(disc(x, 16.4, 5.2), 'cream', { bevel: 4 })
    .stamp(x - 3, 17, ['#   #', '#   #'], { '#': 'night0' })
    .fill(cut(disc(x, 15.4, 6), box(x - 4, 14.6, x + 4, 24), box(0, 18.6, 32, 32)), hair, { bevel: 3 })
}
const friends = () => bust(bust(page(), 9, 'coral', 'wood'), 23, 'tide', 'gloom')
  .fill(join(disc(13.7, 4.7, 2.7), disc(18.3, 4.7, 2.7), poly([[11.6, 6.2], [20.4, 6.2], [16, 10.8]], 0.3)), 'crimson', { bevel: 3 })

const duel = () => {
  const sketch = page()
  const flag = (hue: Hue) => {
    const pole = stroke([[25, 30, 1.1], [7.4, 3, 1.1]])
    const cloth = poly([[8.4, 4.4], [1.8, 9.4], [5.6, 11.8], [4.8, 18], [15, 14.6]], 0.3)
    return { pole, cloth, hue }
  }
  const left = flag('crimson')
  const right = flag('tide')
  return sketch
    .fill(left.pole, 'wood', { bevel: 1.2 })
    .fill(mirror(right.pole, 16), 'wood', { bevel: 1.2 })
    .fill(left.cloth, left.hue, { bevel: 3 })
    .fill(mirror(right.cloth, 16), right.hue, { bevel: 3 })
    .fill(star(16, 17.6, 4, 5, 2), 'spark', { bevel: 3, lift: 0.1 })
}

const help = () => {
  const float = cut(disc(16, 16, 14.2), disc(16, 16, 6.4))
  const bands = join(...[45, 135].map((turn) => spin(box(12.4, 0, 19.6, 32), turn, 16, 16)))
  return page()
    .fill(float, 'cream', { bevel: 4, lift: 0.08 })
    .fill(float, 'crimson', { bevel: 4, clip: bands, seam: false })
}

// A slate, and somebody has chalked a ring on it
const practice = () => page()
  .fill(box(2, 4.4, 27.4, 28.4, 1.6), 'wood', { bevel: 2.4 })
  .fill(box(5, 7.4, 24.4, 25.4, 0.6), 'night', { flat: 1 })
  .fill(cut(disc(14.6, 16.4, 7), disc(14.6, 16.4, 5.4)), 'cream', { flat: 4, seam: false })
  .fill(disc(14.6, 16.4, 2.4), 'brass', { bevel: 2, lift: 0.1 })
  .stamp(7, 9, ['#  ', ' ##'], { '#': 'cream3' })
  .fill(stroke([[20.4, 27, 2.2], [28.6, 17.6, 2.2]]), 'cream', { bevel: 2.4, lift: 0.12 })
  .fill(stroke([[27.4, 19, 2.4], [28.8, 17.4, 2.4]]), 'coral', { bevel: 2.4 })

// The Arena and the duels keep their first names too
export const menu = { adventure, arena: battle, battle, duels: duel, duel, tower, encounter, collection, almanac, journal, settings, sound, muted, team, rank, friends, help, practice }
