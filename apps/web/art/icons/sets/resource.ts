import { box, disc, join, oval, poly, spin, star, stroke } from '../kit/shapes.ts'
import type { Point, Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'
import { book } from './book.ts'
import { treasure } from './treasure.ts'

const draw = () => {
  const tilt = (shape: Shape) => spin(shape, -38, 12, 12)
  return new Sketch(24)
    .fill(tilt(box(1, 10, 8, 14, 0.6)), 'brass', { bevel: 2 })
    .fill(tilt(box(6.4, 9, 14, 15, 0.6)), 'wood', { bevel: 2.6 })
    .fill(tilt(box(12.6, 7.8, 21.4, 16.2, 0.8)), 'brass', { bevel: 3.4 })
    .fill(tilt(oval(21.6, 12, 1.9, 4.6)), 'frost', { bevel: 3, lift: 0.1 })
}

const dust = () => new Sketch(24)
  .fill(join(stroke([[8, 4.6, 1.7], [11, 8.4, 1.6]]), stroke([[12, 3.6, 1.8], [11.6, 8, 1.8]]), stroke([[15.6, 4.8, 1.7], [12.6, 8.4, 1.6]])), 'wood', { bevel: 1.8, lift: 0.06 })
  .fill(join(disc(11.6, 15.6, 6.9), poly([[9.4, 8], [14, 8], [17.4, 13], [5.8, 13]], 0.6)), 'wood', { bevel: 6 })
  .fill(stroke([[9, 8.4, 1], [14.2, 8.4, 1]]), 'crimson', { bevel: 1.2 })
  .fill(star(11.5, 15.5, 4, 4.9, 1.7), 'lumen', { flat: 5, seam: false })
  .fill(star(20.5, 4.5, 4, 2.9, 1.2), 'lumen', { flat: 5 })

function shard() {
  // Lit side, face and dark side of one crystal
  const crystal = (sketch: Sketch, x: number, tip: number, foot: number, half: number) => {
    const [top, low] = [tip + half * 1.5, foot - half * 1.2]
    const ridge = x - half * 0.2
    const points: Point[] = [[x, tip], [x + half, top], [x + half * 0.8, low], [x + half * 0.1, foot], [x - half * 0.8, low], [x - half, top]]
    return sketch
      .fill(poly(points, 0.2), 'gale', { flat: 3 })
      .fill(poly([[x, tip], [ridge, top + half * 0.4], [ridge, foot], [x - half * 0.8, low], [x - half, top]]), 'gale', { flat: 5, seam: false })
      .fill(poly([[x + half * 0.5, tip], [x + half * 0.45, top + half * 0.2], [x + half * 0.35, foot], [x + half * 2, foot], [x + half * 2, tip]]), 'gale', { flat: 1, seam: false, clip: poly(points, 0.2) })
  }
  return crystal(crystal(new Sketch(24), 18, 8.6, 20.6, 3.4), 9.4, 1.4, 22.6, 5.6)
}

export const resource = { draw, dust, shard, ...treasure, ...book }
