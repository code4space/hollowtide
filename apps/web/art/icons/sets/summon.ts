import { box, curve, disc, join, oval, poly, spin, star, stroke } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

const bee = (sketch: Sketch, x: number, y: number) => sketch
  .fill(join(oval(x + 1.4, y - 2.8, 1.5, 2.3), oval(x - 1.4, y - 2.6, 1.4, 2)), 'frost', { flat: 5 })
  .fill(oval(x, y, 4.1, 2.9), 'spark', { bevel: 2.4, lift: 0.08 })
  .fill(join(box(x - 1.6, y - 4, x - 0.6, y + 4), box(x + 0.6, y - 4, x + 1.6, y + 4)), 'night', { flat: 0, seam: false, inside: true, clip: oval(x, y, 4.1, 2.9) })
// Three small opinions, all of them sharp
const swarm = () => [[7, 6], [17, 11.4], [7.6, 18.4]].reduce((sketch, [x, y]) => bee(sketch, x!, y!), page())
  .stamp(12, 2, ['#', ' ', '#'], { '#': 'spark4' })
  .stamp(13, 18, ['# #', '   ', ' # '], { '#': 'spark4' })

// The rest of the pack never left
const shade = () => page()
  .fill(join(poly([[3, 1.4], [9, 7], [15, 7], [21, 1.4], [21.4, 10], [18, 16], [13.6, 21.6], [10.4, 21.6], [6, 16], [2.6, 10]], 0.4)), 'gloom', { bevel: 5, lift: 0.04 })
  .fill(join(poly([[4.4, 4.4], [7.4, 7.4], [5, 9]]), poly([[19.6, 4.4], [16.6, 7.4], [19, 9]])), 'night', { flat: 1, seam: false })
  .fill(join(poly([[5.4, 10.4], [10.2, 12.6], [8.6, 14.2], [6.4, 13]]), poly([[18.6, 10.4], [13.8, 12.6], [15.4, 14.2], [17.6, 13]])), 'gale', { flat: 5, seam: false })
  .fill(oval(12, 19.4, 2, 1.4), 'night', { flat: 0, seam: false })
  .fill(join(stroke([[3, 18, 0.7], [4.4, 21.4, 0.5]]), stroke([[21, 18, 0.7], [19.6, 21.4, 0.5]])), 'gloom', { flat: 3 })

const snowman = () => page()
  .fill(join(stroke([[5.4, 14, 0.7], [1.6, 10.6, 0.7]]), stroke([[18.6, 14, 0.7], [22.4, 10.6, 0.7]])), 'wood', { flat: 3 })
  .fill(disc(12, 16.8, 6.4), 'pearl', { bevel: 5, lift: 0.12 })
  .fill(disc(12, 8.2, 4.9), 'pearl', { bevel: 4, lift: 0.12 })
  .fill(join(box(7.6, 0.8, 16.4, 4, 0.6), box(5.6, 3.4, 18.4, 5.2, 0.6)), 'night', { bevel: 1.8, lift: 0.1 })
  .fill(join(box(7.4, 11, 16.6, 13.4, 1), poly([[14, 12], [17, 12], [17.4, 17.6], [14.6, 17.6]], 0.2)), 'crimson', { bevel: 1.6, lift: 0.08 })
  .stamp(9, 7, ['#    #'], { '#': 'night0' })
  .fill(poly([[11.4, 8], [17, 9.4], [11.4, 10.4]], 0.1), 'ember', { flat: 4 })
  .stamp(11, 16, ['##', '  ', '##'], { '#': 'night0' })

// Small, but it is trying
const smallSun = () => page()
  .fill(star(12, 12, 8, 11.6, 7.4, -90, 0.2), 'ember', { bevel: 3, lift: 0.1 })
  .fill(disc(12, 12, 6.9), 'spark', { bevel: 4.6, lift: 0.12 })
  .stamp(8, 10, ['##    ##', '##    ##'], { '#': 'wood0' })
  .stamp(9, 14, ['#    #', ' #### '], { '#': 'wood0' })
  .stamp(7, 13, ['#        #'], { '#': 'coral3' })
  .stamp(9, 6, ['###', '#  '], { '#': 'lumen5' })

const pinwheel = () => {
  const sketch = page().fill(stroke([[12, 11, 1], [12, 22.2, 1]]), 'wood', { bevel: 1 })
  for (const turn of [0, 90, 180, 270]) {
    const hue = turn % 180 ? 'ember' : 'cream'
    sketch
      .fill(spin(poly([[12, 10], [12, 1.2], [19.6, 4.4]], 0.3), turn, 12, 10), hue, { bevel: 3 })
      .fill(spin(poly([[12, 10], [12, 1.2], [14.6, 6.4]]), turn, 12, 10), hue, { flat: 1, seam: false })
  }
  return sketch
    .fill(disc(12, 10, 1.6), 'spark', { bevel: 1.4 })
    .fill(curve([[19.6, 20, 1.7], [20.4, 17.6, 0.9], [19.6, 15.8, 0.3]]), 'spark', { flat: 4 })
    .fill(curve([[4.6, 21, 1.3], [4, 19, 0.6], [4.8, 17.6, 0.2]]), 'spark', { flat: 4 })
}

export const summon = { swarm, shade, snowman, smallSun, pinwheel }
