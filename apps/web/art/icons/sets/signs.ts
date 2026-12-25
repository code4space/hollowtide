import { arc, box, curve, cut, disc, join, oval, poly, spin, star, stroke } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(24)

const chevron = (degrees: number) => () => small()
  .fill(spin(join(stroke([[4.6, 8.4, 1.9], [12, 15.8, 1.9]]), stroke([[19.4, 8.4, 1.9], [12, 15.8, 1.9]])), degrees, 12, 12), 'brass', { bevel: 2, lift: 0.08 })

const waxShape: Shape = (x, y) => {
  const angle = Math.atan2(y - 12, x - 12)
  return Math.hypot(x - 12, y - 12) - 9.2 - Math.sin(angle * 5 + 0.6) * 0.9 - Math.sin(angle * 3) * 0.7
}
const waxSeal = () => small()
  .fill(waxShape, 'crimson', { bevel: 3, lift: 0.04 })
  .fill(cut(disc(12, 12, 6.4), disc(12, 12, 5.2)), 'crimson', { flat: 1, seam: false })
  .fill(curve([[8, 13.6, 0.8], [10, 11, 1], [12, 13, 1], [14, 11, 1], [16, 13.6, 0.8]]), 'crimson', { flat: 5, seam: false })
  .stamp(5, 5, ['  ##', ' #  ', '#   '], { '#': 'crimson5' })

const bookmark = () => small()
  .fill(poly([[6, 1.6], [18, 1.6], [18, 22.4], [12, 17.4], [6, 22.4]], 0.3), 'crimson', { bevel: 2.4, lift: 0.06 })
  .fill(star(12, 8.4, 5, 3.8, 1.7), 'spark', { flat: 4 })

const magnifier = () => small()
  .fill(stroke([[14.6, 14.6, 1.7], [20.6, 20.6, 2.1]]), 'wood', { bevel: 1.8, lift: 0.08 })
  .fill(disc(9.6, 9.6, 8), 'brass', { bevel: 2, lift: 0.06 })
  .fill(disc(9.6, 9.6, 5.6), 'frost', { bevel: 4, lift: 0.02 })
  .stamp(6, 6, [' ##', '#  ', '#  '], { '#': 'pearl5' })

const sort = () => small()
  .fill(join(box(2, 3.4, 13, 6.6, 0.8), box(2, 10.4, 11, 13.6, 0.8), box(2, 17.4, 9, 20.6, 0.8)), 'cream', { bevel: 1.6, lift: 0.1 })
  .fill(join(box(16.4, 2.6, 19.4, 16), poly([[12.8, 14.6], [23, 14.6], [17.9, 21.6]], 0.2)), 'brass', { bevel: 1.8, lift: 0.08 })

const filter = () => small()
  .fill(poly([[1.8, 3], [22.2, 3], [14.4, 12.6], [14.4, 18.4], [9.6, 21.8], [9.6, 12.6]], 0.4), 'brass', { bevel: 3, lift: 0.04 })
  .fill(oval(12, 4.4, 9, 1.6), 'wood', { flat: 1, seam: false })

const plus = () => small().fill(join(box(9.4, 3, 14.6, 21, 1), box(3, 9.4, 21, 14.6, 1)), 'bloom', { bevel: 2.4, lift: 0.08 })
const minus = () => small().fill(box(3, 9.4, 21, 14.6, 1), 'coral', { bevel: 2.4, lift: 0.08 })

const paw = () => small()
  .fill(join(oval(12, 16.2, 6, 4.8), disc(4.8, 11.4, 2.5), disc(9, 6.2, 2.7), disc(15, 6.2, 2.7), disc(19.2, 11.4, 2.5)), 'brass', { bevel: 3, lift: 0.1 })

const heart = () => small()
  .fill(join(disc(7.2, 8.4, 5.4), disc(16.8, 8.4, 5.4), poly([[2.6, 11.4], [12, 9], [21.4, 11.4], [12, 21.6]], 0.3)), 'coral', { bevel: 6, lift: 0.04 })
  .stamp(5, 5, [' ##', '## ', '#  '], { '#': 'pearl5' })

const speech = () => small()
  .fill(join(box(1.6, 2.6, 22.4, 16.4, 3), poly([[5.4, 15], [11.4, 15], [5.6, 21.8]])), 'cream', { bevel: 2.4, lift: 0.12 })
  .stamp(6, 9, ['##  ##  ##', '##  ##  ##'], { '#': 'night2' })

const sleep = () => small()
  .stamp(2, 9, ['##########', '##########', 'ooooo#####', '    ####oo', '   ####o  ', '  ####o   ', ' ####o    ', '##########', '##########', 'oooooooooo'], { '#': 'frost4', o: 'frost2' })
  .stamp(13, 2, ['#######', 'ooo####', '   ##oo', '  ##o  ', ' ##o   ', '#######', 'ooooooo'], { '#': 'pearl5', o: 'pearl2' })

const note = () => small()
  .fill(join(oval(7, 18.4, 4, 3.2), box(9, 4, 11.4, 18.6)), 'gale', { bevel: 2.4, lift: 0.1 })
  .fill(poly([[9, 2.4], [18.6, 5.4], [19.6, 12.4], [15.4, 8.8], [9, 7.4]], 0.2), 'gale', { bevel: 2, lift: 0.1 })

const skull = () => small()
  .fill(join(oval(12, 10, 9.6, 8.4), box(6.6, 14, 17.4, 20.6, 1.4)), 'pearl', { bevel: 5, lift: 0.08 })
  .fill(join(oval(8.2, 11.4, 2.7, 3), oval(15.8, 11.4, 2.7, 3)), 'night', { flat: 0, seam: false })
  .stamp(7, 10, ['#       #'], { '#': 'crimson4' })
  .stamp(11, 15, ['##'], { '#': 'night0' })
  .stamp(8, 18, ['# # # #', '# # # #', '# # # #'].map((row) => row), { '#': 'night0' })
  .stamp(16, 3, ['  #', ' # ', ' ##', '#  '], { '#': 'pearl1' })

const tideGauge = () => small()
  .fill(box(7, 1.4, 17, 22.6, 1), 'cream', { bevel: 2, lift: 0.12 })
  .fill(box(9, 12, 15, 21), 'tide', { flat: 3, seam: false })
  .stamp(9, 11, ['# ## #'], { '#': 'frost5' })
  .stamp(9, 4, ['##    ', '      ', '      ', '####  ', '      ', '      ', '      '], { '#': 'crimson3' })
  .stamp(9, 14, ['##    ', '      ', '      ', '####  '], { '#': 'frost5' })
  .fill(poly([[23, 8.4], [23, 14.6], [17.4, 11.5]], 0.2), 'crimson', { bevel: 1.8, lift: 0.1 })

const clock = () => small()
  .fill(disc(12, 12.4, 10), 'brass', { bevel: 2.4, lift: 0.04 })
  .fill(disc(12, 12.4, 7.2), 'cream', { flat: 5, seam: false })
  .fill(join(stroke([[12, 12.4, 0.9], [12, 7.4, 0.9]]), stroke([[12, 12.4, 0.9], [15.4, 14.4, 0.9]])), 'night', { flat: 1, seam: false })
  .fill(disc(12, 12.4, 1.2), 'crimson', { flat: 3, seam: false })

const info = () => small()
  .fill(disc(12, 12, 10), 'tide', { bevel: 3, lift: 0.04 })
  .stamp(10, 5, [' ## ', ' ## ', '    ', '### ', ' ## ', ' ## ', ' ## ', ' ## ', ' ## ', '####'].map((row) => row), { '#': 'pearl5' })

const compass = () => small()
  .fill(cut(disc(12, 12, 10.4), disc(12, 12, 7.6)), 'brass', { bevel: 2, lift: 0.06 })
  .fill(disc(12, 12, 7.8), 'night', { flat: 1 })
  .fill(poly([[12, 1.4], [14.6, 12], [9.4, 12]]), 'crimson', { bevel: 2, lift: 0.12 })
  .fill(poly([[12, 22.6], [14.6, 12], [9.4, 12]]), 'pearl', { bevel: 2, lift: 0.1 })
  .fill(disc(12, 12, 1.4), 'spark', { flat: 5 })

const refresh = () => small()
  .fill(cut(arc(12, 12, 7.8, -40, 230, 2), box(0, 0, 0.1, 0.1)), 'gale', { bevel: 1.8, lift: 0.1 })
  .fill(poly([[11.4, 0.8], [20.4, 4], [13.6, 11]], 0.3), 'gale', { bevel: 2, lift: 0.16 })

const seal = () => small()
  .fill(join(star(12, 12, 12, 11, 8.8), disc(12, 12, 8.8)), 'spark', { bevel: 3, lift: 0.02 })
  .fill(cut(disc(12, 12, 7), disc(12, 12, 6)), 'brass', { flat: 2, seam: false })
  .fill(poly([[6.8, 12.4], [8.8, 10.4], [11, 12.6], [15.4, 7.8], [17.4, 9.8], [11, 16.4]], 0.2), 'wood', { flat: 1, seam: false })

const flag = () => small()
  .fill(box(4, 1.6, 6.8, 22.6, 0.6), 'wood', { bevel: 1.4 })
  .fill(poly([[6.8, 2.6], [20.6, 4], [16.6, 8.4], [20.6, 13], [6.8, 13]], 0.2), 'crimson', { bevel: 2.4, lift: 0.08 })

const dots = () => small().fill(join(disc(4.4, 12, 2.4), disc(12, 12, 2.4), disc(19.6, 12, 2.4)), 'brass', { bevel: 2, lift: 0.1 })

const keys = () => small()
  .fill(box(1, 5, 23, 20, 2), 'slate', { bevel: 2, lift: 0.02 })
  .fill(join(...[4.6, 9.6, 14.6, 19.6].map((x) => box(x - 1.6, 7.6, x + 1.6, 10.6, 0.4))), 'cream', { flat: 5 })
  .fill(join(...[7, 12, 17].map((x) => box(x - 1.6, 11.8, x + 1.6, 14.6, 0.4))), 'cream', { flat: 4 })
  .fill(box(6.4, 16, 17.6, 18.2, 0.4), 'cream', { flat: 4 })

export const signs = {
  chevronDown: chevron(0), chevronLeft: chevron(90), chevronUp: chevron(180), chevronRight: chevron(270),
  waxSeal, bookmark, magnifier, sort, filter, plus, minus, paw, heart, speech, sleep, note, skull, tideGauge, clock, info, compass, refresh, seal, flag, dots, keys,
}
