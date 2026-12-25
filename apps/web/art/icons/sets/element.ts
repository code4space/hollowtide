import { box, curve, cut, disc, join, oval, poly, spin, star, stroke } from '../kit/shapes.ts'
import type { Tone } from '../kit/palette.ts'
import type { Point } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const tide = () => {
  const hollow = disc(15.2, 12.6, 5.9)
  const wave = cut(join(disc(11.2, 11.8, 9.6), box(2, 16, 22, 21.4, 2.4)), hollow, poly([[15, 6.5], [24, 9], [24, 17.6], [15, 18]]))
  return new Sketch(24)
    .fill(wave, 'tide', { bevel: 5 })
    .fill(curve([[2.8, 11, 0.8], [5.2, 5, 1.3], [11.5, 2.6, 1.6], [17.4, 4.6, 1.5], [20, 8.6, 0.8]]), 'frost', { bevel: 1.6, lift: 0.3, seam: false })
}

const ember = () => new Sketch(24)
  .fill(join(curve([[12, 15.6, 6.8], [11, 9.6, 4.4], [13.4, 5, 2.2], [12.4, 1.6, 0.4]]), curve([[6.4, 14, 2.6], [4.6, 9, 0.5]]), curve([[17.6, 14, 2.6], [19.6, 8.4, 0.5]])), 'ember', { bevel: 5 })
  .fill(curve([[12, 17.4, 4], [12.6, 13, 2.4], [11.4, 9, 0.5]]), 'spark', { bevel: 4, seam: false })
  .fill(curve([[12, 18.8, 2], [12, 16, 1]]), 'lumen', { flat: 5, seam: false })

const bloom = () => {
  const sketch = new Sketch(24)
  const petal = join(oval(12, 6.4, 3.7, 4.6), poly([[9.8, 3.6], [12, 0.9], [14.2, 3.6]]))
  for (const turn of [144, 216, 72, 288, 0]) sketch.fill(spin(petal, turn, 12, 12.6), 'bloom', { bevel: 3.6 })
  return sketch.fill(disc(12, 12.6, 3), 'spark', { bevel: 3 })
}

const gale = () => new Sketch(24)
  .fill(curve([[2.4, 8.6, 0.8], [8, 8.8, 1.4], [15, 8.6, 1.6], [17.6, 5.8, 1.6], [15.2, 3, 1.5], [12.4, 4.6, 1]]), 'gale', { bevel: 1.8 })
  .fill(curve([[2.8, 13, 0.8], [10, 13.2, 1.5], [18, 13, 1.7], [21.4, 10.4, 1.5], [19.6, 8, 0.9]]), 'gale', { bevel: 1.8, lift: 0.1 })
  .fill(curve([[5.4, 17.2, 0.8], [11, 17.4, 1.4], [15.6, 17.6, 1.5], [16.8, 20.2, 1.4], [14, 21.4, 1]]), 'gale', { bevel: 1.8 })

const stone = () => {
  const facet = (sketch: Sketch, points: Point[], flat: Tone) => sketch.fill(poly(points), 'stone', { flat, seam: false })
  const sketch = new Sketch(24)
  facet(sketch, [[8, 3], [16, 2], [22, 9], [21, 18], [16, 22], [6, 22], [2, 16], [3, 8]], 3)
  facet(sketch, [[8, 3], [16, 2], [14, 7], [6, 10], [3, 8]], 5)
  facet(sketch, [[3, 8], [6, 10], [9, 17], [6, 22], [2, 16]], 4)
  facet(sketch, [[16, 2], [22, 9], [17, 12], [14, 7]], 2)
  facet(sketch, [[22, 9], [21, 18], [16, 22], [15, 17], [17, 12]], 0)
  facet(sketch, [[9, 17], [15, 17], [16, 22], [6, 22]], 1)
  return sketch
}

const spark = () => new Sketch(24)
  .fill(poly([[11, 1.5], [18.5, 1.5], [14.5, 9], [20.5, 9], [8, 22.5], [10.5, 14], [4, 14]], 0.2), 'spark', { bevel: 3 })

const frost = () => new Sketch(24).fill(join(
  stroke([[12, 2, 1], [12, 22, 1]]), stroke([[2.6, 7.3, 1], [21.4, 16.7, 1]]), stroke([[2.6, 16.7, 1], [21.4, 7.3, 1]]),
  stroke([[8.6, 3.4, 0.8], [12, 6.8, 0.8], [15.4, 3.4, 0.8]]), stroke([[8.6, 20.6, 0.8], [12, 17.2, 0.8], [15.4, 20.6, 0.8]]),
  stroke([[2.6, 11.4, 0.8], [7, 9.6, 0.8], [6.2, 5, 0.8]]), stroke([[21.4, 12.6, 0.8], [17, 14.4, 0.8], [17.8, 19, 0.8]]),
  stroke([[2.6, 12.6, 0.8], [7, 14.4, 0.8], [6.2, 19, 0.8]]), stroke([[21.4, 11.4, 0.8], [17, 9.6, 0.8], [17.8, 5, 0.8]]),
), 'frost', { bevel: 1.4, lift: 0.1 })

const venom = () => new Sketch(24)
  .fill(join(disc(10, 14.8, 7), curve([[10, 2.4, 0.4], [9.6, 6, 1.8], [10, 11, 5.4], [10, 14, 6.8]])), 'venom', { bevel: 6 })
  .fill(disc(19, 7, 2.9), 'venom', { bevel: 2.6, lift: 0.1 })
  .fill(disc(20, 14, 2), 'venom', { bevel: 1.8, lift: 0.1 })

const gloom = () => new Sketch(24)
  .fill(cut(disc(11.4, 11.4, 9.6), disc(16, 7.6, 7.4)), 'gloom', { bevel: 4.6, lift: 0.16 })
  .fill(join(disc(13, 17.6, 2.7), disc(17, 16, 3.4), disc(20.4, 18.2, 2), box(10.6, 17, 22.2, 21, 1.9)), 'pearl', { bevel: 2.6 })

const lumen = () => new Sketch(24)
  .fill(join(star(12, 12, 4, 11.4, 5.4), star(12, 12, 4, 9.8, 5.4, -45)), 'brass', { bevel: 3, lift: 0.1 })
  .fill(disc(12, 12, 5.6), 'lumen', { bevel: 5, lift: 0.14 })

export const element = { tide, ember, bloom, gale, stone, spark, frost, venom, gloom, lumen }
