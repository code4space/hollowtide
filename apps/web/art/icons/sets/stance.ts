import { arc, box, curve, cut, disc, join, mirror, oval, poly, scale, spin, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const page = () => new Sketch(24)

// Push it over, and it stands up again
const balanced = () => {
  const float = poly([[9.6, 6.6], [14.4, 6.6], [18.4, 20], [5.6, 20]], 0.5)
  return page()
    .fill(float, 'cream', { bevel: 3, lift: 0.12 })
    .fill(within(float, join(box(0, 9.4, 24, 12.6), box(0, 16, 24, 24))), 'tide', { bevel: 3, lift: 0.06, seam: false })
    .fill(box(8.4, 5.4, 15.6, 7.8, 0.6), 'steel', { bevel: 1.4, lift: 0.12 })
    .fill(disc(12, 3.6, 2.7), 'spark', { bevel: 2.4, lift: 0.18 })
    .fill(join(arc(12, 3.8, 6.4, -28, 28, 0.6), arc(12, 3.8, 6.4, 152, 208, 0.6)), 'spark', { flat: 5 })
    .fill(join(curve([[1.4, 19.6, 1], [4.6, 18.2, 1.3], [8.4, 19.8, 1.1], [12, 18.4, 1.3], [15.6, 19.8, 1.1], [19.4, 18.2, 1.3], [22.6, 19.4, 1]]), box(1, 19.8, 23, 22.8, 0.8)), 'gale', { bevel: 1.8, lift: 0.14 })
}

const aggressive = () => {
  const blade = curve([[8, 16, 1.7], [13.4, 12.4, 2.2], [18.4, 7.4, 2.2], [21, 2, 0.4]])
  return page()
    .fill(join(arc(9, 9, 6.6, 150, 268, 0.4, 1.1), arc(15, 16, 6.4, -20, 98, 1.1, 0.4)), 'crimson', { bevel: 1.2, lift: 0.12 })
    .fill(blade, 'steel', { bevel: 2.4, lift: 0.14 })
    .fill(stroke([[2.6, 21.4, 1.3], [7, 17, 1.4]]), 'wood', { bevel: 1.4, lift: 0.06 })
    .fill(join(stroke([[5.2, 12.8, 1.4], [11.2, 18.8, 1.4]]), curve([[11, 18.8, 1], [8.4, 21.6, 0.9], [4.2, 21.8, 0.9]])), 'brass', { bevel: 1.6, lift: 0.1 })
}

// Round, so that no blow finds a corner
const defensive = () => {
  const planks = disc(12, 12, 8)
  return page()
    .fill(disc(12, 12, 11), 'steel', { bevel: 2.4, lift: 0.12 })
    .fill(planks, 'wood', { bevel: 3, lift: 0.14 })
    .fill(within(planks, join(...[7.5, 10.5, 13.5, 16.5].map((x) => box(x - 0.5, 0, x + 0.5, 24)))), 'wood', { flat: 1, seam: false })
    .fill(disc(12, 12, 3.8), 'steel', { bevel: 3, lift: 0.16 })
}

// Fins, not horns: it came out of the water
const boss = () => {
  const fin = poly([[6.4, 13], [0.8, 14.4], [2.6, 10.6], [0.8, 7.4], [4, 7], [4.4, 3], [8.6, 7]], 0.2)
  const eye = poly([[5.6, 9.6], [10.6, 12], [9.4, 14], [6.4, 13]], 0.2)
  return page()
    .fill(join(fin, mirror(fin, 12)), 'coral', { bevel: 2, lift: 0.08 })
    .fill(poly([[12, 1.4], [14.2, 5.4], [18.4, 8], [20, 14], [17.4, 21], [6.6, 21], [4, 14], [5.6, 8], [9.8, 5.4]], 0.8), 'gloom', { bevel: 5, lift: 0.1 })
    .fill(join(eye, mirror(eye, 12)), 'spark', { flat: 5 })
    .fill(box(6.6, 16, 17.4, 20, 1), 'night', { flat: 0, seam: false })
    .stamp(7, 16, ['##  ##  ##', ' #  ##  # ', ' #      # ', '## #  # ##'], { '#': 'cream5' })
}

// Somebody else at the helm for a while. Drawn on a grid of 24
export function helm(size = 24) {
  const at = (shape: Shape) => scale(shape, size / 24)
  const [cx, cy] = [10, 10]
  const around = (shape: Shape) => join(...[0, 60, 120, 180, 240, 300].map((turn) => spin(shape, turn + 30, cx, cy)))
  const sketch = new Sketch(size)
    .fill(at(around(box(cx + 7, cy - 1.1, cx + 9.6, cy + 1.1, 0.7))), 'wood', { bevel: 1.4, lift: 0.14 })
    .fill(at(around(box(cx, cy - 0.7, cx + 7, cy + 0.7))), 'wood', { flat: 4 })
    .fill(at(cut(disc(cx, cy, 8), disc(cx, cy, 6))), 'brass', { bevel: 1.6, lift: 0.08 })
    .fill(at(disc(cx, cy, 1.8)), 'brass', { bevel: 1.8, lift: 0.12 })
    .fill(at(poly([[16.4, 19.4], [20.4, 16.6], [23.4, 20.4], [23.4, 23.4], [19, 23.4]], 0.3)), 'crimson', { bevel: 1.6, lift: 0.1 })
    .fill(at(poly([[14, 16], [18, 12], [21.4, 16.8], [18, 20]], 1)), 'cream', { bevel: 2, lift: 0.02 })
  // Fingers over the rim
  for (const [x, y] of [[17.6, 10.8], [15.8, 13.2], [13.6, 15.2]] as const) sketch.fill(at(spin(oval(x, y, 2.9, 1.5), 45, x, y)), 'cream', { bevel: 1.4, lift: 0.14 })
  return sketch
}

export const stance = { balanced, aggressive, defensive, boss, mate: () => helm() }
