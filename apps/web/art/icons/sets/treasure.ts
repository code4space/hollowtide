import { arc, curve, disc, join, oval, poly, scale, spin, spiral, star, stroke, within } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(24)
const large = () => new Sketch(48)

// Lit from the far side, as real amber is, and somebody small asleep in it
const nugget = poly([[4, 24], [8, 14], [19, 8], [31, 7.4], [41, 14], [44.6, 25], [39, 36], [27, 41.4], [13, 39], [6, 33]], 0.6)
const amberLarge = () => large()
  .fill(nugget, 'amber', { bevel: 11, lift: -0.2 })
  .fill(within(nugget, oval(28, 28, 13.6, 10.6)), 'amber', { bevel: 9, lift: 0.1, seam: false })
  .fill(within(nugget, oval(31.4, 31.4, 8.6, 6.4)), 'gold', { bevel: 6, lift: 0.2, seam: false })
  .fill(within(nugget, oval(33.6, 33.4, 4, 2.6)), 'lumen', { flat: 5, seam: false })
  .fill(poly([[8, 14], [19, 8], [22, 13.4], [13, 18]]), 'amber', { flat: 4, seam: false })
  .fill(poly([[4.4, 24], [8, 14], [13, 18], [10, 25]]), 'amber', { flat: 3, seam: false })
  .fill(poly([[31, 7.4], [41, 14], [36.6, 18], [29, 12.6]]), 'amber', { flat: 2, seam: false })
  .fill(curve([[12.6, 28, 0.4], [15, 33, 1], [21, 34, 1.7], [27, 30.4, 2.2], [28, 23.6, 2.7], [22.6, 19.6, 2.8]], 10), 'gale', { bevel: 2.6, lift: 0.16 })
  .fill(disc(21, 20.4, 3.4), 'gale', { bevel: 3, lift: 0.2, seam: false })
  .stamp(19, 19, ['##', '##'], { '#': 'lumen5' })
  .stamp(11, 11, ['     ##', '  ###  ', ' ##    ', '##     '], { '#': 'lumen5' })
  .fill(join(disc(17, 25.4, 0.8), disc(36, 21.4, 1.2), disc(33.4, 17.4, 0.8)), 'gold', { flat: 5, seam: false })
  .fill(star(41.6, 6.4, 4, 5.4, 1.5), 'lumen', { flat: 5 })
const amber = () => small()
  .fill(scale(nugget, 0.5), 'amber', { bevel: 5.4, lift: -0.16 })
  .fill(within(scale(nugget, 0.5), oval(14.6, 14.6, 6, 4.6)), 'gold', { bevel: 5, lift: 0.1, seam: false })
  .fill(poly([[4, 7], [9.6, 4], [11, 6.4], [6, 9]]), 'amber', { flat: 4, seam: false })
  .fill(curve([[6.4, 14, 0.4], [8, 16.6, 0.7], [12, 16.8, 1], [14.6, 14, 1.3], [13.2, 10.6, 1.4], [10.8, 10.4, 1.7]]), 'gale', { bevel: 1.6, lift: 0.2 })
  .stamp(10, 10, ['#'], { '#': 'lumen5' })
  .stamp(5, 6, ['  ##', '##  '], { '#': 'lumen5' })
  .stamp(17, 16, ['##', '# '], { '#': 'lumen5' })
  .fill(star(20.6, 3.4, 4, 3, 1), 'lumen', { flat: 5 })

// A shell nobody lives in, and it still sounds
const echoesLarge = () => {
  const shell = join(disc(19, 29, 11.4), poly([[19, 17.6], [30, 23.6], [36.4, 32], [37, 41], [19, 40.4]], 0.8))
  return large()
    .fill(arc(20, 27, 21.6, 190, 368, 0.9, 1.5), 'tide', { bevel: 1.6, lift: 0.18 })
    .fill(arc(20, 27, 16, 194, 366, 1.1, 1.7), 'frost', { bevel: 1.6, lift: 0.12 })
    .fill(shell, 'pearl', { bevel: 7, lift: 0.08 })
    .fill(join(stroke([[25, 21, 0.5], [22.6, 25, 0.5]]), stroke([[31, 26, 0.5], [27, 29, 0.5]]), stroke([[30, 40.6, 0.5], [27.4, 35, 0.5]]), stroke([[22, 40.6, 0.5], [21.6, 36, 0.5]])), 'pearl', { flat: 1, seam: false, clip: shell })
    .fill(spiral(18.6, 28.8, 9.4, 30, -660, 0.6, 1), 'venom', { flat: 2, seam: false })
    .fill(disc(18.6, 28.8, 1.6), 'lumen', { flat: 5, seam: false })
    .fill(spin(oval(36, 36, 3.2, 6.6), -8, 36, 36), 'coral', { bevel: 1.8, lift: 0.1 })
    .fill(spin(oval(36.6, 36, 1.7, 4.6), -8, 36, 36), 'coral', { flat: 0, seam: false })
}
const echoes = () => small()
  .fill(arc(10, 13, 11, 196, 366, 0.8, 1), 'tide', { bevel: 1.1, lift: 0.24 })
  .fill(arc(10, 13, 7.8, 200, 362, 0.8, 1), 'frost', { bevel: 1.1, lift: 0.18 })
  .fill(join(disc(9, 14.6, 5.4), poly([[9, 9.4], [15, 13], [18.4, 17], [18.4, 20.4], [9, 20]], 0.4)), 'pearl', { bevel: 3.4, lift: 0.12 })
  .stamp(6, 12, [' ### ', '#   #', '# # #', ' ## #', '   # '], { '#': 'venom2' })
  .fill(oval(18, 17.8, 1.7, 3.4), 'coral', { bevel: 1.2, lift: 0.1 })

export const treasure = { amber, echoes, 'amber-large': amberLarge, 'echoes-large': echoesLarge }
