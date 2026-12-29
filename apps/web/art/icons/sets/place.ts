import { box, curve, cut, disc, join, oval, poly, scale, spin, spiral, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(24)
const large = () => new Sketch(48)
const reed = (foot: number, tip: number, top: number, ground: number, width: number): Shape =>
  curve([[foot, ground, width], [foot + (tip - foot) * 0.3, ground - (ground - top) * 0.45, width * 0.9], [tip, top, 0.4]])

// Two whole turns, too fine to be left to a formula
const SPIRAL = [
  '  #####  ',
  ' #     # ',
  '#  ###  #',
  '# #   # #',
  '# # # # #',
  '#  ## # #',
  ' #    #  ',
  '  ####   ',
]

// The home shore: a hollow tree, and the sound inside it
const glade = () => small()
  .fill(join(reed(3.4, 2, 7, 23, 1.1), reed(20.6, 22.2, 6, 23, 1.1)), 'bloom', { bevel: 1.6, lift: -0.06 })
  .fill(poly([[4.6, 7], [6.4, 2.4], [9, 4.6], [12.6, 1.2], [15, 4.4], [18, 2.4], [19.4, 7], [19.6, 17], [21.4, 22.4], [2.6, 22.4], [4.4, 17]], 0.3), 'wood', { bevel: 3, lift: 0.1 })
  .fill(oval(12, 12.6, 6.4, 6), 'night', { flat: 0 })
  .stamp(8, 9, SPIRAL, { '#': 'lumen5' })
  .fill(join(reed(3.8, 5.4, 14, 23, 1.2), reed(8, 7.6, 18.4, 23, 1.1), reed(12, 12.4, 19, 23, 1), reed(20.4, 18.8, 14.4, 23, 1.2), reed(16.4, 17, 18.4, 23, 1.1)), 'bloom', { bevel: 1.6, lift: 0.14 })
const gladeLarge = () => large()
  .fill(join(reed(5, 2.4, 13, 46, 1.6), reed(10, 9, 6, 46, 1.5), reed(43, 45.4, 11, 46, 1.6), reed(38, 40, 5, 46, 1.5)), 'bloom', { bevel: 2, lift: -0.12 })
  .fill(join(box(7.4, 7, 10.6, 14, 1.5), box(38.4, 6, 41.6, 13, 1.5)), 'wood', { bevel: 2, lift: 0.02 })
  .fill(poly([[12.6, 15], [14, 7], [18, 11], [21, 3], [25.6, 9.4], [30, 4.6], [32, 11], [35, 8], [35.6, 16], [36.4, 32], [42, 44], [6, 44], [11.6, 32]], 0.8), 'wood', { bevel: 7, lift: 0.08 })
  .fill(join(curve([[16, 14, 0.5], [14.6, 26, 0.6], [13, 36, 0.5]]), curve([[32.4, 13, 0.5], [33.8, 25, 0.6], [35, 34, 0.5]]), curve([[21, 8, 0.5], [21.6, 13, 0.5]]), curve([[29, 9, 0.5], [28.4, 13, 0.5]])), 'wood', { flat: 1, seam: false })
  .fill(oval(24, 27, 11.4, 12.6), 'wood', { bevel: 2, lift: 0.22 })
  .fill(oval(24, 27.4, 9.8, 11), 'night', { flat: 0, seam: false })
  .fill(spiral(24, 27.2, 8.6, 60, -650, 0.8, 1.4), 'lumen', { bevel: 1.4, lift: 0.3, seam: false })
  .fill(disc(24, 27.2, 1.7), 'pearl', { flat: 5, seam: false })
  .fill(join(reed(8, 13, 25, 46, 1.9), reed(14, 12, 32, 46, 1.7), reed(18, 20, 38, 46, 1.6), reed(40, 35, 26, 46, 1.9), reed(34, 36.4, 32, 46, 1.7), reed(30, 28.6, 39, 46, 1.6), reed(24, 24.4, 41, 46, 1.6)), 'bloom', { bevel: 2, lift: 0.12 })
  .stamp(5, 27, ['#'], { '#': 'lumen5' }).stamp(42, 22, ['##', '##'], { '#': 'lumen5' }).stamp(3, 19, ['##', '##'], { '#': 'lumen5' })

const lamp = (sketch: Sketch, x: number, y: number, size: number) => sketch
  .fill(box(x - 0.6, 0.6, x + 0.6, y - 2 * size), 'brass', { flat: 2 })
  .fill(box(x - 2.2 * size, y - 1.8 * size, x + 2.2 * size, y + 3 * size, 0.6 * size), 'spark', { bevel: 2.4 * size, lift: 0.18 })
  .fill(join(box(x - 1.4 * size, y - 3.8 * size, x + 1.4 * size, y - 2 * size, 0.4), box(x - 2.8 * size, y - 2.6 * size, x + 2.8 * size, y - 1.2 * size, 0.3 * size), box(x - 2.8 * size, y + 2.4 * size, x + 2.8 * size, y + 3.8 * size, 0.3 * size)), 'brass', { bevel: 1.2 * size, lift: 0.06 })

// One flight of stone, light on every tread
const flight = (sketch: Sketch, steps: readonly (readonly [x: number, y: number])[], tread: number, foot: number) => {
  const run = steps[1]![0] - steps[0]![0]
  return sketch
    .fill(join(...steps.map(([x, y]) => box(steps[0]![0], y, x + run, foot))), 'steel', { bevel: 2, lift: -0.34 })
    .fill(join(...steps.map(([x, y]) => box(x - 0.6, y, x + run + 0.6, y + tread, 0.3))), 'steel', { bevel: tread * 0.8, lift: 0.1 })
}

// Under the marsh: down and down, and somebody left a lamp
export const stair = (size = 24) => {
  const at = size / 24
  const steps = [[1.6, 4], [6, 8.4], [10.4, 12.8], [14.8, 17.2]].map(([x, y]) => [x! * at, y! * at] as const)
  return lamp(flight(new Sketch(size), steps, 2 * at, 22.6 * at)
    .fill(scale(join(curve([[9, 18.4, 1], [12, 17, 1.3], [15.6, 18.4, 1.2], [19.4, 17, 1.3], [22.6, 18, 1.1]]), box(8, 18.4, 23, 22.8, 0.8)), at), 'tide', { bevel: 2.4 * at, lift: 0.14 })
    .fill(scale(oval(17.4, 20.6, 3.8, 0.9), at), 'lumen', { flat: 5, seam: false }), 17.5 * at, 7 * at, 1.1 * at)
}
const stairLarge = () => {
  const vault = join(disc(27, 21, 19.6), box(7.4, 21, 46.6, 45))
  const inner = join(disc(27, 21, 15.6), box(11.4, 21, 42.6, 45))
  const sketch = large()
    .fill(vault, 'slate', { bevel: 3, lift: 0.1 })
    .fill(join(...[-150, -120, -90, -60, -30].map((turn) => spin(box(42, 20.6, 47, 21.4), turn, 27, 21)), box(42, 28, 47, 28.8)), 'slate', { flat: 1, seam: false, clip: vault })
    .fill(inner, 'night', { flat: (_, y) => (y < 17 ? 0 : y < 27 ? 1 : 2) })
  const steps = [[2, 14], [9, 20], [16, 26], [23, 32], [30, 38]] as const
  return lamp(flight(sketch, steps, 2.8, 45.6)
    .fill(join(curve([[19, 36.4, 1.4], [23, 34.4, 1.8], [28, 36.4, 1.6], [34, 34.4, 1.8], [40, 36.4, 1.6], [45.4, 34.8, 1.5]]), box(18, 36.4, 46.6, 46, 1.4)), 'tide', { bevel: 4, lift: 0.12 })
    .fill(cut(oval(32, 41, 11, 3.4), oval(32, 41, 8.6, 2)), 'frost', { flat: 4, seam: false })
    .fill(oval(32, 41, 5.4, 1.3), 'lumen', { flat: 5, seam: false }), 32, 18, 2)
}

// Above the clouds: the roof gave way, and the sky came to look
const hoop = (x: number, y: number, rx: number, ry: number, width: number, tilt: number) => spin(cut(oval(x, y, rx, ry), oval(x, y, rx - width, ry - width)), tilt, x, y)
const comet = (sketch: Sketch, x: number, y: number, r: number, tails: readonly (readonly [number, number])[]) => sketch
  .fill(join(...tails.map(([dx, dy]) => stroke([[x + dx * 0.4, y - dy * 0.4, r * 0.18], [x + dx, y - dy, r * 0.1]]))), 'frost', { flat: 4 })
  .fill(star(x, y, 5, r, r * 0.46, -100, 0.2), 'spark', { bevel: r * 0.6, lift: 0.16 })
export const orrery = (size = 24) => {
  const at = size / 24
  const ring = hoop(11, 13.4, 11.4, 3.6, 1.5, -16)
  const front = spin(box(-4, 13.4, 28, 26), -16, 11, 13.4)
  const dome = within(disc(10.8, 15, 8.6), box(0, 0, 24, 15.6))
  const sketch = new Sketch(size)
    .fill(scale(ring, at), 'brass', { bevel: 1.2 * at, lift: -0.1 })
    .fill(scale(box(4, 15, 17.6, 22.6, 0.4), at), 'steel', { bevel: 2 * at, lift: -0.3 })
    .fill(scale(dome, at), 'steel', { bevel: 5 * at, lift: 0.1 })
    .fill(scale(poly([[10, 5], [14, 5], [12.4, 9], [14, 10.4], [11, 15], [11.4, 11.2], [9.4, 9.4]]), at), 'night', { flat: 0, inside: true })
    .fill(scale(within(ring, front), at), 'brass', { bevel: 1.2 * at, lift: 0.18 })
    .fill(scale(box(9, 18.6, 12.6, 23, 0.3), at), 'spark', { flat: 4 })
  return comet(sketch, 18.8 * at, 5 * at, 3.8 * at, [[3.8, 4.2]].map(([x, y]) => [x! * at, y! * at] as const))
}
const orreryLarge = () => {
  const dome = within(disc(22, 32, 17.4), box(0, 0, 48, 33))
  const crack = poly([[18, 13], [31.6, 17], [27, 21.4], [31, 25], [24, 33.4], [25, 25.6], [20.4, 22]])
  const [ring, front] = [hoop(22, 24.6, 21.4, 7.6, 2.4, -22), spin(box(-8, 24.6, 56, 48), -22, 22, 24.6)]
  return comet(large()
    .fill(ring, 'brass', { bevel: 1.6, lift: -0.1 })
    .fill(box(7, 32, 37, 46, 0.6), 'slate', { bevel: 3, lift: 0.14 })
    .fill(dome, 'steel', { bevel: 9, lift: 0.08 })
    .fill(join(curve([[20, 15, 0.5], [13, 22, 0.5], [11, 33, 0.5]]), curve([[31, 18.4, 0.5], [34.4, 25, 0.5], [35, 33, 0.5]])), 'steel', { flat: 1, seam: false, clip: dome })
    .fill(crack, 'night', { flat: 0, inside: true })
    .stamp(23, 18, ['#   ', '    ', '   #'], { '#': 'lumen5' })
    .fill(disc(26.4, 27, 1.8), 'coral', { bevel: 1.8, lift: 0.16, seam: false, clip: crack })
    .fill(join(stroke([[18.6, 22, 0.5], [14.6, 25, 0.5], [15.4, 28.4, 0.4]])), 'steel', { flat: 0, seam: false })
    .fill(box(4.6, 31.4, 39.4, 35.4, 1), 'brass', { bevel: 2, lift: 0.06 })
    .fill(join(box(17.4, 39, 26.6, 46.4), disc(22, 39.4, 4.6)), 'night', { flat: 0 })
    .stamp(20, 41, ['####', '####', '####', '####', '####'], { '#': 'spark4' })
    .fill(within(ring, front), 'brass', { bevel: 1.6, lift: 0.18 })
    .fill(disc(4, 31.4, 2.6), 'gale', { bevel: 2.4, lift: 0.14 }), 36.4, 11.4, 7, [[7, 9], [3, 10], [9.4, 5]])
}

export const place = { glade, stair: () => stair(), orrery: () => orrery(), 'glade-large': gladeLarge, 'stair-large': stairLarge, 'orrery-large': orreryLarge }
