import { box, curve, cut, disc, join, oval, poly, scale, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(24)
const large = () => new Sketch(48)

// The crown and one side of a bell, the rest stayed below
const bellBody = join(
  within(curve([[24, 14, 8], [24, 22, 10.6], [24, 30, 12.6], [24, 36, 15.4]], 10), box(0, 0, 48, 36)),
  box(8.4, 34, 39.6, 40.4, 2.4),
)
const bellBreak = poly([[28, 47], [25.6, 40], [30, 36.4], [27.4, 31], [33, 28.4], [31.4, 23], [36.4, 20], [48, 20], [48, 47]])
const bellShape = cut(bellBody, bellBreak)
const bell = (): Sketch => large()
  .fill(cut(disc(24, 6.4, 4.6), disc(24, 6.4, 1.9)), 'bronze', { bevel: 2.4, lift: 0.06 })
  .fill(cut(oval(24, 22, 9, 18), join(box(0, 0, 48, 24), poly([[8, 24], [24, 24], [24, 44], [8, 44]]))), 'night', { flat: 0 })
  .fill(bellShape, 'bronze', { bevel: 9, lift: 0.06 })
  .fill(within(bellShape, box(0, 34, 48, 41)), 'brass', { bevel: 3, lift: 0.1 })
  .fill(within(bellShape, box(0, 17, 48, 19.6)), 'brass', { flat: 4, seam: false })
  .fill(within(bellShape, box(0, 19.6, 48, 20.6)), 'bronze', { flat: 1, seam: false })
  .stamp(16, 24, ['   #   ', '  # #  ', ' # # # ', '  # #  ', '   #   '], { '#': 'spark4' })
  .stamp(18, 9, ['  ##', ' #  ', '#   ', '#   '], { '#': 'cream5' })
  .fill(star(38.4, 25.4, 4, 5.4, 1.4), 'lumen', { flat: 5 })
  .stamp(32, 40, ['#'], { '#': 'bronze4' }).stamp(35, 37, ['##', '##'], { '#': 'bronze3' })
const bellSmall = () => small()
  .fill(cut(disc(12, 3.4, 2.6), disc(12, 3.4, 0.9)), 'bronze', { bevel: 1.6, lift: 0.08 })
  .fill(scale(bellShape, 0.5), 'bronze', { bevel: 4.4, lift: 0.08 })
  .fill(within(scale(bellShape, 0.5), box(0, 17, 24, 20.4)), 'brass', { bevel: 1.8, lift: 0.12 })
  .fill(within(scale(bellShape, 0.5), box(0, 9, 24, 10)), 'brass', { flat: 4, seam: false })
  .stamp(9, 5, [' #', '# '], { '#': 'cream5' })
  .fill(star(19.4, 13, 4, 3.2, 0.9), 'lumen', { flat: 5 })

// Cord on a spool, white because it was never lit
const wick = () => {
  const sketch = large()
    .fill(curve([[31, 17, 1.7], [36, 12, 1.7], [33, 7.6, 1.6], [37.6, 3.6, 1]]), 'cream', { bevel: 1.8, lift: 0.14 })
    .fill(box(13, 13, 35, 37, 3), 'cream', { bevel: 8, lift: 0.12 })
  for (let y = 9; y < 40; y += 4) sketch.fill(stroke([[12, y + 4, 0.5], [36, y, 0.5]]), 'cream', { flat: 1, seam: false, clip: box(13, 15, 35, 36) })
  return sketch
    .fill(box(8.6, 8, 39.4, 15, 2.4), 'wood', { bevel: 3, lift: 0.06 })
    .fill(box(8.6, 35, 39.4, 42.6, 2.4), 'wood', { bevel: 3, lift: 0.02 })
    .fill(oval(24, 9.4, 4, 1.3), 'night', { flat: 0, seam: false })
    .fill(box(12.4, 22, 35.6, 26.4, 0.6), 'crimson', { bevel: 5, lift: 0.1 })
    .fill(join(disc(24, 24.2, 3.4)), 'brass', { bevel: 2.8, lift: 0.1 })
    .fill(star(38, 3.8, 4, 4.4, 1.3), 'lumen', { flat: 5 })
    .stamp(6, 18, [' # ', '###', ' # '], { '#': 'lumen4' })
}
const wickSmall = () => small()
  .fill(curve([[16, 7, 1], [18, 4.6, 1], [17.4, 2.8, 0.8]]), 'cream', { bevel: 1.2, lift: 0.14 })
  .fill(box(6.4, 7, 17.6, 18, 1.4), 'cream', { bevel: 4, lift: 0.12 })
  .stamp(6, 8, ['        ###', '    ####   ', '####       ', '        ###', '    ####   ', '####    ###', '    ####   ', '####       '], { '#': 'cream1' })
  .fill(box(4, 4.6, 20, 8.4, 1.2), 'wood', { bevel: 1.8, lift: 0.08 })
  .fill(box(4, 17, 20, 21, 1.2), 'wood', { bevel: 1.8, lift: 0.04 })
  .fill(box(6, 11, 18, 13.6, 0.4), 'crimson', { bevel: 2.4, lift: 0.1 })
  .fill(star(18, 2.6, 4, 2.6, 0.9), 'lumen', { flat: 5 })

// Glass that never quite went cold
const glassShape = poly([[21, 4.4], [31.4, 8], [39.6, 19], [41, 31], [32, 41.6], [18, 43], [8, 34], [6.6, 21], [12, 10]], 1)
const glass = () => large()
  .fill(glassShape, 'gale', { bevel: 9, lift: 0.04 })
  .fill(poly([[21, 13], [30, 16.4], [34, 26], [29, 35], [18.6, 35.4], [13.4, 27], [14, 18]], 0.6), 'ember', { bevel: 8, lift: 0.1, seam: false })
  .fill(oval(24, 25.4, 6, 6.4), 'spark', { bevel: 5, lift: 0.18, seam: false })
  .fill(oval(23.4, 24.6, 2.4, 2.8), 'lumen', { flat: 5, seam: false })
  .fill(poly([[21, 4.4], [12, 10], [6.6, 21], [13.4, 19], [20.4, 12.4]]), 'gale', { flat: 4, seam: false })
  .fill(poly([[31.4, 8], [39.6, 19], [34, 25], [29.4, 15.4]]), 'gale', { flat: 3, seam: false })
  .fill(poly([[18, 43], [32, 41.6], [28.6, 35.4], [19, 35.6]]), 'gale', { flat: 1, seam: false })
  .stamp(12, 12, ['    ##', '  ##  ', ' ##   ', '##    ', '#     '], { '#': 'frost5' })
  .stamp(33, 33, ['  #', ' # ', '#  '], { '#': 'frost4' })
const glassSmall = () => small()
  .fill(scale(glassShape, 0.5), 'gale', { bevel: 5, lift: 0.06 })
  .fill(oval(12, 12.8, 5.2, 5.6), 'ember', { bevel: 4, lift: 0.14, seam: false })
  .fill(oval(12, 12.8, 2.6, 2.8), 'spark', { flat: 5, seam: false })
  .stamp(6, 6, ['  ##', ' #  ', '#   '], { '#': 'frost5' })

// Cut from sheet copper, green where the salt got in
const split = (x: number, y: number, dx: number, dy: number): Shape => poly([[x - 0.4, y - 0.4], [x + dx, y + dy - 1.6], [x + dx + 1.6, y + dy + 1.4]])
const vane: Shape = cut(
  curve([[42, 3.6, 0.6], [38.6, 9.4, 5], [32, 17.4, 8], [24.6, 25.4, 7.6], [18, 32.6, 3.4]], 10),
  split(27.6, 19.4, -7.4, -4), split(22.4, 25.4, -8, -1), split(33, 21, 3, 8.4), split(26.4, 28, 2, 7), split(35.4, 11.4, -6.4, -6),
)
const under = poly([[44, 1], [48, 14], [34, 34], [18, 42], [14, 38], [28, 21]])
const feather = () => large()
  .fill(vane, 'bronze', { bevel: 6, lift: 0.08 })
  .fill(within(vane, under), 'bronze', { bevel: 6, lift: -0.18, seam: false })
  .fill(join(stroke([[24, 25, 0.6], [18.6, 21.4, 0.6]]), stroke([[29, 19, 0.6], [25.4, 14, 0.6]]), stroke([[35, 13, 0.6], [32.4, 8, 0.6]]), stroke([[29.6, 22.4, 0.6], [31.4, 27.4, 0.6]]), stroke([[35.4, 15.4, 0.6], [39, 18.4, 0.6]])), 'bronze', { flat: 0, inside: true, seam: false })
  .fill(curve([[41, 5, 0.8], [30, 19, 1.3], [16, 35, 1.7], [6, 44, 1.4]]), 'brass', { bevel: 1.8, lift: 0.14 })
  .stamp(21, 21, [' ##', '###', '## '], { '#': 'gale3' })
  .stamp(33, 24, ['###', '## '], { '#': 'gale2' })
  .stamp(29, 11, ['  #', ' ##', '## '], { '#': 'cream5' })
  .fill(disc(10.4, 40, 3.2), 'brass', { bevel: 2.6, lift: 0.12 })
  .fill(disc(10.4, 40, 1), 'night', { flat: 0, seam: false })
const featherSmall = () => small()
  .fill(cut(curve([[21, 2, 0.4], [18.8, 5.4, 2.6], [15, 10, 3.6], [11, 14.4, 3], [8.6, 16.8, 1.4]]), poly([[12, 10.4], [7.4, 9.4], [8.4, 7]]), poly([[14.6, 12.4], [16, 18], [18.4, 16]])), 'bronze', { bevel: 3, lift: 0.12 })
  .fill(curve([[20.4, 2.6, 0.5], [14, 10.4, 0.8], [7, 18, 0.9], [2.8, 21.8, 0.8]]), 'brass', { bevel: 1.2, lift: 0.16 })
  .stamp(10, 11, ['##', '# '], { '#': 'gale3' })
  .stamp(14, 5, [' #', '# '], { '#': 'cream5' })

// It fell half way and stopped
const dropShape = curve([[24, 2.6, 0.4], [24, 9, 2.4], [24, 17, 6.6], [24, 25.4, 11]], 12)
const ripple = (inside: boolean): Shape => within(cut(oval(24, 41.4, 17, 4.6), oval(24, 41, 13.6, 2.8)), inside ? box(0, 41, 48, 48) : box(0, 0, 48, 41))
const drop = () => large()
  .fill(ripple(false), 'tide', { bevel: 1.6, lift: 0.1 })
  .fill(ripple(true), 'tide', { bevel: 1.6, lift: 0.2, seam: false })
  .fill(oval(24, 41.2, 6, 1.4), 'tide', { flat: 1 })
  .fill(dropShape, 'tide', { bevel: 10, lift: 0.02 })
  .fill(within(dropShape, disc(25.4, 26.4, 8.4)), 'night', { bevel: 8, lift: 0.1, seam: false })
  .fill(star(25, 25, 4, 6, 1.5), 'lumen', { flat: 5, seam: false })
  .stamp(20, 30, ['#'], { '#': 'frost5' }).stamp(30, 21, ['#'], { '#': 'frost5' }).stamp(30, 30, ['#'], { '#': 'frost4' })
  .stamp(15, 15, ['     #', '    ##', '   ## ', '  ##  ', ' ##   ', ' ##   ', '##    ', '#     ', '      ', '#     '], { '#': 'frost5' })
const dropSmall = () => small()
  .fill(cut(oval(12, 20.6, 8.6, 2.6), oval(12, 20.4, 6.4, 1.2)), 'tide', { bevel: 1.2, lift: 0.14 })
  .fill(scale(dropShape, 0.52), 'tide', { bevel: 5, lift: 0.06 })
  .fill(disc(13, 13.6, 3.8), 'night', { bevel: 4, lift: 0.1, seam: false })
  .fill(star(13, 13, 4, 3, 0.9), 'lumen', { flat: 5, seam: false })
  .stamp(8, 7, ['  #', ' # ', ' # ', '#  ', '#  '], { '#': 'frost5' })

export const keepsake = {
  bell: bellSmall, wick: wickSmall, glass: glassSmall, feather: featherSmall, drop: dropSmall,
  'bell-large': bell, 'wick-large': wick, 'glass-large': glass, 'feather-large': feather, 'drop-large': drop,
}
