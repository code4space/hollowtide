import type { Hue } from '../kit/palette.ts'
import { box, curve, cut, disc, join, mirror, oval, poly, scale, shift, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(24)

const plum = () => small()
  .fill(stroke([[12, 7, 0.9], [13.4, 2.4, 0.8]]), 'wood', { flat: 2 })
  .fill(curve([[13, 5, 0.6], [17, 2.6, 2.1], [21.4, 3.4, 0.4]]), 'bloom', { bevel: 2.2, lift: 0.12 })
  .fill(join(disc(9.2, 14, 7), disc(14, 14, 7.4)), 'venom', { bevel: 6, lift: 0.02 })
  .fill(curve([[12.4, 7.6, 0.5], [14.6, 13.4, 0.6], [12.8, 20.4, 0.4]]), 'venom', { flat: 1, seam: false })
  .fill(curve([[6.8, 9.6, 0.3], [6.4, 12.4, 1.7], [6.6, 13, 1.7]]), 'frost', { bevel: 1.6, lift: 0.24, seam: false })

const kelp = () => {
  const tilt = (shape: Shape) => spin(shape, -14, 12, 12)
  return small()
    .fill(tilt(box(3, 3.4, 21, 20.6, 1.6)), 'brass', { bevel: 2.4, lift: 0.08 })
    .fill(tilt(join(...[6.4, 17.6].flatMap((x) => [6.8, 12, 17.2].map((y) => disc(x, y, 0.9))))), 'wood', { flat: 1, seam: false })
    .fill(tilt(box(8.8, 1.6, 15.2, 22.4, 0.6)), 'bloom', { bevel: 2, lift: -0.22 })
    .fill(tilt(curve([[11.2, 2.6, 0.5], [12.6, 7, 0.6], [11, 12, 0.6], [12.8, 17, 0.6], [11.6, 21.4, 0.5]])), 'bloom', { flat: 4, seam: false })
}

const nut = () => small()
  .fill(join(oval(12, 14.4, 7.6, 7), poly([[8, 19], [16, 19], [12, 23]], 0.2)), 'wood', { bevel: 5.6, lift: 0.04 })
  .fill(join(stroke([[12, 11, 1], [10.6, 14.4, 1.1], [13, 17, 1], [12, 20.6, 0.4]]), stroke([[10.6, 14.4, 0.8], [7.4, 16, 0.4]]), stroke([[13, 17, 0.8], [16.6, 15, 0.4]])), 'ember', { flat: 4, seam: false })
  .fill(stroke([[11.8, 12, 0.4], [10.8, 14.6, 0.5], [12.8, 17, 0.4]]), 'spark', { flat: 5, seam: false })
  .fill(within(oval(12, 9.6, 9, 5.4), box(0, 0, 24, 11.4)), 'stone', { bevel: 3, lift: -0.1 })
  .stamp(6, 7, ['#  #  #  #', '  #  #  # '], { '#': 'stone1' })
  .fill(curve([[12, 5, 1], [12.4, 3, 0.9], [14.4, 1.8, 0.7]]), 'wood', { flat: 2 })

const root = () => small()
  .fill(join(curve([[12, 7, 0.8], [7.6, 5.4, 1.7], [4.4, 2, 0.4]]), curve([[12, 7, 0.8], [16.4, 5.4, 1.7], [19.6, 2, 0.4]]), curve([[12, 7.4, 1], [12, 4, 1.5], [12.4, 1.2, 0.4]])), 'bloom', { bevel: 2, lift: 0.08 })
  .fill(join(curve([[12, 11.4, 5.6], [12, 15.6, 4.6], [11, 19.4, 2.2], [13.4, 22.4, 0.5]]), curve([[7, 14, 1.4], [3.6, 16.6, 0.4]]), curve([[17, 14, 1.4], [20.4, 17, 0.4]])), 'cream', { bevel: 4.4, lift: -0.02 })
  .stamp(8, 10, ['##    ##', '  #  #  ', ' ##  ## ', '        ', '  ####  ', ' #    # '], { '#': 'wood0' })

const mint = () => {
  const leaf = cut(within(disc(5.4, 13, 10.6), disc(18.6, 13, 10.6)), ...[9.4, 13.4, 17.4].flatMap((y) => [disc(7.4, y, 0.9), disc(16.6, y, 0.9)]))
  const tip = box(0, 0, 24, 8.4)
  const vein = stroke([[12, 20, 0.5], [12, 8.4, 0.5]])
  const sketch = small()
  for (const [turn, lift] of [[-58, 0], [58, -0.08], [0, 0.1]] as const) {
    const lay = (shape: Shape) => shift(spin(scale(shape, 0.94), turn, 11.4, 20), 0.7, 1)
    sketch
      .fill(lay(leaf), 'gale', { bevel: 4, lift })
      .fill(lay(within(leaf, tip)), 'frost', { bevel: 3, lift: lift + 0.1, seam: false })
      .fill(lay(vein), 'gale', { flat: 5, seam: false })
  }
  return sketch
}

const ribbon = () => {
  const loop = poly([[12, 9.4], [3, 2.8], [1.8, 8], [3, 14.4], [12, 11.4]], 0.6)
  const tail = poly([[11, 11], [5, 18.4], [5.4, 22.4], [8.4, 20.4], [11, 21.6], [13.4, 12]], 0.2)
  const stripes = join(box(0, 5.4, 24, 7.2), box(0, 10.4, 24, 12), box(0, 16, 24, 17.8))
  const sketch = small()
  for (const part of [mirror(tail, 12), tail, mirror(loop, 12), loop]) {
    sketch.fill(part, 'crimson', { bevel: 2.6, lift: 0.06 }).fill(within(part, stripes), 'cream', { bevel: 2.6, lift: 0.14, seam: false })
  }
  return sketch.fill(box(9.4, 7.4, 14.6, 13.2, 1.6), 'crimson', { bevel: 2, lift: 0.12 })
}

const marble = () => small()
  .fill(disc(12, 12.4, 9.6), 'tide', { bevel: 7, lift: 0.02 })
  .fill(curve([[5, 15.4, 0.5], [9.4, 11, 1.8], [14, 14.8, 1.9], [18.6, 9.4, 0.5]]), 'spark', { bevel: 1.6, lift: 0.1, seam: false })
  .fill(curve([[6.8, 18.4, 0.4], [11, 16.6, 1.1], [15, 18.6, 1], [18.4, 15.4, 0.4]]), 'frost', { flat: 4, seam: false })
  .stamp(6, 5, ['  ###', ' ##  ', '##   ', '#    '], { '#': 'pearl5' })

const whistle = () => {
  const tilt = (shape: Shape) => spin(shape, 16, 12, 12)
  const pipe = (sketch: Sketch, x: number, foot: number) => sketch
    .fill(tilt(box(x - 2.1, 3, x + 2.1, foot, 0.8)), 'lumen', { bevel: 2, lift: -0.14 })
    .fill(tilt(oval(x, 3.8, 1.3, 0.9)), 'wood', { flat: 0, seam: false })
  const sketch = small()
  for (const [x, foot] of [[5.6, 21], [10, 18.6], [14.4, 16.2], [18.8, 13.8]] as const) pipe(sketch, x, foot)
  return sketch
    .fill(tilt(box(3, 8, 21.4, 11, 0.8)), 'bloom', { bevel: 1.8, lift: 0 })
    .fill(tilt(join(curve([[19, 11, 0.6], [20.4, 15, 0.6], [18.4, 18.4, 0.6]]), disc(18.2, 19.4, 1.4))), 'crimson', { flat: 3 })
}

const pebble = () => small()
  .fill(join(...[7, 12, 17].map((x) => curve([[x, 8.4, 0.7], [x + 1.2, 6, 0.9], [x - 0.8, 3.8, 0.9], [x + 0.4, 1.6, 0.5]]))), 'ember', { flat: 4 })
  .fill(oval(12, 15.8, 10.2, 6.2), 'steel', { bevel: 5.4, lift: -0.02 })
  .fill(join(disc(10.2, 14.6, 1.9), disc(13.8, 14.6, 1.9), poly([[8.6, 15.4], [15.4, 15.4], [12, 19]], 0.2)), 'ember', { bevel: 2.4, lift: 0.14, seam: false })

function posy() {
  const flower = (sketch: Sketch, x: number, y: number, hue: Hue) => sketch
    .fill(join(...[0, 72, 144, 216, 288].map((turn) => spin(disc(x, y - 2.6, 2.1), turn, x, y))), hue, { bevel: 2, lift: 0.12 })
    .fill(disc(x, y, 1.3), 'spark', { flat: 5, seam: false })
  const sketch = small()
    .fill(join(stroke([[6.4, 8, 0.8], [11, 18, 0.8]]), stroke([[17.6, 8, 0.8], [13, 18, 0.8]]), curve([[4, 12.6, 0.4], [7.6, 13.4, 1.7], [11, 16.4, 0.6]]), curve([[20, 12.6, 0.4], [16.4, 13.4, 1.7], [13, 16.4, 0.6]])), 'bloom', { bevel: 1.8, lift: 0 })
    .fill(poly([[6.4, 13.4], [12, 15.4], [17.6, 13.4], [14, 22.6], [10, 22.6]], 0.3), 'cream', { bevel: 2.4, lift: 0.08 })
    .fill(box(9, 17.6, 15, 19.6, 0.6), 'tide', { bevel: 1.2, lift: 0.1 })
  flower(sketch, 6, 7.6, 'frost')
  flower(sketch, 18, 7.6, 'venom')
  return flower(sketch, 12, 6.6, 'coral')
}

export const treat = { plum, kelp, nut, root, mint, ribbon, marble, whistle, pebble, posy }
