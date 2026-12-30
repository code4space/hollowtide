import { arc, box, curve, cut, disc, join, oval, poly, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(24)
export const heartAt = (x: number, y: number, r: number): Shape =>
  join(disc(x - r * 0.52, y - r * 0.3, r * 0.6), disc(x + r * 0.52, y - r * 0.3, r * 0.6), poly([[x - r * 1.04, y], [x, y - r * 0.4], [x + r * 1.04, y], [x, y + r * 1.1]], 0.15))

// A hand coming down on somebody's head
const pet = () => small()
  .fill(join(disc(5, 16, 2.6), disc(17, 16, 2.6)), 'coral', { bevel: 2.4, lift: -0.06 })
  .fill(within(oval(11, 21.4, 8.8, 7.4), box(0, 0, 24, 22.8)), 'coral', { bevel: 5, lift: 0.04 })
  .stamp(6, 18, ['##     ##', '  #   #  ', '         ', '   ###   '], { '#': 'night0' })
  .fill(box(18, 1.2, 22.8, 8.8, 0.8), 'tide', { bevel: 1.8, lift: 0.04 })
  .fill(join(box(8, 2, 18.4, 8, 2.4), curve([[11, 5, 2.9], [6.4, 6.4, 2.5], [2.8, 10, 1.6]])), 'cream', { bevel: 2.8, lift: 0.08 })
  .fill(curve([[14.6, 7, 1.7], [12.4, 9.4, 1.6], [11, 11, 1.2]]), 'cream', { bevel: 1.8, lift: 0.04 })
  .stamp(4, 6, ['  ##', '##  '], { '#': 'cream1' })

const feed = () => small()
  .fill(join(disc(7.4, 9.4, 3), disc(12.4, 7.4, 3.4), disc(17, 9.6, 2.9)), 'stone', { bevel: 2.6, lift: 0.1 })
  .fill(join(box(2.4, 10.6, 21.6, 14, 1.4), poly([[3.4, 13], [20.6, 13], [18.6, 21.6], [5.4, 21.6]], 0.6)), 'tide', { bevel: 3, lift: 0.04 })
  .fill(join(oval(12, 18.6, 2.3, 1.8), disc(9.2, 16.8, 0.9), disc(11, 15.4, 0.9), disc(13.2, 15.4, 0.9), disc(14.9, 16.8, 0.9)), 'frost', { flat: 5, seam: false })

const play = () => {
  const ball = disc(13.4, 10.4, 8.8)
  return small()
    .fill(ball, 'coral', { bevel: 7, lift: 0.06 })
    .fill(within(ball, spin(box(0, 6.6, 28, 14.2), -24, 13.4, 10.4)), 'cream', { bevel: 7, lift: 0.1 })
    .fill(star(13.4, 10.6, 5, 4.6, 2.1), 'tide', { flat: 3, seam: false })
    .fill(join(arc(13.4, 10.4, 11.4, 104, 134, 0.6), arc(13.4, 10.4, 11.4, 146, 172, 0.6)), 'steel', { flat: 4 })
}

const talk = () => small()
  .fill(join(box(8.6, 1.6, 22.6, 12.4, 3), poly([[17, 11], [21.6, 11], [21.4, 16]])), 'tide', { bevel: 2, lift: 0.06 })
  .fill(join(box(1.4, 7, 16, 18.4, 3), poly([[3.8, 17], [9, 17], [3.6, 22.6]])), 'cream', { bevel: 2.2, lift: 0.12 })
  .stamp(4, 11, ['##  ##  ##', '##  ##  ##'], { '#': 'night2' })

const rest = () => small()
  .fill(join(oval(12, 16.6, 10, 4.4), disc(3.8, 13.6, 1.7), disc(20.2, 13.6, 1.7), disc(3.8, 20, 1.7), disc(20.2, 20, 1.7)), 'pearl', { bevel: 3.4, lift: 0 })
  .fill(oval(12, 14.8, 5.4, 1.9), 'pearl', { flat: 2, seam: false })
  .stamp(13, 1, ['#######', '    ## ', '   ##  ', '  ##   ', ' ##    ', '#######'], { '#': 'frost4' })
  .stamp(6, 5, ['#####', '   # ', '  #  ', ' #   ', '#####'], { '#': 'frost3' })

const gift = () => small()
  .fill(box(3.6, 10, 20.4, 22, 0.8), 'coral', { bevel: 3 })
  .fill(box(2.2, 7.4, 21.8, 12, 0.8), 'coral', { bevel: 2, lift: 0.1 })
  .fill(box(10, 7.4, 14, 22), 'spark', { bevel: 1.8, lift: 0.04 })
  .fill(join(cut(oval(7.8, 4.8, 4, 2.9), oval(7.8, 4.8, 1.6, 0.9)), cut(oval(16.2, 4.8, 4, 2.9), oval(16.2, 4.8, 1.6, 0.9))), 'spark', { bevel: 1.6, lift: 0.08 })
  .fill(disc(12, 6, 2), 'spark', { bevel: 1.6, lift: 0.12 })

// A straw dummy, already forgiving everybody
const practise = () => small()
  .fill(box(10.8, 12, 13.2, 23), 'wood', { bevel: 1.2 })
  .fill(spin(box(1.4, 10, 22.6, 12.6, 0.6), -4, 12, 11), 'wood', { bevel: 1.4, lift: 0.06 })
  .fill(oval(12, 14, 5.8, 5.4), 'brass', { bevel: 3.4, lift: 0.04 })
  .fill(cut(disc(12, 14, 3.2), disc(12, 14, 1.8)), 'crimson', { flat: 3, seam: false })
  .fill(disc(12, 14, 0.9), 'crimson', { flat: 3, seam: false })
  .fill(oval(12, 5.2, 4.4, 4), 'cream', { bevel: 3, lift: 0.02 })
  .stamp(9, 4, ['#    #', '      ', '  ##  '], { '#': 'wood0' })
  .fill(join(stroke([[2, 9, 0.5], [1.4, 14.4, 0.4]]), stroke([[22, 9, 0.5], [22.4, 13.6, 0.4]])), 'spark', { flat: 3, seam: false })

export const care = { pet, feed, play, talk, rest, gift, practise }
