import { arc, box, curve, cut, disc, join, mirror, oval, poly, star, stroke, within } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(24)

const lanternNight = () => small()
  .fill(arc(12, 5.4, 3.6, 180, 360, 0.7), 'wood', { flat: 3 })
  .fill(oval(12, 12.4, 8, 7.4), 'ember', { bevel: 5, lift: 0.08 })
  .fill(oval(12, 12.8, 3.6, 5), 'spark', { bevel: 3, lift: 0.14, seam: false })
  .fill(oval(12, 13.6, 1.5, 2.6), 'lumen', { flat: 5, seam: false })
  .fill(join(box(7.6, 4, 16.4, 6.4, 0.6), box(7.6, 18.4, 16.4, 20.8, 0.6)), 'wood', { bevel: 1.4, lift: 0.04 })
  .fill(join(stroke([[10, 21, 0.5], [10, 23, 0.4]]), stroke([[14, 21, 0.5], [14, 23, 0.4]])), 'crimson', { flat: 3 })

const fogBell = () => small()
  .fill(cut(disc(12, 3.4, 2.4), disc(12, 3.4, 0.9)), 'bronze', { bevel: 1.4, lift: 0.08 })
  .fill(disc(12, 18, 2.2), 'wood', { bevel: 1.8 })
  .fill(join(within(oval(12, 14, 7, 9.4), box(0, 0, 24, 14)), poly([[5, 13], [19, 13], [21, 17.4], [3, 17.4]], 0.3)), 'brass', { bevel: 4.6, lift: 0.04 })
  .stamp(8, 7, [' #', '# ', '# ', '# '], { '#': 'cream5' })
  .fill(join(disc(4.4, 17.6, 2.6), disc(9, 19, 2.6), box(1.4, 17.8, 13, 21.6, 1.8)), 'pearl', { bevel: 2.4, lift: 0.1 })
  .fill(join(disc(19.6, 19.4, 2.4), disc(15.6, 20.4, 2), box(12, 19.8, 22.6, 22.8, 1.5)), 'pearl', { bevel: 2.2, lift: 0.04 })

const fallingStars = () => small()
  .fill(join(stroke([[21.6, 2, 0.4], [11.4, 12, 1.9]]), stroke([[15.4, 1.6, 0.3], [9, 8, 1.1]]), stroke([[22.4, 8.6, 0.3], [15.6, 15, 1.1]])), 'frost', { bevel: 1.6, lift: 0.1 })
  .fill(star(8.6, 15.2, 5, 7.6, 3.4, -108, 0.4), 'spark', { bevel: 4, lift: 0.08 })
  .fill(star(19.4, 19.4, 4, 3, 1), 'lumen', { flat: 5 })

const marketDay = () => {
  const awning = poly([[4, 2], [20, 2], [23, 9], [1, 9]], 0.2)
  const hems = [2.9, 7.4, 12, 16.6, 21.1]
  const stripes = join(...[0, 2, 4].map((i) => poly([[4 + i * 3.2, 1], [7.2 + i * 3.2, 1], [5.4 + i * 4.4, 9], [1 + i * 4.4, 9]])))
  return small()
    .fill(join(box(3, 8, 5, 22.4), box(19, 8, 21, 22.4)), 'wood', { bevel: 1.2 })
    .fill(join(disc(9, 14.4, 2.1), disc(12.4, 13.8, 2.3)), 'venom', { bevel: 2, lift: 0.08 })
    .fill(disc(15.8, 14.6, 1.9), 'spark', { bevel: 1.8, lift: 0.08 })
    .fill(box(1.8, 15.6, 22.2, 19, 0.5), 'wood', { bevel: 1.6, lift: 0.08 })
    .fill(join(awning, ...hems.map((x) => disc(x, 9, 2.2))), 'cream', { bevel: 2.6, lift: 0.08 })
    .fill(join(stripes, ...hems.filter((_, i) => i % 2 === 0).map((x) => disc(x, 9, 2.2))), 'crimson', { bevel: 2.6, lift: 0.02, seam: false, inside: true, clip: join(awning, ...hems.map((x) => disc(x, 9, 2.2))) })
}

// It has your lunch
const gullRaid = () => small()
  .fill(poly([[6, 12.6], [1.2, 12], [2, 16.6]], 0.3), 'slate', { bevel: 1.6, lift: 0.1 })
  .fill(oval(10.4, 14, 6.4, 3.9), 'pearl', { bevel: 3.4, lift: 0.08 })
  .fill(disc(16, 9.8, 3.6), 'pearl', { bevel: 3, lift: 0.14 })
  .fill(curve([[11.6, 13.6, 2.5], [8.4, 7.6, 2.5], [3, 2.4, 0.5]]), 'steel', { bevel: 2.4, lift: 0.1 })
  .fill(stroke([[5.4, 4.6, 1.1], [2.4, 2, 0.5]]), 'night', { flat: 1, seam: false })
  .stamp(16, 8, ['##', '##'], { '#': 'night0' })
  .fill(poly([[18.8, 8.8], [23, 10.4], [18.8, 12]], 0.2), 'brass', { bevel: 1.4, lift: 0.1 })
  .fill(join(oval(18.6, 16.4, 4, 2.4), poly([[15.4, 16.4], [12.6, 14], [12.6, 18.8]], 0.2)), 'coral', { bevel: 2, lift: 0.08 })
  .stamp(20, 15, ['#'], { '#': 'night0' })
  .fill(join(stroke([[8.4, 17.8, 0.5], [7, 20.6, 0.5]]), stroke([[11, 18, 0.5], [9.6, 21, 0.5]])), 'ember', { flat: 3 })

export const tideEvent = { lanternNight, fogBell, fallingStars, marketDay, gullRaid }
