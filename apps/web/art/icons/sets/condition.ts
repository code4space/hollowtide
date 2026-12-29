import type { Hue } from '../kit/palette.ts'
import { box, curve, cut, disc, join, oval, poly, star, stroke, within } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(16)

const burn = () => small()
  .fill(join(curve([[8, 10.4, 4.4], [7.4, 6.4, 2.8], [9, 3.4, 1.4], [8.4, 1.4, 0.4]]), curve([[4.4, 9.4, 1.6], [3.2, 6, 0.4]]), curve([[11.6, 9.4, 1.6], [12.8, 5.6, 0.4]])), 'ember', { bevel: 3.4 })
  .fill(curve([[8, 11.8, 2.4], [8.2, 8.4, 1]]), 'spark', { bevel: 2.4, seam: false, lift: 0.1 })

const poison = () => small().stamp(2, 2, [
  '  aabbbb  ',
  ' aabbbbcc ',
  'aabbbbbbcc',
  'ab##bb##cc',
  'ab##bb##cd',
  'bbbb##bccd',
  ' bbbbbbcd ',
  '  bcbcbc  ',
  '  b#b#c#  ',
  '  b b c   ',
], { a: 'venom5', b: 'venom4', c: 'venom3', d: 'venom2', '#': 'venom-' })

const chill = () => small().fill(join(
  stroke([[8, 1.6, 0.8], [8, 14.4, 0.8]]), stroke([[2, 5, 0.8], [14, 11, 0.8]]), stroke([[2, 11, 0.8], [14, 5, 0.8]]),
  stroke([[5.6, 2.6, 0.6], [8, 5, 0.6], [10.4, 2.6, 0.6]]), stroke([[5.6, 13.4, 0.6], [8, 11, 0.6], [10.4, 13.4, 0.6]]),
), 'frost', { bevel: 1.4, lift: 0.14 })

const shock = () => small().fill(poly([[7.4, 1.2], [12.6, 1.2], [9.8, 6], [13.4, 6], [5.2, 14.8], [7, 9.4], [2.8, 9.4]], 0.1), 'spark', { bevel: 2.2 })

const sleep = () => small().stamp(1, 1, [
  '       #### ',
  '         #  ',
  '        #   ',
  '       #### ',
  'aaaaaaa     ',
  'aaaaaaa     ',
  '    bb      ',
  '   bb       ',
  '  bb        ',
  ' bb         ',
  'bbbbbbb     ',
  'ccccccc     ',
], { a: 'frost5', b: 'frost4', c: 'frost2', '#': 'pearl5' })

const sword = (hue: Hue, grip: Hue) => small().stamp(1, 1, [
  '   a   ',
  '  aab  ',
  '  aab  ',
  '  aab  ',
  '  aab  ',
  '  aab  ',
  '  aab  ',
  '  aab  ',
  'gGGGGGg',
  'ggggggg',
  '   h   ',
  '   h   ',
  '  GGg  ',
], { a: `${hue}5`, b: `${hue}3`, G: `${grip}4`, g: `${grip}2`, h: 'wood2' })

const shield = (hue: Hue, rim: Hue) => small()
  .fill(poly([[1.2, 2.4], [9.8, 2.4], [9.8, 9], [5.5, 14.4], [1.2, 9]], 0.2), rim, { bevel: 1.4 })
  .fill(poly([[2.8, 4], [8.2, 4], [8.2, 8.6], [5.5, 12.2], [2.8, 8.6]], 0.1), hue, { flat: 2, seam: false })
  .fill(poly([[2.8, 4], [5.5, 4], [5.5, 12.2], [2.8, 8.6]], 0.1), hue, { flat: 4, seam: false })

const boot = (hue: Hue, trim: Hue) => small().stamp(1, 2, [
  '   GGGGGG',
  '   GGGGGG',
  '    aaab ',
  '    aaab ',
  '    aaab ',
  '   aaaab ',
  ' aaaaabb ',
  'aaaaabbb ',
  'aaaabbbb ',
  'sssssssss',
  'sssssssss',
], { G: `${trim}4`, a: `${hue}4`, b: `${hue}2`, s: 'wood3' })

// Arrow sits on the free side
const trend = (glyph: Sketch, up: boolean) => {
  const arrow = small().fill(poly([[12, 1.4], [15.2, 5.6], [13.4, 5.6], [13.4, 9.4], [10.6, 9.4], [10.6, 5.6], [8.8, 5.6]]), up ? 'bloom' : 'crimson', { flat: 4 })
  const placed = up ? arrow : small().fill(poly([[12, 14.6], [15.2, 10.4], [13.4, 10.4], [13.4, 6.6], [10.6, 6.6], [10.6, 10.4], [8.8, 10.4]]), 'crimson', { flat: 4 })
  return glyph.tidy().outline().paste(placed.outline())
}
const atkUp = () => trend(sword('steel', 'brass'), true)
const atkDown = () => trend(sword('slate', 'slate'), false)
const defUp = () => trend(shield('tide', 'steel'), true)
const defDown = () => trend(shield('slate', 'slate'), false)
const spdUp = () => trend(boot('gale', 'brass'), true)
const spdDown = () => trend(boot('slate', 'slate'), false)

const regen = () => small()
  .fill(join(disc(5, 5.8, 3.7), disc(11, 5.8, 3.7), poly([[1.9, 7.8], [8, 6], [14.1, 7.8], [8, 14.4]], 0.2)), 'bloom', { bevel: 4 })
  .stamp(5, 5, ['  ##  ', '  ##  ', '######', '######', '  ##  ', '  ##  '].map((row) => row), { '#': 'lumen5' })

const thorns = () => small()
  .fill(poly([[2, 4], [8, 9], [4.4, 12.4]]), 'coral', { flat: 4 })
  .fill(poly([[6.6, 1], [11.6, 6], [8, 9]]), 'coral', { flat: 4 })
  .fill(poly([[12, 14.6], [5, 12], [8.6, 8.4]]), 'coral', { flat: 3 })
  .fill(poly([[15, 10], [8.6, 8.6], [12, 5]]), 'coral', { flat: 3 })
  .fill(curve([[2.4, 13.6, 1.2], [6.4, 10.2, 1.4], [9.6, 6.6, 1.4], [13.4, 2.4, 1.1]]), 'bloom', { bevel: 1.8 })

const cinders = () => small().stamp(1, 1, [
  '     s        ',
  '           s  ',
  '  s     e     ',
  '              ',
  '   e       e  ',
  '              ',
  '     nnnn     ',
  '   nnnmnnnn   ',
  '  nmnnnennnnn ',
  ' nmnneseennnn ',
  ' nnnessesenen ',
  ' nneessssesen ',
  ' eessssssseee ',
], { n: 'night2', m: 'slate4', e: 'ember4', s: 'spark4' })

const staticIcon = () => small()
  .fill(stroke([[1.6, 6.5, 0.9], [4.5, 3, 0.9], [7.5, 6.5, 0.9], [10.5, 3, 0.9], [14, 6.5, 0.9]]), 'spark', { bevel: 1, lift: 0.12 })
  .fill(stroke([[1.6, 13, 0.9], [4.5, 9.5, 0.9], [7.5, 13, 0.9], [10.5, 9.5, 0.9], [14, 13, 0.9]]), 'frost', { bevel: 1, lift: 0.12 })

const cloak = () => small()
  .fill(join(disc(8, 6.4, 5), poly([[3.6, 7], [12.4, 7], [14.2, 14], [1.8, 14]], 0.2), poly([[5, 3.6], [9.4, 1], [11, 4]], 0.2)), 'gloom', { bevel: 3.4, lift: 0.08 })
  .fill(disc(8, 7.6, 3), 'night', { flat: 0, seam: false })
  .stamp(6, 7, ['e  e', 'e  e'], { e: 'lumen5' })

const marked = () => small()
  .fill(join(box(7, 1, 9, 5), box(7, 11, 9, 15), box(1, 7, 5, 9), box(11, 7, 15, 9)), 'crimson', { flat: 4 })
  .fill(disc(8, 8, 5.2), 'crimson', { bevel: 1.6, lift: 0.1 })
  .fill(disc(8, 8, 3.6), 'cream', { flat: 5, seam: false })
  .fill(disc(8, 8, 1.6), 'crimson', { flat: 3, seam: false })

const charged = () => small()
  .fill(join(star(8, 8, 4, 7, 2.8), star(8, 8, 4, 5.8, 2.8, -45)), 'ember', { bevel: 3, lift: 0.1 })
  .fill(star(8, 8, 4, 5, 2.4), 'spark', { flat: 4, seam: false })
  .fill(box(7, 7, 9, 9), 'lumen', { flat: 5, seam: false })

const taunting = () => small()
  .fill(join(box(1.2, 1.6, 14.8, 11, 2.4), poly([[3.6, 10], [8.4, 10], [3.8, 14.8]])), 'cream', { bevel: 2, lift: 0.12 })
  .stamp(7, 3, ['##', '##', '##', '##', '  ', '##'], { '#': 'crimson3' })

const anchored = () => small()
  .fill(cut(disc(8, 3.4, 2.4), disc(8, 3.4, 0.8)), 'steel', { bevel: 1.4, lift: 0.1 })
  .fill(curve([[1.8, 8.6, 0.4], [3.2, 11.8, 1.2], [8, 13.6, 1.4], [12.8, 11.8, 1.2], [14.2, 8.6, 0.4]]), 'steel', { bevel: 1.6, lift: 0.1 })
  .fill(box(7, 5, 9, 14), 'steel', { flat: 4, seam: false })
  .fill(box(4, 6, 12, 8), 'steel', { flat: 4 })

const broken = () => small()
  .fill(poly([[1.8, 1.6], [14.2, 1.6], [14.2, 8.6], [8, 14.8], [1.8, 8.6]], 0.2), 'steel', { bevel: 2.4, lift: 0.04 })
  .stamp(5, 0, ['   ~~', '   ##', '  ## ', '  #  ', ' ##  ', ' ####', '   ##', '  ## ', '  #  ', ' ##  ', ' #   ', ' ##  ', '  #  ', '  #  ', '  ~  '], { '#': 'crimson4' })

const toxin = () => small()
  .fill(join(box(1.4, 1.4, 14.6, 6, 1), curve([[3.6, 5, 1.9], [3.6, 11.4, 1.5]]), curve([[8.2, 5, 2], [8.2, 8.4, 1.6]]), curve([[12.4, 5, 1.8], [12.4, 13.2, 1.4]])), 'venom', { bevel: 2.6, lift: 0.1 })
  .fill(oval(8.2, 13, 1.4, 1.7), 'venom', { bevel: 1.6, lift: 0.14 })
  .stamp(3, 3, ['##  #'], { '#': 'venom5' })

const glare = () => small()
  .fill(join(star(8, 8, 4, 7.6, 3), star(8, 8, 4, 6.4, 3, -45)), 'spark', { bevel: 2.4, lift: 0.1 })
  .fill(oval(8, 8, 4.2, 3), 'cream', { flat: 5 })
  .fill(oval(8, 8, 1.1, 2.6), 'night', { flat: 0, seam: false })

const evasion = () => small()
  .fill(curve([[13.6, 2.6, 1.3], [9, 3.4, 1.9], [4.6, 7, 1.5], [2, 11.4, 0.4]]), 'gale', { bevel: 2, lift: 0.14 })
  .fill(curve([[14, 6.4, 1.1], [10, 7.4, 1.6], [6.4, 10.4, 1.2], [4.6, 13.4, 0.4]]), 'gale', { bevel: 1.8, lift: 0.06 })
  .fill(curve([[14.2, 9.8, 0.9], [11.4, 10.8, 1.3], [9, 13.4, 0.6]]), 'gale', { bevel: 1.6, lift: 0 })

const guarded = () => small()
  .fill(poly([[1.6, 2.6], [8, 1], [14.4, 2.6], [13.8, 9.4], [8, 15], [2.2, 9.4]], 0.2), 'brass', { bevel: 1.8, lift: 0.06 })
  .fill(poly([[4, 4.8], [8, 3.8], [12, 4.8], [11.6, 8.8], [8, 12.2], [4.4, 8.8]]), 'tide', { bevel: 2.4, lift: 0.1 })
  .stamp(7, 5, ['##', '##', '##', '##', '##'], { '#': 'frost5' })
  .stamp(5, 7, ['######'], { '#': 'frost5' })

const mirror = () => small()
  .fill(box(6.8, 11, 9.2, 15, 0.4), 'brass', { bevel: 1.2, lift: -0.1 })
  .fill(oval(8, 6.4, 5.4, 6), 'brass', { bevel: 1.6, lift: 0.08 })
  .fill(oval(8, 6.4, 3.6, 4.2), 'frost', { flat: 2, seam: false })
  .stamp(5, 3, ['   ##', '  ###', ' ### ', '### #', '## ##', '  ## ', ' ##  '], { '#': 'frost5' })

const counter = () => small().stamp(1, 1, [
  '   ##         ',
  '  ###         ',
  ' ##########   ',
  '############  ',
  ' ooooooo#####o',
  '  ooo    o###o',
  '   oo     ###o',
  '          ###o',
  '   ##    ####o',
  '  ##########oo',
  '  #########oo ',
  '  oooooooooo  ',
], { '#': 'crimson4', o: 'crimson1' })
  .stamp(3, 11, [' s', 'ss', 's '], { s: 'steel5' })

const seeded = () => small()
  .fill(curve([[8, 11, 0.8], [8.2, 6, 0.8]]), 'bloom', { flat: 2 })
  .fill(curve([[7.8, 6.6, 0.6], [5, 5, 1.9], [1.8, 2.4, 0.4]]), 'bloom', { bevel: 2.2, lift: 0.1 })
  .fill(curve([[8.4, 6, 0.6], [11, 4.2, 1.9], [14.2, 1.6, 0.4]]), 'bloom', { bevel: 2.2, lift: 0.18 })
  .fill(oval(8, 11.8, 4.2, 3), 'wood', { bevel: 2.6, lift: 0.08 })
  .stamp(6, 10, ['##'], { '#': 'wood5' })

const fuse = () => small()
  .fill(disc(6.8, 9.4, 5.4), 'slate', { bevel: 4, lift: -0.2 })
  .fill(box(8.6, 3.4, 11.4, 6.2, 0.4), 'slate', { bevel: 1.4 })
  .fill(curve([[10.4, 4, 0.7], [12, 2.6, 0.7], [13, 3.2, 0.6]]), 'cream', { flat: 3, seam: false })
  .fill(star(13.2, 3, 4, 2.7, 1.1), 'spark', { flat: 5 })
  .stamp(4, 6, ['##', '# '], { '#': 'pearl5' })

const muffled = () => small()
  .fill(join(box(1.2, 1.6, 14.8, 10.6, 2.4), poly([[9, 10], [13, 10], [12.6, 14.4]])), 'cream', { bevel: 2, lift: 0.1 })
  .fill(join(stroke([[5, 3.8, 1], [11, 8.6, 1]]), stroke([[11, 3.8, 1], [5, 8.6, 1]])), 'crimson', { flat: 3, seam: false })

const heart = join(disc(5, 5.8, 3.7), disc(11, 5.8, 3.7), poly([[1.9, 7.8], [8, 6], [14.1, 7.8], [8, 14.4]], 0.2))
const withered = () => small()
  .fill(heart, 'slate', { bevel: 4, lift: -0.08 })
  .fill(heart, 'crimson', { bevel: 4, clip: box(0, 0, 8, 16), seam: false })
  .stamp(6, 2, ['  # ', ' ## ', ' #  ', ' ## ', '  # ', '  # ', ' #  ', ' ## ', '  # ', ' #  ', ' #  '], { '#': 'night0' })

const linked = () => small()
  .fill(cut(oval(5.4, 8, 4.8, 3.8), oval(5.4, 8, 2.6, 1.6)), 'steel', { bevel: 1.6, lift: 0.1 })
  .fill(cut(oval(10.6, 8, 4.8, 3.8), oval(10.6, 8, 2.6, 1.6)), 'brass', { bevel: 1.6, lift: 0.1 })
  .fill(within(cut(oval(5.4, 8, 4.8, 3.8), oval(5.4, 8, 2.6, 1.6)), box(6, 8.4, 11, 13)), 'steel', { bevel: 1.6, lift: 0.1 })

const hidden = () => small()
  .fill(within(disc(8, 14, 9.4), disc(8, 2, 9.4)), 'cream', { bevel: 2, lift: 0.14 })
  .fill(disc(8, 8, 2.9), 'gloom', { bevel: 2, lift: 0.1 })
  .fill(disc(8, 8, 1.2), 'night', { flat: 0, seam: false })
  .stamp(2, 2, ['#           ', ' #          ', '  #         ', '   #        ', '    #       ', '     #      ', '      #     ', '       #    ', '        #   ', '         #  ', '          # ', '           #'], { '#': 'crimson3' })
  .stamp(3, 2, ['#          ', ' #         ', '  #        ', '   #       ', '    #      ', '     #     ', '      #    ', '       #   ', '        #  ', '         # ', '          #'], { '#': 'crimson4' })

const covered = () => small()
  .fill(box(7.4, 6, 8.8, 13.4), 'wood', { flat: 3 })
  .fill(curve([[8, 13, 0.7], [6.8, 14.2, 0.7], [5.4, 13, 0.6]]), 'wood', { flat: 3, seam: false })
  .fill(cut(disc(8, 8.2, 7.2), box(0, 8.2, 16, 16), disc(3.2, 9, 1.8), disc(8, 9, 1.8), disc(12.8, 9, 1.8)), 'coral', { bevel: 4 })
  .fill(within(oval(8, 8.4, 2.6, 7.4), box(0, 0, 16, 7.4)), 'cream', { flat: 4, seam: false })

const extraTurn = () => small()
  .fill(cut(disc(7.4, 8.6, 6.4), disc(7.4, 8.6, 3.8), poly([[7.4, 8.6], [16, 2], [16, 9.4]])), 'spark', { bevel: 1.4, lift: 0.1 })
  .fill(poly([[9.6, 1], [15, 3.6], [10.4, 7.6]], 0.2), 'spark', { flat: 4 })
  .fill(join(box(6.5, 6, 8.3, 11.2), box(4.8, 7.7, 10, 9.5)), 'bloom', { flat: 4, seam: false })

const heartAt = (x: number, y: number, size: number) => join(
  disc(x - 1.5 * size, y, 1.9 * size), disc(x + 1.5 * size, y, 1.9 * size), poly([[x - 3.1 * size, y + size], [x, y], [x + 3.1 * size, y + size], [x, y + 4.4 * size]], 0.1),
)
const heartstring = () => small()
  .fill(stroke([[4.4, 7, 0.7], [6, 13.4, 0.7], [9, 12.6, 0.7], [11.4, 9, 0.7]]), 'brass', { flat: 4 })
  .fill(heartAt(4.2, 3.8, 1), 'coral', { bevel: 2, lift: 0.12 })
  .fill(heartAt(11.4, 6, 1), 'crimson', { bevel: 2, lift: 0.12 })

const smitten = () => small()
  .fill(stroke([[2.4, 12.8, 0.7], [13.4, 3.6, 0.7]]), 'cream', { flat: 4 })
  .fill(heartAt(7.8, 5.2, 1.6), 'coral', { bevel: 3.4, lift: 0.12 })
  .fill(poly([[15.6, 1], [14.4, 6.6], [10, 2.6]]), 'spark', { flat: 4 })
  .fill(poly([[0.6, 11.4], [3, 10.6], [4.8, 12.8], [3.6, 15.2]], 0.1), 'frost', { flat: 4 })

const threads = () => small()
  .fill(join(box(2.6, 1.4, 11, 4, 0.6), box(2.6, 12, 11, 14.6, 0.6)), 'wood', { bevel: 1.4, lift: 0.08 })
  .fill(box(3.8, 4, 9.8, 12), 'spark', { flat: 4 })
  .stamp(4, 5, ['######', '      ', '######', '      ', '######'], { '#': 'spark2' })
  .fill(stroke([[9.6, 10.6, 0.6], [12.4, 12.6, 0.6], [14.2, 9.4, 0.6], [12.8, 5.4, 0.6], [14.4, 2, 0.6]]), 'lumen', { flat: 4 })

const glass = () => small()
  .fill(box(1.8, 12, 14.2, 15, 0.6), 'wood', { bevel: 1.4, lift: 0.06 })
  .fill(join(disc(8, 7, 5.8), box(2.2, 7, 13.8, 12.4)), 'frost', { flat: 4 })
  .fill(join(disc(8, 7, 4.4), box(3.6, 7, 12.4, 12.4)), 'frost', { flat: 2, seam: false })
  .fill(poly([[8, 5], [11, 11.6], [5, 11.6]], 0.1), 'bloom', { flat: 4, seam: false })
  .stamp(4, 4, ['##   #', '#     ', '      ', ' #   #'], { '#': 'pearl5' })

const rolling = () => small()
  .fill(disc(9, 8, 5.8), 'slate', { bevel: 2.6, lift: 0.1 })
  .fill(stroke([[9, 8, 0.7], [10.8, 7, 0.7], [10.4, 10.4, 0.7], [7, 10.4, 0.7], [6, 6.4, 0.7], [9.6, 4.4, 0.7]]), 'ember', { flat: 4, seam: false })
  .fill(join(box(0.8, 4, 3, 5.4), box(0, 7.4, 2.4, 8.8), box(0.8, 10.8, 3, 12.2)), 'gale', { flat: 4 })

const echoes = () => small()
  .fill(disc(8, 8, 7), 'gloom', { bevel: 3, lift: 0.04 })
  .fill(cut(disc(8, 8, 5.6), disc(8, 8, 4.2)), 'gale', { flat: 4, seam: false })
  .fill(disc(8, 8, 2.6), 'lumen', { flat: 4, seam: false })
  .fill(disc(8, 8, 1.1), 'gloom', { flat: 1, seam: false })

const lit = () => small()
  .fill(poly([[4.6, 9], [11.4, 9], [11.4, 15], [4.6, 15]], 0.1), 'crimson', { bevel: 2, lift: 0.08 })
  .fill(box(4.6, 11, 11.4, 12.8), 'cream', { flat: 4, seam: false })
  .fill(stroke([[8, 9, 0.6], [8.6, 6.8, 0.6], [10, 5.8, 0.6]]), 'wood', { flat: 3 })
  .fill(star(10.8, 4.4, 4, 4.4, 1.5), 'spark', { flat: 4 })
  .fill(box(10, 3.6, 11.6, 5.2), 'lumen', { flat: 5, seam: false })

const storm = () => small()
  .fill(join(disc(5, 5.6, 3.2), disc(10.2, 4.6, 3.8), box(1.6, 5, 14.6, 9, 1.8)), 'slate', { bevel: 3, lift: 0.06 })
  .fill(poly([[8, 7.6], [11.6, 7.6], [9.8, 10.4], [12, 10.4], [6.4, 15.4], [7.6, 11.8], [5.2, 11.8]]), 'spark', { flat: 4 })

const tipped = () => small()
  .fill(curve([[1, 13.6, 0.7], [5, 12.6, 0.9], [9, 13.8, 0.9], [15, 12.8, 0.7]]), 'tide', { flat: 4 })
  .fill(poly([[1.6, 5], [6.4, 3], [9.4, 10], [4.6, 12.4]], 1.4), 'crimson', { bevel: 2.2, lift: 0.1 })
  .fill(poly([[4.2, 4], [5.8, 3.2], [8.8, 10.4], [7, 11.2]], 0.1), 'cream', { flat: 5, seam: false })
  .fill(stroke([[8, 6.4, 0.7], [13.4, 4.2, 0.7]]), 'steel', { flat: 4 })
  .fill(disc(13.4, 4.2, 1.7), 'spark', { bevel: 1.4, lift: 0.14 })

// The captain's red, right behind the blade
const pressed = () => small()
  .fill(poly([[5.4, 3], [15, 5.4], [10.6, 7.8], [14, 12], [5.4, 11]], 0.2), 'crimson', { bevel: 2.2, lift: 0.1 })
  .stamp(2, 0, [' a ', 'aab', 'aab', 'aab', 'aab', 'aab', 'aab', 'aab', 'aab', 'aab', 'ggg', ' h ', ' h '], { a: 'steel5', b: 'steel3', g: 'spark4', h: 'wood3' })

const braced = () => small()
  .fill(join(box(0.8, 3.4, 6, 11.4, 0.8), box(10, 3.4, 15.2, 11.4, 0.8)), 'slate', { bevel: 1.8, lift: 0.1 })
  .fill(poly([[3.6, 1.6], [12.4, 1.6], [12.4, 10], [8, 14.8], [3.6, 10]], 0.2), 'crimson', { bevel: 1.6, lift: 0.08 })
  .fill(box(4.4, 5.6, 11.6, 8), 'lumen', { flat: 5, seam: false })

// Round the middle, and no way out
const held = () => small()
  .fill(join(disc(8, 5, 3), box(4.6, 7, 11.4, 14.6, 1.6)), 'cream', { bevel: 2, lift: 0.04 })
  .fill(curve([[14.6, 15, 1.9], [13.4, 10.6, 1.8], [8, 11.8, 1.7], [2.6, 10, 1.5], [4.6, 7.4, 1.2], [9, 8, 1]]), 'gloom', { bevel: 1.8, lift: 0.12 })

// A slice, and the way it went
const rise = () => small()
  .fill(join(oval(8, 5, 6.8, 3.8), box(2.6, 5, 13.4, 14.8, 0.8)), 'wood', { bevel: 1.6, lift: 0.14 })
  .fill(join(oval(8, 5.4, 5, 2.4), box(4.2, 5.4, 11.8, 13.2, 0.4)), 'cream', { flat: 5, seam: false })
  .stamp(5, 5, ['  ##  ', ' #### ', '######', '  ##  ', '  ##  ', '  ##  '], { '#': 'ember3' })

const clover = () => small()
  .fill(curve([[8, 8, 0.7], [8.6, 11.6, 0.8], [11.4, 14.8, 0.8]]), 'bloom', { flat: 2 })
  .fill(join(disc(4.9, 4.1, 2.9), disc(11.1, 4.1, 2.9), disc(4.9, 9.3, 2.9), disc(11.1, 9.3, 2.9), disc(8, 6.7, 2)), 'bloom', { bevel: 2, lift: 0.14 })
  .fill(join(stroke([[5.4, 4.6, 0.5], [10.6, 8.8, 0.5]]), stroke([[10.6, 4.6, 0.5], [5.4, 8.8, 0.5]])), 'bloom', { flat: 2, seam: false })

// Seen from the side, with somebody's head on the pillow
const tucked = () => small()
  .fill(join(box(0.8, 2.6, 2.8, 14.8, 0.4), box(13.4, 7.4, 15.2, 14.8, 0.4), box(1, 11.4, 15, 13.2)), 'wood', { bevel: 1.2, lift: 0.08 })
  .fill(box(2.8, 7.4, 7.4, 11.4, 1.2), 'pearl', { bevel: 1.4, lift: 0.1 })
  .fill(disc(6, 6.4, 2.3), 'cream', { bevel: 1.8 })
  .fill(poly([[6.2, 8.6], [8.6, 5.6], [13.6, 6.8], [13.6, 12], [6.2, 12]], 0.6), 'tide', { bevel: 1.8, lift: 0.1 })
  .fill(stroke([[6.6, 11.6, 0.7], [6.8, 8.6, 0.7], [8.8, 6.2, 0.7]]), 'lumen', { flat: 5, seam: false })

const tune = () => small().stamp(1, 1, [
  '    aaaaaaaaaa',
  '    abbbbbbbbb',
  '    bbbbbbbbbb',
  '    ab      ab',
  '    ab      ab',
  '    ab      ab',
  '    ab      ab',
  '    ab      ab',
  ' aaaab   aaaab',
  'aabbbb  aabbbb',
  'abbbbc  abbbbc',
  'bbbbcc  bbbbcc',
  ' cccc    cccc ',
], { a: 'spark5', b: 'spark4', c: 'spark2' })

const battery = () => small()
  .fill(box(5.4, 0.8, 10.6, 3.4, 0.4), 'brass', { bevel: 1.2, lift: 0.1 })
  .fill(box(2.8, 2.8, 13.2, 15.2, 1), 'gloom', { bevel: 1.6, lift: 0.04 })
  .fill(box(4.4, 11.4, 11.6, 13.6), 'spark', { flat: 4, seam: false })
  .fill(box(4.4, 8.2, 11.6, 10.4), 'spark', { flat: 4, seam: false })
  .fill(box(4.4, 5, 11.6, 7.2), 'gloom', { flat: 1, seam: false })

// Turned around on its string
const closed = () => small()
  .fill(join(stroke([[8, 1.4, 0.6], [2.6, 6.6, 0.6]]), stroke([[8, 1.4, 0.6], [13.4, 6.6, 0.6]])), 'cream', { flat: 4 })
  .fill(disc(8, 1.8, 1.3), 'brass', { bevel: 1 })
  .fill(box(0.8, 6, 15.2, 14.4, 0.8), 'crimson', { bevel: 1.6, lift: 0.08 })
  .fill(box(3.4, 9, 12.6, 11.6), 'pearl', { flat: 5, seam: false })

export const condition = {
  burn, poison, chill, shock, sleep, atkUp, atkDown, defUp, defDown, spdUp, spdDown, regen,
  thorns, cinders, static: staticIcon, cloak, toxin, glare, marked, charged, taunting, anchored, broken,
  evasion, guarded, mirror, counter, seeded, fuse, muffled, withered, linked, hidden, covered, extraTurn,
  heartstring, smitten, threads, glass, rolling, echoes, lit, storm, tipped, pressed, braced, held,
  rise, clover, tucked, tune, battery, closed,
}
