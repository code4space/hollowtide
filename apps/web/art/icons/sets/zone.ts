import { box, curve, cut, disc, join, poly, star, stroke } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

// Three shapes as well as three colours: a star, a round coin, a hand
const perfect = () => page()
  .fill(cut(disc(12, 12, 9), disc(12, 12, 6.8)), 'gold', { bevel: 1.4, lift: 0.1 })
  .fill(star(12, 12, 4, 11.6, 4, -90), 'spark', { bevel: 4, lift: 0.14 })
  .fill(star(12, 12, 4, 5, 1.8, -90), 'lumen', { flat: 5, seam: false })

const good = () => page()
  .fill(disc(12, 12, 10.2), 'bloom', { bevel: 2.4, lift: 0.08 })
  .fill(cut(disc(12, 12, 8.2), disc(12, 12, 7.2)), 'bloom', { flat: 1, seam: false })
  .fill(poly([[6.4, 12.4], [8.4, 10.4], [10.8, 12.8], [15.8, 7.4], [17.8, 9.4], [10.8, 16.8]], 0.4), 'cream', { flat: 5 })

const wait = () => page()
  .fill(join(
    ...([[7.6, 5], [10.8, 2.8], [14, 3], [17.2, 5.4]] as const).map(([x, top]) => stroke([[x, 13, 1.6], [x, top, 1.5]])),
    curve([[8, 18, 2], [5, 15, 1.7], [2.8, 11.6, 1.4]]), box(6, 11.6, 18.8, 21.6, 3.4),
  ), 'venom', { bevel: 2.4, lift: 0.12 })
  .fill(join(...[9.5, 12.5, 15.5].map((x) => box(x - 0.6, 5, x + 0.4, 12))), 'venom', { flat: 0, seam: false })

export const zone = { perfect, good, wait }
