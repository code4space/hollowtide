import type { Hue } from '../kit/palette.ts'
import { box, curve, cut, disc, join, oval, poly, spin, star, stroke } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

// Every charm hangs from the same loop
const hang = (hue: Hue, bead: Hue) => new Sketch(32)
  .fill(curve([[14.4, 9, 0.9], [12.2, 5.2, 0.9], [16, 1.9, 0.9], [19.8, 5.2, 0.9], [17.6, 9, 0.9]]), hue, { bevel: 1.2 })
  .fill(disc(16, 9, 2), bead, { bevel: 2 })

function reed() {
  const sketch = hang('wood', 'gale')
  for (const [foot, hue] of [[8.4, 'bloom'], [23.6, 'bloom'], [12, 'brass'], [20, 'brass'], [16, 'lumen']] as const) sketch.fill(stroke([[16, 23, 0.9], [foot, 29.4 - Math.abs(foot - 16) * 0.2, 1.7]]), hue, { bevel: 1.7 })
  // Plaited ring, two strands in turn
  for (let i = 0; i < 12; i++) {
    const angle = 90 + i * 30
    const [x, y] = [16 + Math.cos((angle * Math.PI) / 180) * 6.6, 16.6 + Math.sin((angle * Math.PI) / 180) * 6.2]
    sketch.fill(spin(oval(x, y, 3.3, 1.9), angle + 50, x, y), i % 2 ? 'brass' : 'lumen', { bevel: 2 })
  }
  return sketch.fill(box(12.6, 21, 19.4, 24.4, 1), 'gale', { bevel: 1.8 })
}

function shell() {
  const rib = poly([[15.2, 25], [13, 14.2], [16, 12.6], [19, 14.2], [16.8, 25]], 0.6)
  const sketch = hang('cream', 'tide').fill(poly([[11, 25], [21, 25], [19.4, 29], [12.6, 29]], 0.5), 'coral', { bevel: 2, lift: -0.2 })
  for (const turn of [-72, 72, -48, 48, -24, 24, 0]) sketch.fill(spin(rib, turn, 16, 26.5), 'coral', { bevel: 3, lift: turn > 0 ? -0.12 : 0.06 })
  return sketch
}

function pearl() {
  const drop = (r: number, tip: number) => join(disc(16, 20.8, r), poly([[16, tip], [16 - r * 0.86, 20.8 - r * 0.5], [16 + r * 0.86, 20.8 - r * 0.5]], 0.3))
  return hang('steel', 'steel')
    .fill(cut(drop(9.4, 9), drop(7, 12.6)), 'steel', { bevel: 1.6 })
    .fill(disc(16, 21, 6), 'pearl', { bevel: 6.4 })
    .fill(curve([[8.6, 24, 1], [11.5, 27, 1], [14.5, 25.6, 1], [13.2, 23.6, 0.8]]), 'steel', { bevel: 1.2 })
    .fill(curve([[23.4, 17.6, 1], [20.8, 14.6, 1], [17.8, 16, 1], [19, 18, 0.8]]), 'steel', { bevel: 1.2 })
}

function moon() {
  const crescent = cut(disc(15.4, 20.4, 9.9), disc(19.4, 17.8, 7.9))
  return hang('brass', 'gloom')
    .fill(stroke([[17.6, 11, 0.6], [20.4, 15, 0.6]]), 'brass', { bevel: 1 })
    .fill(crescent, 'lumen', { bevel: 4.5, lift: 0.14 })
    .fill(join(disc(20.5, 19, 2.6), poly([[20.5, 13.6], [18.4, 18], [22.6, 18]])), 'frost', { bevel: 2.6, lift: 0.16 })
    .fill(star(26.5, 9.5, 4, 3.6, 1.2), 'lumen', { flat: 5 })
    .fill(star(5.5, 8.5, 4, 2.6, 1), 'lumen', { flat: 5 })
}

export const charm = { reed, shell, pearl, moon }
