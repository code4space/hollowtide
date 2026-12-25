import type { Hue } from '../kit/palette.ts'
import { box, curve, disc, join, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Point, Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

// A burst behind every reaction, so they read as one family
const burst = (hue: Hue) => new Sketch(32)
  .fill(join(star(16, 16, 8, 15.6, 9.6, -90), disc(16, 16, 9)), hue, { bevel: 3, lift: -0.06 })
  .fill(star(16, 16, 8, 11.6, 8, -90), hue, { flat: 5, seam: false })

const flame = (x: number, y: number, size: number): Shape => join(
  curve([[x, y, 4.4 * size], [x - 0.6 * size, y - 5 * size, 2.8 * size], [x + 1.2 * size, y - 9 * size, 0.5 * size]]),
  curve([[x - 3.4 * size, y - 0.6 * size, 1.8 * size], [x - 4.8 * size, y - 5 * size, 0.4 * size]]),
  curve([[x + 3.6 * size, y - 0.6 * size, 1.8 * size], [x + 5 * size, y - 5.6 * size, 0.4 * size]]),
)

const wildfire = () => burst('gale')
  .fill(flame(8.6, 23, 0.9), 'ember', { bevel: 3, lift: 0.02 })
  .fill(flame(24, 23.6, 0.9), 'ember', { bevel: 3, lift: 0.02 })
  .fill(flame(16, 21, 1.6), 'ember', { bevel: 4, lift: 0.1 })
  .fill(flame(16.2, 23.4, 0.7), 'spark', { flat: 5, seam: false })

const SHARDS: readonly (readonly Point[])[] = [
  [[14.6, 13.4], [9, 2.4], [17.4, 5.4]], [[17.8, 13.6], [21, 4], [27.4, 7.4]], [[19, 16.4], [29.8, 13.4], [27.4, 20.4]],
  [[17.6, 18.6], [25.6, 24.4], [18.4, 29]], [[14.4, 18.8], [14, 29.4], [6.4, 25.4]], [[12.8, 16], [2.6, 19], [4.4, 11]],
]
const shatter = () => {
  const sketch = burst('stone')
  SHARDS.forEach((points, i) => sketch.fill(poly(points, 0.2), 'frost', { bevel: 2.4, lift: i < 3 ? 0.12 : -0.04 }))
  return sketch.fill(star(16, 16, 4, 4, 1.6), 'pearl', { flat: 5 })
}

const conduct = () => burst('tide')
  .fill(join(curve([[16, 20.6, 6.4], [16, 13, 3.6], [16, 5, 0.4]])), 'tide', { bevel: 5, lift: 0.12 })
  .fill(poly([[17, 9.6], [20.4, 9.6], [17, 16], [20.4, 16], [12.6, 26.6], [14.8, 18.8], [11.4, 18.8]], 0.2), 'spark', { bevel: 2, lift: 0.16 })
  .stamp(2, 14, ['#    ', ' ##  ', '#    ', ' ### '], { '#': 'spark5' })
  .stamp(25, 14, ['    #', '  ## ', '    #', ' ### '], { '#': 'spark5' })

const flashpoint = () => burst('ember')
  .fill(join(oval(16, 14.6, 8, 7.4), box(11.4, 18, 20.6, 25, 1.6)), 'venom', { bevel: 5, lift: 0.1 })
  .fill(join(oval(12.6, 15, 2.4, 2.8), oval(19.4, 15, 2.4, 2.8)), 'spark', { flat: 5 })
  .stamp(15, 18, ['##'], { '#': 'venom-' })
  .stamp(13, 22, ['# # #', '# # #', '# # #'], { '#': 'venom-' })
  .fill(flame(16, 8, 0.7), 'spark', { bevel: 2, lift: 0.1 })

const rudeAwakening = () => burst('lumen')
  .fill(within(disc(16, 24, 12.4), disc(16, 8.4, 12.4)), 'cream', { bevel: 2.4, lift: 0.16 })
  .fill(disc(16, 16.2, 4), 'gloom', { bevel: 3, lift: 0.1 })
  .fill(disc(16, 16.2, 1.7), 'night', { flat: 0, seam: false })
  .stamp(14, 14, ['#'], { '#': 'pearl5' })
  .fill(join(...[-40, -14, 14, 40].map((turn) => spin(stroke([[16, 8.6, 0.9], [16, 4.4, 0.7]]), turn, 16, 18))), 'gloom', { flat: 1 })
  .stamp(23, 2, ['####', '  # ', ' #  ', '####'], { '#': 'crimson3' })

export const reaction = { wildfire, shatter, conduct, flashpoint, rudeAwakening }
