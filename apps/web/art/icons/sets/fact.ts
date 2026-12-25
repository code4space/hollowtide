import { box, curve, cut, disc, join, oval, poly, star, stroke } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

// Beside a line of text, so 16 pixels
const small = () => new Sketch(16)

const damage = () => small()
  .fill(star(8, 8, 8, 7.6, 3.7, -90, 0.1), 'ember', { flat: 3 })
  .fill(star(8, 8, 8, 5, 2.6, -90, 0.1), 'spark', { flat: 4, seam: false })
  .fill(disc(8, 8, 1.7), 'lumen', { flat: 5, seam: false })

const heal = () => small()
  .fill(join(box(5.4, 1.4, 10.6, 14.6, 1), box(1.4, 5.4, 14.6, 10.6, 1)), 'bloom', { bevel: 2, lift: 0.12 })
  .stamp(6, 3, ['##', '#'], { '#': 'lumen5' })

// Stands around the body, like on the stage
const barrier = () => small()
  .fill(disc(8, 8, 7), 'frost', { bevel: 2, lift: 0.1 })
  .fill(disc(8, 8, 5), 'tide', { flat: 1, seam: false })
  .fill(disc(8.8, 9, 3.8), 'tide', { flat: 2, seam: false })
  .stamp(4, 4, [' ###', '##', '#'], { '#': 'pearl5' })

const guard = () => small()
  .fill(poly([[1.6, 2], [14.4, 2], [14.4, 8.4], [8, 15], [1.6, 8.4]], 0.2), 'brass', { bevel: 2, lift: 0.08 })
  .fill(poly([[4.4, 4.6], [8, 4.6], [8, 11.6], [4.4, 7.8]]), 'lumen', { flat: 5, seam: false })

const chevron = (y: number, up: boolean) => (up
  ? poly([[8, y], [14.6, y + 6], [14.6, y + 9], [8, y + 3.4], [1.4, y + 9], [1.4, y + 6]])
  : poly([[8, y + 9], [14.6, y + 3], [14.6, y], [8, y + 5.6], [1.4, y], [1.4, y + 3]]))
const buff = () => small().fill(chevron(6.4, true), 'bloom', { flat: 3 }).fill(chevron(1, true), 'bloom', { flat: 5 })
const debuff = () => small().fill(chevron(0.6, false), 'crimson', { flat: 3 }).fill(chevron(6, false), 'crimson', { flat: 5 })

const status = () => small()
  .fill(join(disc(8, 9.6, 5.2), poly([[8, 0.8], [12.6, 7.6], [3.4, 7.6]], 0.1)), 'venom', { bevel: 3.4, lift: 0.1 })
  .stamp(5, 8, ['#', '##'], { '#': 'venom5' })
  .stamp(9, 10, ['##', '##'], { '#': 'venom1' })

const tempo = () => small()
  .fill(poly([[3.6, 2.6], [12.4, 2.6], [9.2, 8], [12.4, 13.4], [3.6, 13.4], [6.8, 8]], 0.2), 'frost', { flat: 4 })
  .fill(join(poly([[5.4, 4.6], [10.6, 4.6], [8, 7.6]]), poly([[8, 10], [10.6, 12.6], [5.4, 12.6]])), 'ember', { flat: 3, seam: false })
  .fill(join(box(2, 1, 14, 3.4, 0.4), box(2, 12.6, 14, 15, 0.4)), 'brass', { flat: 4 })

// The wave on the ultimate, in the same gold
const momentum = () => small()
  .fill(join(curve([[2.2, 12.4, 1.6], [3.4, 7.6, 2.4], [7.4, 4.4, 2.2], [11, 5.8, 1.5], [10.4, 8.6, 0.7]]), poly([[1, 15], [1.8, 8.4], [6, 7], [7.2, 11], [11, 12.8], [15, 11.6], [15, 15]], 0.1)), 'gold', { bevel: 2.4, lift: 0.1 })
  .fill(curve([[3.4, 10, 0.5], [4.6, 7, 0.6], [7.4, 5.4, 0.5]]), 'lumen', { flat: 5, seam: false })

const weather = () => small()
  .fill(star(5.6, 5.6, 8, 5.4, 3.6), 'spark', { flat: 4 })
  .fill(join(disc(7, 11, 2.9), disc(11, 9.6, 3.5), box(4.2, 11, 14.8, 14, 1.4)), 'pearl', { bevel: 2.8, lift: 0.12 })

// A paw answers the whistle
const summon = () => small()
  .fill(join(oval(8, 11.4, 4.4, 3.4), oval(2.8, 7.4, 1.5, 2), oval(6, 4, 1.6, 2.2), oval(10.2, 4, 1.6, 2.2), oval(13.4, 7.4, 1.5, 2)), 'gale', { bevel: 2, lift: 0.14 })

const stance = () => small()
  .fill(join(box(2.4, 12, 13.6, 15, 0.6), poly([[6, 7], [10, 7], [11.4, 13], [4.6, 13]], 0.2)), 'cream', { bevel: 2, lift: 0.08 })
  .fill(box(4.8, 6.4, 11.2, 8.2, 0.4), 'cream', { flat: 3 })
  .fill(disc(8, 3.8, 3), 'cream', { bevel: 2.4, lift: 0.12 })

const special = () => small()
  .fill(star(6.8, 8.6, 4, 7, 2, -90, 0.1), 'lumen', { flat: 5 })
  .fill(cut(star(6.8, 8.6, 4, 7, 2, -90, 0.1), stroke([[6.8, 0, 3.2], [6.8, 6, 3.2]]), stroke([[0, 8, 2.2], [6, 8, 2.2]])), 'lumen', { flat: 4, seam: false })
  .fill(star(13, 3, 4, 2.8, 0.8), 'spark', { flat: 5 })

export const fact = { damage, heal, barrier, guard, buff, debuff, status, tempo, momentum, weather, summon, stance, special }
