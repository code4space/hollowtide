import type { Hue, Tone } from '../kit/palette.ts'
import { box, curve, disc, join, mirror, oval, poly, scale, shift, spin, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const [CX, CY] = [16, 17.4]
const GLASS = disc(CX, CY, 12)
type Paint = (x: number, y: number) => Tone

// Every place is seen through the same brass porthole
const porthole = (lit: boolean, hue: Hue, tone: Tone | Paint) => new Sketch(32)
  .fill(disc(CX, CY, 14.4), lit ? 'spark' : 'brass', { bevel: 2, lift: lit ? 0.1 : 0 })
  .fill(disc(CX, CY, 12.2), hue, { flat: typeof tone === 'function' ? tone : () => tone })

const inGlass = (shape: Shape) => within(shape, GLASS)
const waves = (y: number, lift = 0) => join(curve([[2, y, 1.2], [7, y - 1.6, 1.4], [12, y + 0.4, 1.3], [17, y - 1.6, 1.4], [22, y + 0.4, 1.3], [30, y - 1.4, 1.2]]), box(0, y + lift, 32, 32))

const adventure = (lit: boolean) => porthole(lit, 'frost', (_, y) => (y < 10 ? 3 : y < 18 ? 4 : 5))
  .fill(inGlass(oval(9, 14, 4, 1.8)), 'pearl', { flat: 5, seam: false })
  .fill(box(15, 1.4, 16.8, 23), 'wood', { bevel: 1.2 })
  .fill(poly([[14, 3.6], [14, 18.6], [5.6, 18.6], [9, 11]], 0.4), 'cream', { bevel: 3, lift: 0.06 })
  .fill(poly([[17.8, 2.8], [23, 8], [25.8, 13.4], [26, 18.6], [17.8, 18.6]], 0.3), 'coral', { bevel: 4 })
  .stamp(18, 9, ['#######', '       ', '        ', '########'], { '#': 'coral5' })
  .fill(poly([[4.4, 20], [27.6, 20], [24.4, 25.6], [7.6, 25.6]], 0.6), 'wood', { bevel: 2.6 })
  .fill(box(4, 19.4, 28, 21.6, 0.8), 'brass', { bevel: 1.4 })
  .fill(inGlass(waves(25.4)), 'tide', { bevel: 2, lift: 0.12 })

const arena = (lit: boolean) => {
  const sketch = porthole(lit, 'crimson', (x, y) => (Math.abs(x - CX) + Math.abs(y - CY) < 8 ? 2 : 1))
  for (const side of [-45, 45]) {
    const tilt = (shape: Shape) => spin(shape, side, 16, 16)
    sketch
      .fill(tilt(poly([[16, -3], [18.4, 0.6], [18.4, 20], [13.6, 20], [13.6, 0.6]])), 'steel', { bevel: 2.4, lift: 0.14 })
      .fill(tilt(box(16.1, 1, 20, 20)), 'steel', { flat: 2, seam: false, clip: tilt(box(16.1, 0, 18.3, 20)) })
      .fill(tilt(box(14.8, 22, 17.2, 28.4)), 'wood', { bevel: 1.4 })
      .fill(tilt(box(10.8, 19.8, 21.2, 22.8, 1.2)), 'brass', { bevel: 1.8, lift: 0.06 })
      .fill(tilt(disc(16, 29, 1.8)), side < 0 ? 'crimson' : 'tide', { bevel: 1.6 })
  }
  return sketch
}

// Two sides, one bolt between them
const duels = (lit: boolean) => {
  const half = within(oval(CX, CY, 9.6, 10), box(0, 0, 14.6, 32))
  return porthole(lit, 'night', 1)
    .fill(half, 'crimson', { bevel: 5, lift: 0.04 })
    .fill(shift(mirror(half, 16), 1.4, 0), 'tide', { bevel: 5, lift: 0.04 })
    .stamp(8, 14, ['ww  ', ' ww ', '  w '], { w: 'cream5' })
    .stamp(21, 14, ['  ww', ' ww ', ' w  '], { w: 'cream5' })
    .stamp(9, 21, ['www ', '   w'], { w: 'cream5' })
    .stamp(21, 21, [' www', 'w   '], { w: 'cream5' })
    .fill(poly([[17.4, 0.8], [21.8, 0.8], [17.4, 13], [21.6, 13], [12.4, 31.2], [14.8, 18.4], [10.8, 18.4]], 0.2), 'spark', { bevel: 3, lift: 0.12 })
}

const tower = (lit: boolean) => porthole(lit, 'gloom', (_, y) => (y < 9 ? 0 : y < 17 ? 1 : 2))
  .stamp(7, 10, ['# ', '  ', '  ', '  ', ' #'], { '#': 'lumen5' })
  .stamp(23, 8, ['  #', '   ', '   ', '#  '], { '#': 'lumen5' })
  .fill(inGlass(disc(23.4, 14.4, 2.6)), 'lumen', { bevel: 2.4, lift: 0.12 })
  .fill(poly([[11.4, 12], [20.6, 12], [22.6, 29], [9.4, 29]], 0.2), 'steel', { bevel: 4, lift: -0.02 })
  .fill(join(box(9, 8.6, 23, 13, 0.6), box(9, 5.4, 12.6, 10), box(14.2, 5.4, 17.8, 10), box(19.4, 5.4, 23, 10)), 'steel', { bevel: 2, lift: 0.08 })
  .fill(box(15.3, 0.4, 16.7, 6), 'wood', { flat: 3 })
  .fill(poly([[16.7, 0.8], [23.4, 2.4], [16.7, 4.6]], 0.2), 'crimson', { bevel: 1.8, lift: 0.1 })
  .fill(join(disc(16, 17, 1.7), box(14.3, 17, 17.7, 20.4)), 'spark', { flat: 5 })
  .stamp(12, 23, ['##', '  ', '  '], { '#': 'steel1' })
  .stamp(18, 21, ['##', '  ', '  '], { '#': 'steel1' })
  .fill(inGlass(waves(27)), 'tide', { bevel: 2, lift: 0.04 })

const encounter = (lit: boolean) => {
  const blade = (foot: number, tip: number, top: number) => curve([[foot, 30, 2], [foot + (tip - foot) * 0.35, 21, 1.8], [tip, top, 0.4]])
  const sketch = porthole(lit, 'bloom', (_, y) => (y < 12 ? 1 : 0))
  for (const [foot, tip, top] of [[11, 9.4, 2.4], [21, 23, 2.4], [16, 15.4, 4]] as const) sketch.fill(blade(foot, tip, top), 'bloom', { bevel: 2, lift: -0.06 })
  sketch.fill(oval(16, 18.6, 8.6, 8.4), 'gloom', { bevel: 6, lift: 0.04 })
  for (const x of [12.2, 19.8]) sketch.fill(oval(x, 16, 2.8, 3.4), 'spark', { bevel: 3, lift: 0.2, seam: false }).fill(oval(x, 16.2, 1, 2.2), 'night', { flat: 0, seam: false })
  for (const [foot, tip, top] of [[8, 5.4, 13], [24, 26.6, 13], [10.4, 8, 18.6], [21.6, 24, 18.6], [13.4, 11.6, 21.4], [18.6, 20.4, 21.4], [16, 16.4, 20.4]] as const) sketch.fill(inGlass(blade(foot, tip, top)), 'bloom', { bevel: 2, lift: 0.1 })
  return sketch
}

const collection = (lit: boolean) => porthole(lit, 'gale', (_, y) => (y < 14 ? 1 : 2))
  .fill(inGlass(oval(16, 31, 8, 6)), 'tide', { bevel: 4, lift: -0.1 })
  .fill(join(poly([[8, 17], [2.6, 13.6], [4, 20.6], [8.6, 23]], 0.4), poly([[24, 17], [29.4, 13.6], [28, 20.6], [23.4, 23]], 0.4)), 'brass', { bevel: 2, lift: 0.06 })
  .fill(oval(16, 19.6, 9.4, 7.8), 'tide', { bevel: 5, lift: 0.06 })
  .fill(join(oval(16, 10.6, 8, 3.2), oval(16.4, 7.6, 5, 3), disc(18.6, 4, 2)), 'coral', { bevel: 4, lift: 0.06 })
  .stamp(9, 11, ['   #######', ' ##       '], { '#': 'cream4' })
  .stamp(13, 7, ['  #####', '##     '], { '#': 'cream4' })
  .fill(oval(16, 23, 4.4, 2.8), 'cream', { bevel: 2.4, seam: false, lift: 0.12 })
  .stamp(10, 17, ['wo      wo', 'oo      oo', 'oo      oo'], { o: 'night0', w: 'pearl5' })
  .stamp(15, 21, ['##'], { '#': 'night0' })

const paw = join(oval(17.8, 16.6, 4.4, 3.6), disc(12.8, 12.4, 1.9), disc(16, 9.2, 2), disc(20, 9.2, 2), disc(22.8, 12.4, 1.9))
const almanac = (lit: boolean) => porthole(lit, 'night', 1)
  .fill(box(8, 6, 26, 28.4, 1.4), 'bloom', { bevel: 2, lift: -0.24 })
  .fill(box(9.4, 24, 25.4, 27.4, 0.6), 'cream', { bevel: 1.8, lift: 0.1 })
  .fill(box(6.6, 4.6, 24.6, 25.4, 1.6), 'bloom', { bevel: 2.2, lift: 0.04 })
  .fill(box(6.6, 4.6, 10.4, 25.4, 1.2), 'bloom', { bevel: 1.8, lift: -0.18 })
  .fill(shift(scale(paw, 0.82), 2.8, 4.4), 'lumen', { bevel: 3, lift: 0.14 })
  .fill(join(box(20.6, 4.6, 23.4, 11), poly([[20.6, 10], [23.4, 10], [23.4, 13], [22, 11.6], [20.6, 13]])), 'crimson', { bevel: 1.4, lift: 0.1 })

const journal = (lit: boolean) => porthole(lit, 'wood', (_, y) => (y < 16 ? 1 : 2))
  .fill(join(box(5.4, 9, 16, 25.4, 1), box(4.8, 10, 16, 26)), 'cream', { bevel: 3, lift: 0.12 })
  .fill(join(box(16, 9, 26.6, 25.4, 1), box(16, 10, 27.2, 26)), 'cream', { bevel: 3, lift: 0.06 })
  .stamp(7, 12, ['   # ooo', '# #     ', ' #   ooo', '        ', '   # ooo', '# #     ', ' #   oo '], { '#': 'bloom2', o: 'stone3' })
  .stamp(18, 19, ['oooo  ', '      ', 'oooooo'], { o: 'stone3' })
  .fill(poly([[17, 19.6], [18.8, 13], [27, 1.6], [29.4, 5.4], [23.4, 15.4]], 0.4), 'tide', { bevel: 3, lift: 0.14 })
  .fill(stroke([[16.6, 20.6, 0.5], [26, 6, 0.5]]), 'frost', { flat: 5, seam: false })

const places = { adventure, arena, duels, tower, encounter, collection, almanac, journal }
export const emblem = Object.fromEntries(Object.entries(places).flatMap(([name, draw]) => [[name, () => draw(false)], [`${name}-lit`, () => draw(true)]]))

