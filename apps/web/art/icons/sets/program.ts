import { arc, box, curve, cut, disc, join, mirror, poly, spin } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const small = () => new Sketch(24)

// Buckets between two hoops, unlike the round grips of a helm. The middle stays open
export function millWheel(sketch: Sketch, cx: number, cy: number, r: number, turn = 0) {
  const bucket = spin(box(cx + r * 0.5, cy - r * 0.085, cx + r * 0.92, cy + r * 0.085), 20, cx + r * 0.71, cy)
  const tray = cut(disc(cx, cy, r * 0.84), disc(cx, cy, r * 0.58))
  return sketch
    .fill(cut(disc(cx, cy, r), disc(cx, cy, r * 0.42)), 'wood', { bevel: r * 0.16, lift: 0.2 })
    .fill(tray, 'night', { flat: 0, seam: false })
    .fill(join(...Array.from({ length: 8 }, (_, i) => spin(bucket, i * 45 + turn, cx, cy))), 'brass', { flat: (_, y) => (y < cy ? 4 : 3), seam: false, clip: tray })
}

const wheel = () => millWheel(small(), 12, 11, 10.4)
  .fill(disc(12, 11, 4.8), 'wood', { bevel: 2, lift: 0.16 })
  .fill(disc(12, 11, 2.2), 'brass', { bevel: 2, lift: 0.16 })
  .fill(join(curve([[1.4, 18.6, 1.1], [5, 17.2, 1.4], [9, 18.8, 1.2], [13, 17.2, 1.4], [17, 18.8, 1.2], [22.6, 17.4, 1.2]]), box(1, 19, 23, 22.8, 0.8)), 'tide', { bevel: 2, lift: 0.14 })

const errands = () => {
  const body = poly([[3.4, 11.4], [20.6, 11.4], [18.4, 21.8], [5.6, 21.8]], 0.6)
  return small()
    .fill(arc(12, 11, 8, 180, 360, 1), 'wood', { bevel: 1.2, lift: 0.1 })
    .fill(disc(9, 9.6, 3.4), 'venom', { bevel: 3, lift: 0.08 })
    .fill(spin(box(11.4, 5.4, 17, 13, 0.4), 14, 14, 9), 'cream', { bevel: 1.6, lift: 0.12 })
    .fill(body, 'brass', { bevel: 3, lift: 0.02 })
    .fill(join(...[14, 17, 20].map((y) => box(2, y, 22, y + 0.9)), ...[7.6, 12, 16.4].map((x) => box(x - 0.5, 11, x + 0.5, 22))), 'brass', { flat: 1, seam: false, inside: true, clip: body })
    .fill(join(box(2.4, 10.4, 21.6, 13.4, 1), poly([[7, 13], [14, 13], [10.4, 17.6]], 0.3)), 'coral', { bevel: 1.8, lift: 0.1 })
}

// Older than the harbour, and strung on a shell
const songs = () => {
  const arm = curve([[8, 16, 1.4], [4, 11.4, 1.4], [3.6, 6, 1.3], [6.4, 1.8, 1]])
  const rib = (turn: number) => spin(poly([[11, 22], [9.6, 14], [12, 12.6], [14.4, 14], [13, 22]], 0.4), turn, 12, 23)
  const sketch = small()
    .fill(join(arm, mirror(arm, 12)), 'brass', { bevel: 1.6, lift: 0.1 })
    .stamp(9, 5, Array.from({ length: 10 }, () => '#  #  #'), { '#': 'lumen5' })
    .fill(box(3, 4, 21, 6.4, 0.8), 'wood', { bevel: 1.4, lift: 0.12 })
  for (const turn of [-62, 62, -32, 32, 0]) sketch.fill(rib(turn), 'coral', { bevel: 2.4, lift: turn > 0 ? -0.04 : 0.12 })
  return sketch
}

export const program = { wheel, errands, songs }
