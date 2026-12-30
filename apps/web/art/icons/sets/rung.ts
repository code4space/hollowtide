import type { Hue } from '../kit/palette.ts'
import { arc, box, curve, join, mirror, poly, spin, star, stroke } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

// One finger, and something answers
const touch = () => page()
  .fill(join(arc(8, 8, 6, 130, 320, 0.7)), 'spark', { flat: 5 })
  .fill(spin(box(13.4, 18.4, 22.4, 22.8, 0.6), -42, 17.6, 19.6), 'tide', { bevel: 1.6, lift: 0.12 })
  .fill(join(poly([[12, 12], [16.6, 10.6], [21, 15.4], [16.6, 20], [12, 17]], 1)), 'cream', { bevel: 2.4, lift: 0.04 })
  .fill(stroke([[8.2, 8.2, 1.7], [14.4, 14.4, 2]]), 'cream', { bevel: 1.9, lift: 0.14 })
  .fill(star(5.4, 18.4, 4, 3.4, 1.1), 'lumen', { flat: 5 })

// Written for this one ability and no other
const mastery = () => {
  const branch = join(...[[8.4, 21.4, -78], [4.4, 18, -40], [2.6, 13, -8], [3.4, 7.6, 22]].map(([x, y, lean]) => {
    const [dx, dy] = [Math.sin((lean! * Math.PI) / 180) * 2.8, -Math.cos((lean! * Math.PI) / 180) * 2.8]
    return curve([[x! - dx * 0.6, y! - dy * 0.6, 0.4], [x!, y!, 1.7], [x! + dx, y! + dy, 0.3]])
  }))
  return page()
    .fill(join(branch, mirror(branch, 12)), 'gold', { bevel: 1.6, lift: 0.12 })
    .fill(poly([[12, 2.4], [17, 9.4], [12, 18], [7, 9.4]], 0.4), 'crimson', { bevel: 3.4, lift: 0.1 })
    .stamp(9, 7, [' #', '# '], { '#': 'pearl5' })
}

const starOf = (sketch: Sketch, hue: Hue, y = 11.6, r = 8) => sketch.fill(star(12, y, 5, r, r * 0.48, -90, 0.4), hue, { bevel: 4, lift: 0.12 })

const steady = () => starOf(page(), 'steel', 9.8, 8.4)
  .fill(join(box(3, 17.6, 21, 22.4, 1), box(6.4, 15.4, 17.6, 19, 0.6)), 'tide', { bevel: 1.8, lift: 0.1 })

// The big one, again and again
const practised = () => starOf(page(), 'coral', 12.4, 10.6)
  .fill(poly([[12.4, 5.4], [15.4, 5.4], [13.6, 10.6], [16, 10.6], [10.4, 19], [11.4, 13.2], [8.6, 13.2]], 0.1), 'spark', { flat: 5 })

const radiant = () => starOf(page()
  .fill(join(...Array.from({ length: 5 }, (_, i) => spin(stroke([[12, 0.9, 0.7], [12, 6, 1.3]]), i * 72 + 36, 12, 12.6))), 'lumen', { flat: 5 }), 'spark', 12.6, 9.4)
  .fill(star(12, 12.6, 5, 4.4, 2.1, -90), 'lumen', { flat: 5, seam: false })

export const rung = { touch, mastery, steady, practised, radiant }
