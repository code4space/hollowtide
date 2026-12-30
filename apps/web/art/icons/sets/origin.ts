import type { Hue } from '../kit/palette.ts'
import { curve, disc, grow, join, poly, star } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

// The same gold and the same size, only the cut differs
const seal = (shape: Shape, hue: Hue) => new Sketch(24)
  .fill(shape, 'gold', { bevel: 2, lift: 0.08 })
  .fill(grow(shape, -2.6), hue, { bevel: 3, lift: 0.04 })

const rosette = join(disc(12, 12, 9.2), ...Array.from({ length: 10 }, (_, i) => disc(12 + Math.cos((i * Math.PI) / 5) * 8.6, 12 + Math.sin((i * Math.PI) / 5) * 8.6, 2)))
const raised = () => seal(rosette, 'cream')
  .fill(curve([[11.5, 18, 0.6], [11.5, 12, 0.6]]), 'bloom', { flat: 1, seam: false })
  .fill(curve([[11.6, 13.4, 0.7], [9, 11.6, 1.9], [6.4, 9.4, 0.4]]), 'bloom', { bevel: 2, lift: 0.16 })
  .fill(curve([[12, 12.4, 0.7], [14.6, 9.4, 2.1], [17, 6.4, 0.4]]), 'bloom', { bevel: 2, lift: 0.1 })

const lozenge = poly([[12, 1.4], [22.6, 12], [12, 22.6], [1.4, 12]], 0.6)
const grown = () => seal(lozenge, 'tide')
  .fill(star(12, 12, 4, 6, 2, -90), 'lumen', { flat: 5 })

export const origin = { raised, grown }
