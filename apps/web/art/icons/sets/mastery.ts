import type { Hue } from '../kit/palette.ts'
import { box, curve, disc, grow, join, mirror, oval, poly, shift, star } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

// Round at the foot, unlike the shield of a role
const board = (dy = 0): Shape => shift(join(box(6.4, 4.4, 17.6, 12, 0.6), oval(12, 12, 5.6, 6.4)), 0, dy)
const PAW = ['  ## ##  ', '  ## ##  ', '##     ##', '## ### ##', '  #####  ', ' ####### ', ' ####### ', '  ## ##  ']

const paw = (sketch: Sketch, mark: Hue, field: Hue, top: number) => sketch.stamp(8, top + 1, PAW, { '#': `${field}0` }).stamp(8, top, PAW, { '#': `${mark}5` })
const crest = (sketch: Sketch, rim: Hue, field: Hue, mark: Hue, dy = 0) => paw(sketch
  .fill(grow(board(dy), 2.6), rim, { bevel: 2, lift: 0.12 })
  .fill(board(dy), field, { bevel: 3, lift: 0.04 }), mark, field, 6 + dy)

const laurel = (sketch: Sketch, hue: Hue) => {
  const side = join(...[[4.6, 21, -58], [1.9, 16.4, -16], [1.8, 11, 14], [2.6, 6, 30]].map(([x, y, lean]) => {
    const [dx, dy] = [Math.sin((lean! * Math.PI) / 180) * 2.8, -Math.cos((lean! * Math.PI) / 180) * 2.8]
    return curve([[x! - dx * 0.6, y! - dy * 0.6, 0.5], [x!, y!, 1.5], [x! + dx, y! + dy, 0.3]])
  }))
  return sketch.fill(join(side, mirror(side, 12)), hue, { bevel: 1.4, lift: 0.14 })
}

const stranger = () => page()
  .fill(grow(board(), 1.4), 'slate', { bevel: 1.8, lift: 0.3 })
  .fill(grow(board(), -0.8), 'slate', { flat: 1, seam: false })
  .stamp(10, 7, [' ## ', '#  #', '   #', '  # ', ' #  ', '    ', ' #  '], { '#': 'steel5' })

const familiarFace = () => paw(page().fill(grow(board(), 1.4), 'wood', { bevel: 2.4, lift: 0.14 }), 'cream', 'wood', 6)
const oldTricks = () => crest(page(), 'steel', 'tide', 'pearl')
const secondNature = () => crest(laurel(page(), 'bloom'), 'bronze', 'gale', 'cream')
const quickStudy = () => crest(laurel(page(), 'bloom'), 'gold', 'venom', 'lumen', 2)
  .fill(star(12, 4, 5, 4, 1.8, -90, 0.2), 'spark', { bevel: 2, lift: 0.16 })
const houseCrest = () => crest(laurel(page(), 'gold'), 'gold', 'crimson', 'lumen', 2)
  .fill(poly([[6.4, 1], [9.2, 3.4], [12, 0.6], [14.8, 3.4], [17.6, 1], [16.8, 6.4], [7.2, 6.4]], 0.3), 'spark', { bevel: 1.8, lift: 0.14 })
  .stamp(9, 5, ['#', ' '], { '#': 'tide3' }).stamp(11, 4, ['##', '##'], { '#': 'crimson3' }).stamp(14, 5, ['#'], { '#': 'tide3' })
  .fill(disc(12, 21.6, 1.8), 'crimson', { bevel: 1.6, lift: 0.14 })

export const mastery = { 0: stranger, 1: familiarFace, 2: oldTricks, 3: secondNature, 4: quickStudy, 5: houseCrest }
