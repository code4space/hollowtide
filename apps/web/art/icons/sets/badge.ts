import { box, curve, disc, join, oval, poly, spin, star, stroke } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const crest = (inset: number): Shape => poly([[12, 1.4 + inset * 1.2], [20.6 - inset, 4.4 + inset * 0.7], [20.2 - inset, 13], [17, 18.6 - inset * 0.7], [12, 22.4 - inset * 1.3], [7, 18.6 - inset * 0.7], [3.8 + inset, 13], [3.4 + inset, 4.4 + inset * 0.7]])

const tanker = () => new Sketch(24)
  .fill(crest(0), 'brass', { bevel: 2.4 })
  .fill(crest(2.6), 'tide', { bevel: 5 })
  .stamp(7, 8, ['  ##      ', ' ####   ##', '##  ##  ##', '#    #### ', '      ##  '], { '#': 'frost5' })

const combat = () => {
  const slash = (x: number, y: number, long: number) => curve([[x + long * 0.6, y - long, 0.5], [x + long * 0.2, y - long * 0.2, 2], [x - long * 0.45, y + long, 0.5]])
  return new Sketch(24)
    .fill(slash(5.6, 9.6, 7.4), 'ember', { bevel: 2 })
    .fill(slash(17.6, 14.4, 7.4), 'ember', { bevel: 2 })
    .fill(slash(11.6, 12, 9.8), 'ember', { bevel: 2, lift: 0.1 })
}

const support = () => new Sketch(24)
  .fill(join(box(8, 2, 16, 22, 2.4), box(2, 8, 22, 16, 2.4)), 'bloom', { bevel: 3.4 })
  .fill(join(box(10.5, 6, 13.5, 18, 0.6), box(6, 10.5, 18, 13.5, 0.6)), 'lumen', { flat: 5, seam: false })

const hp = () => new Sketch(24)
  .fill(join(disc(7.4, 8.6, 5.4), disc(16.6, 8.6, 5.4), poly([[2.7, 11.4], [12, 9], [21.3, 11.4], [12, 21.6]], 0.3)), 'crimson', { bevel: 6 })
  .stamp(5, 5, [' ##', '## ', '#  '], { '#': 'lumen5' })

const atk = () => {
  const tilt = (shape: Shape) => spin(shape, 45, 12, 12)
  return new Sketch(24)
    .fill(tilt(poly([[12, -2.4], [14.6, 1], [14.6, 15], [9.4, 15], [9.4, 1]])), 'steel', { bevel: 2.6, lift: 0.12 })
    .fill(tilt(box(12.1, 1, 16, 15)), 'steel', { flat: 2, seam: false, clip: tilt(box(12.1, -0.4, 14.5, 15)) })
    .fill(tilt(box(10.7, 17, 13.3, 24)), 'wood', { bevel: 1.6 })
    .fill(tilt(box(6.4, 14.6, 17.6, 17.6, 1.2)), 'brass', { bevel: 1.8 })
    .fill(tilt(disc(12, 24.4, 1.9)), 'brass', { bevel: 1.8 })
}

const def = () => {
  const shield = (inset: number) => join(box(2.6 + inset, 2.4 + inset, 21.4 - inset, 13, 1.2), poly([[2.6 + inset, 12.4], [21.4 - inset, 12.4], [18.8 - inset * 0.7, 17], [12, 22.4 - inset * 1.2], [5.2 + inset * 0.7, 17]]))
  return new Sketch(24)
    .fill(shield(0), 'steel', { bevel: 2.2 })
    .fill(shield(2.6), 'slate', { bevel: 3 })
    .fill(shield(3.6), 'steel', { flat: 4, seam: false, clip: box(0, 0, 12, 24) })
    .fill(disc(12, 10.4, 3), 'brass', { bevel: 2.8 })
}

const spd = () => new Sketch(24)
  .fill(join(box(10.4, 3, 17.4, 15, 1), oval(16.4, 16.4, 5.8, 3.4), box(10.4, 12, 17, 19.4, 1)), 'gale', { bevel: 4 })
  .fill(box(9.8, 18.4, 22.4, 21.4, 1.2), 'wood', { bevel: 1.6 })
  .fill(box(9.6, 2.4, 18.4, 5.6, 1), 'brass', { bevel: 1.6 })
  .fill(curve([[12, 16.4, 1.5], [7.4, 16.8, 1.4], [4.4, 15.4, 0.6]]), 'cream', { bevel: 2, lift: 0.1 })
  .fill(curve([[12.4, 14.2, 1.6], [6.8, 13.6, 1.6], [2.8, 10.8, 0.6]]), 'cream', { bevel: 2, lift: 0.1 })
  .fill(curve([[13, 12, 1.6], [7.4, 9.8, 1.8], [3, 5.4, 0.6]]), 'cream', { bevel: 2, lift: 0.14 })

const power = () => new Sketch(24)
  .fill(stroke([[13, 18, 2.4], [17.6, 21, 3]]), 'ember', { bevel: 3, lift: -0.1 })
  .fill(curve([[14.6, 14.6, 3], [19, 11.4, 2.6], [20.4, 7, 1.7], [18.4, 3.4, 0.5]]), 'ember', { bevel: 3 })
  .fill(join(oval(9.8, 14.2, 7.4, 6.6), curve([[6.4, 11.6, 4.4], [5.8, 7, 3.7], [9, 3.2, 2], [13.6, 2.6, 0.5]])), 'ember', { bevel: 5, lift: 0.04 })
  .stamp(9, 6, ['##', ' #', '  ', '##', ' #'], { '#': 'cream5' })
  .stamp(4, 6, [' #', '# ', '# '], { '#': 'lumen5' })

const starStat = () => new Sketch(24)
  .fill(star(12, 12.8, 5, 11.2, 5.4, -90, 0.3), 'spark', { bevel: 5 })
  .stamp(9, 8, ['  #', ' # ', '#  '], { '#': 'lumen5' })

export const role = { tanker, combat, support }
export const stat = { hp, atk, def, spd, power, star: starStat }
