import { arc, box, curve, cut, disc, join, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'
import { heartAt } from './care.ts'

const small = () => new Sketch(24)

// Somebody could not wait
const taste = () => small()
  .fill(cut(disc(11.4, 12.6, 9.6), disc(20, 5, 3.4), disc(16, 3, 2.6), disc(21.6, 9.4, 2.4)), 'brass', { bevel: 3.4, lift: 0.08 })
  .fill(join(disc(7.4, 9, 1.3), disc(12.6, 11, 1.4), disc(7.8, 15.6, 1.4), disc(14.6, 16.6, 1.3), disc(11, 20, 0.9)), 'wood', { flat: 1, seam: false })
  .stamp(19, 1, ['#  ', '  #', '#  '], { '#': 'brass3' })

const idle = () => small()
  .fill(curve([[14, 19, 0.8], [19, 21.6, 0.8], [22.4, 18.4, 0.7]]), 'gale', { flat: 3 })
  .fill(disc(10.8, 11.8, 9.4), 'gale', { bevel: 7, lift: 0.04 })
  .fill(join(arc(4, 16, 9, -80, 10, 0.5), arc(4, 16, 13, -76, 6, 0.5), arc(18, 4, 8.6, 90, 190, 0.5), arc(18, 4, 12, 96, 176, 0.5)), 'gale', { flat: 1, seam: false, inside: true, clip: disc(10.8, 11.8, 8.6) })

const emote = () => small()
  .fill(join(box(1.4, 2.4, 22.6, 17, 4), poly([[6, 16], [12, 16], [6.4, 22.4]])), 'cream', { bevel: 2.4, lift: 0.12 })
  .fill(star(12, 9.8, 5, 6, 2.7, -90, 0.3), 'spark', { bevel: 3, lift: 0.06 })

const accessory = () => small()
  .fill(join(box(6, 3, 18, 16, 1.6), oval(12, 3.8, 6, 1.9)), 'gloom', { bevel: 3.6, lift: 0.04 })
  .fill(within(box(6, 3, 18, 16, 1), box(0, 11, 24, 14.8)), 'crimson', { bevel: 2.6, lift: 0.08, seam: false })
  .fill(oval(12, 17.4, 10.4, 3.6), 'gloom', { bevel: 2.4, lift: 0.1 })
  .fill(within(box(6, 10, 18, 16.4), box(6, 14.8, 18, 16.4)), 'gloom', { flat: 1, seam: false })
  .fill(curve([[16, 12.6, 0.8], [18.6, 7.4, 1.6], [21, 3.4, 0.4]]), 'frost', { bevel: 1.6, lift: 0.14 })

// An evening worth hanging on a wall
const scene = () => small()
  .fill(box(1.6, 3.4, 22.4, 21, 0.8), 'wood', { bevel: 2, lift: 0.08 })
  .fill(box(4.4, 6, 19.6, 18.4), 'coral', { flat: 4 })
  .fill(box(4.4, 6, 19.6, 9), 'gloom', { flat: 4, seam: false })
  .fill(within(disc(12, 14, 3.8), box(4.4, 6, 19.6, 14)), 'spark', { flat: 5, seam: false })
  .fill(box(4.4, 14, 19.6, 18.4), 'tide', { flat: 2, seam: false })
  .stamp(9, 15, ['######', ' #### '], { '#': 'spark4' })
  .fill(join(stroke([[12, 1.6, 0.6], [7, 3.6, 0.5]]), stroke([[12, 1.6, 0.6], [17, 3.6, 0.5]])), 'brass', { flat: 3 })

const greeting = () => {
  const tilt = (shape: Shape) => spin(shape, 12, 12, 20)
  return small()
    .fill(tilt(join(box(6.4, 11, 15.6, 20, 3), curve([[7.8, 13, 1.6], [7, 7.6, 1.5], [6.8, 6, 1.4]]), curve([[10.2, 12, 1.6], [10, 5.8, 1.5], [10, 4, 1.4]]), curve([[12.8, 12, 1.6], [13.2, 6.2, 1.5], [13.4, 4.8, 1.4]]), curve([[14.4, 17, 1.7], [17.6, 14, 1.5], [18.6, 12, 1.3]]))), 'cream', { bevel: 2.4, lift: 0.08 })
    .fill(tilt(box(6.8, 18.6, 15.4, 22.4, 0.8)), 'tide', { bevel: 1.6 })
    .fill(join(stroke([[3.4, 7.4, 0.6], [5.4, 3.6, 0.6]]), stroke([[2.4, 13.4, 0.6], [2.6, 10.8, 0.6]]), stroke([[21, 5, 0.6], [22, 8.4, 0.6]])), 'spark', { flat: 4 })
}

const voice = () => small()
  .fill(join(curve([[3, 19.4, 0.6], [6, 16.4, 3], [9.4, 12, 5.2]]), oval(11, 11.4, 5.2, 6.6)), 'coral', { bevel: 4, lift: 0.06 })
  .fill(join(curve([[4.6, 14.4, 0.4], [8.4, 19.4, 0.4]]), curve([[6.2, 11, 0.4], [10.8, 18, 0.4]])), 'coral', { flat: 1, seam: false })
  .fill(oval(12.6, 10.8, 2.4, 4.8), 'cream', { bevel: 1.6, lift: -0.1 })
  .fill(oval(13, 11, 1.1, 3.2), 'coral', { flat: 0, seam: false })
  .fill(join(arc(13, 11, 6.4, -44, 44, 0.8), arc(13, 11, 9.8, -44, 44, 0.8)), 'gale', { flat: 4 })

const errand = () => small()
  .fill(box(1.6, 4.6, 22.4, 20, 1), 'cream', { bevel: 2, lift: 0.1 })
  .fill(join(stroke([[2.4, 19, 0.5], [9.4, 12.6, 0.5]]), stroke([[21.6, 19, 0.5], [14.6, 12.6, 0.5]])), 'stone', { flat: 3, seam: false })
  .fill(poly([[2, 5], [22, 5], [12, 14.4]], 0.3), 'cream', { bevel: 1.8, lift: 0.02 })
  .fill(disc(12, 13.4, 3.6), 'crimson', { bevel: 2.4, lift: 0.08 })
  .fill(heartAt(12, 13.4, 1.8), 'crimson', { flat: 5, seam: false })

const skin = () => small()
  .fill(cut(oval(11.6, 13, 10, 8.4), disc(15.6, 17, 2.2)), 'wood', { bevel: 2.8, lift: 0.12 })
  .fill(disc(5.8, 12.6, 2.1), 'crimson', { bevel: 1.6, lift: 0.1 })
  .fill(disc(9.6, 8.6, 2.1), 'spark', { bevel: 1.6, lift: 0.1 })
  .fill(disc(9, 17.2, 2.1), 'tide', { bevel: 1.6, lift: 0.1 })
  .fill(stroke([[14.4, 10.6, 0.8], [21, 3.6, 0.9]]), 'cream', { flat: 4 })
  .fill(curve([[15.4, 9.6, 1.4], [13.4, 11.8, 1.3], [12, 12.6, 0.4]]), 'gale', { bevel: 1.4, lift: 0.1 })

const lore = () => small()
  .fill(poly([[4, 1.6], [16, 1.6], [20.4, 6], [20.4, 22.4], [4, 22.4]], 0.3), 'cream', { bevel: 2, lift: 0.1 })
  .fill(poly([[15.4, 1.8], [15.4, 6.8], [20.2, 6.8]], 0.2), 'stone', { flat: 4 })
  .stamp(7, 7, ['######   ', '         ', '         ', '         ', '         ', '         ', '         ', '         ', '##     ##', '         ', '#########', '         ', '######   '], { '#': 'stone2' })
  .fill(heartAt(12, 12.6, 3.4), 'crimson', { bevel: 2.4, lift: 0.08, seam: false })

const frame = () => small()
  .fill(cut(box(2.4, 2.4, 21.6, 21.6, 1), box(7, 7, 17, 17)), 'gold', { bevel: 2.4, lift: 0.06 })
  .fill(join(...[[3.6, 3.6], [20.4, 3.6], [3.6, 20.4], [20.4, 20.4]].map(([x, y]) => disc(x!, y!, 2.6))), 'gold', { bevel: 2.2, lift: 0.12 })
  .fill(star(12, 12, 4, 4, 1.4), 'lumen', { flat: 5 })

// Laid over a portrait of 56 by 71
const tileFrame = () => new Sketch(60, 75)
  .fill(cut(box(1, 1, 59, 74, 2), box(4, 4, 56, 71, 1)), 'gold', { bevel: 1.6, lift: 0.08 })
  .fill(join(disc(4, 4, 3), disc(56, 4, 3), disc(4, 71, 3), disc(56, 71, 3)), 'gold', { bevel: 2.4, lift: 0.14 })
  .fill(heartAt(30, 72, 3), 'crimson', { bevel: 2, lift: 0.12 })

export const bondGift = { taste, idle, emote, accessory, scene, greeting, voice, errand, skin, lore, frame, tileFrame }
