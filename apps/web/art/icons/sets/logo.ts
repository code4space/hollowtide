import type { Tone } from '../kit/palette.ts'
import { box, curve, cut, disc, grow, join, oval, poly, scale, shift, spin, stroke, within } from '../kit/shapes.ts'
import type { Point, Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const CAP = 52
const TOP = 19
const GAP = 2.2
const LEFT = 5

// Carved stem: slim waist, wedge ends
const stem = (x: number, half = 3.7, flare = 2.6) => {
  const side: Point[] = [[half + flare, 0], [half + flare * 0.6, 3.6], [half, 9], [half - 0.8, 17], [half - 0.8, CAP - 17], [half, CAP - 9], [half + flare * 0.6, CAP - 3.6], [half + flare, CAP]]
  return poly([...side.map(([dx, y]): Point => [x + dx, y]), ...side.toReversed().map(([dx, y]): Point => [x - dx, y])])
}
const foot = (from: number, to: number) => poly([[from, CAP - 6.6], [to - 5.8, CAP - 6.6], [to - 3, CAP - 14], [to, CAP - 14], [to - 0.4, CAP], [from, CAP]])
const ell = join(stem(6.4), foot(6, 19))

const LETTERS: readonly { width: number; drop: number; shape: Shape }[] = [
  { width: 28, drop: 0, shape: join(stem(6.4), stem(21.8), curve([[8, 27, 2.6], [11.4, 24.8, 2.7], [14, 25.6, 2.7], [17, 26.6, 2.7], [20.4, 24.4, 2.6]])) },
  { width: 28, drop: 1, shape: cut(spin(oval(14, 26, 13.8, 26.8), 7, 14, 26), spin(oval(14, 26, 5.8, 18.4), 7, 14, 26)) },
  { width: 18.4, drop: 2, shape: ell },
  { width: 18.4, drop: 1, shape: ell },
  { width: 34.4, drop: 0, shape: cut(disc(17.2, 16, 17.8), disc(17.2, 16, 13.4)) },
  {
    width: 37, drop: 1,
    shape: join(
      poly([[1.6, 0], [10.4, 0], [16.4, CAP], [9, CAP]]), poly([[11.6, CAP], [16.4, CAP], [21.8, 13], [17.4, 13]]),
      poly([[16.6, 11], [23.4, 11], [29.6, CAP], [22, CAP]]), poly([[25, CAP], [29.6, CAP], [36, 0], [31, 0]]),
      poly([[-0.8, 0], [13, 0], [10.6, 4.4], [2, 4.4]]), poly([[27.4, 0], [38.4, 0], [36, 4.4], [30.2, 4.4]]),
    ),
  },
  { width: 27.4, drop: -1, shape: join(stem(13.7), poly([[0.4, 0], [27, 0], [27.6, 13.4], [24.4, 13], [21.6, 7.4], [5.8, 7.4], [3, 13], [-0.2, 13.4]])) },
  { width: 12.6, drop: 0, shape: stem(6.3) },
  { width: 27, drop: 1, shape: join(stem(6.4), cut(oval(9, 26, 17.6, 26), oval(8.6, 26, 9.2, 18), box(-20, -10, 6, 70))) },
  { width: 21.4, drop: 0, shape: join(stem(6.4), poly([[6, 0], [20.4, 0], [21, 13], [18, 12.6], [15.2, 7], [6, 7]]), poly([[8, 22], [13.8, 22.2], [15.4, 17.8], [18, 17.8], [18, 33], [15.4, 33], [13.8, 28.6], [8, 28.8]]), foot(6, 21.6)) },
]

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const surface = (x: number) => 57 - 7 * smooth(130, 262, x) + 3 * Math.sin((x + 6) / 14.5) * (1 - 0.8 * smooth(220, 280, x))
// Rounded at the left, pointed at the right
const bed = (x: number) => 57 + 25 * (1 - (1 - Math.min(1, Math.max(0, (x - 0.5) / 34))) ** 4) * Math.sqrt(1 - 0.62 * smooth(236, 318, x)) + 1.8 * Math.sin(x / 22)
const HOLLOW = { x: 303, y: 43, r: 14 }

function draw(width: number, height: number, by: number) {
  const fit = (shape: Shape) => scale(shape, by)
  let left = LEFT
  const placed = LETTERS.map(({ width: advance, drop, shape }) => {
    // Whole pixels keep the edges clean
    const [x, y] = [Math.round(left * by) / by, Math.round((TOP + drop) * by) / by]
    const at = { x, y, shape: shift(shape, x, y) }
    left += advance + GAP
    return at
  })
  const word = fit(join(...placed.map(({ shape }) => shape)))
  const moon = placed[4]!
  const above: Shape = (x, y) => (y - surface(x)) * 0.9
  const [dry, wet] = [fit(above), fit((x, y) => -above(x, y))]
  const swell = fit(join(
    (x, y) => Math.max(-above(x, y), (y - bed(x)) * 0.9, 1.6 - x, x - 296),
    cut(
      join(within(disc(292, 36, 21), box(277, 0, 340, 96)), poly([[270, 40], [300, 50], [317, 69], [300, 74], [270, 78]], 0.4)),
      disc(HOLLOW.x, HOLLOW.y, HOLLOW.r), poly([[303, 29], [340, 34], [340, 69], [316, 69], [295, 54.4], [297, 50]]),
    ),
  ))
  const depth = (x: number, y: number): Tone => {
    const [u, v] = [x / by, y / by]
    if (Math.hypot(u - HOLLOW.x, v - HOLLOW.y) < HOLLOW.r + 5 && v < 62) return 3
    if (u > 262 && v < surface(u) + 3) return 2
    return v - surface(u) > 17 + 2 * Math.sin(u / 11) ? 0 : 1
  }
  const crest = fit(curve([[279.4, 23.4, 2.6], [285, 17.6, 3], [296, 15.4, 3.2], [306, 19.6, 3], [312.4, 27.6, 2.2], [314, 35.6, 1]]))
  const fingers = fit(join(disc(289, 20.4, 2.6), disc(297, 19.4, 3), disc(304, 22.4, 3), disc(309, 28, 2.4)))
  const sketch = new Sketch(width, height)
    .fill(swell, 'gale', { flat: depth })
    .fill(join(crest, fingers), 'frost', { bevel: 2.4 * by, lift: 0.26, seam: false })
    .fill(fit(shift(disc(17.2, 16, 14), moon.x, moon.y)), 'night', { flat: 1 })
    .fill(fit(shift(cut(disc(16.6, 16.4, 10.6), disc(21, 13.6, 9)), moon.x, moon.y)), 'lumen', { bevel: 4 * by, lift: 0.24, seam: false })
    .fill(grow(word, 1.6 * by), 'night', { flat: -1, seam: false, inside: true })
    .fill(shift(word, 0, 3 * by), 'brass', { flat: 0, clip: dry })
    .fill(word, 'gold', { bevel: 3 * by, clip: dry, lift: (_, y) => 0.22 - ((y / by - TOP) / CAP) * 0.4 })
    .fill(word, 'gale', { bevel: 3 * by, clip: wet, lift: 0.14 })
  return { sketch, moon }
}

export function logo() {
  const { sketch, moon } = draw(320, 96, 1)
  const ripple = (x: number, y: number, half: number) => stroke([[x - half, y, 0.6], [x + half, y, 0.6]])
  const foam = curve(Array.from({ length: 46 }, (_, i) => {
    const x = 3 + i * 6
    return [x, surface(x), 1.4 + 0.9 * Math.max(0, -Math.sin((x + 6) / 14.5))] as const
  }), 4)
  const reflection = moon.x + 17
  return sketch
    .fill(join(ripple(46, 77.5, 7), ripple(58, 77.5, 2), ripple(104, 79.5, 9), ripple(119, 79.5, 2), ripple(206, 80.5, 10), ripple(221, 80.5, 2), ripple(262, 76.5, 7)), 'gale', { flat: 1, seam: false })
    .fill(foam, 'frost', { bevel: 2, lift: 0.3, seam: false })
    .fill(join(ripple(reflection - 2, 63.5, 7), ripple(reflection + 9, 63.5, 1), ripple(reflection + 1.5, 67.5, 5.5), ripple(reflection - 2, 71.5, 3)), 'gold', { flat: 5, seam: false })
    .stamp(Math.round(moon.x) + 20, moon.y + 9, ['   #', '    ', '    ', '#   ', '    ', '   #'], { '#': 'lumen5' })
    .tidy().outline(2)
}

export function logoSmall() {
  const { sketch } = draw(160, 48, 0.5)
  const foam = curve(Array.from({ length: 46 }, (_, i) => [(3 + i * 6) / 2, surface(3 + i * 6) / 2, 0.8] as const), 4)
  return sketch.fill(foam, 'frost', { flat: 5, seam: false }).tidy().outline()
}

export function favicon() {
  const line = (x: number) => 22 - 2 * Math.sin((x - 3) / 4.4)
  const face = disc(16, 16, 11.6)
  return new Sketch(32)
    .fill(disc(16, 16, 14.8), 'gold', { bevel: 3, lift: 0.08 })
    .fill(face, 'night', { flat: 1 })
    .fill(cut(disc(15, 14.6, 8.6), disc(18.8, 12.2, 7)), 'lumen', { bevel: 3, lift: 0.24, seam: false })
    .fill((x, y) => Math.max(face(x, y), line(x) - y), 'gale', { flat: (x, y) => (y > line(x) + 4 ? 2 : 3), seam: false })
    .fill((x, y) => Math.max(face(x, y), Math.abs(y - line(x)) - 1.2), 'frost', { flat: 5, seam: false })
}

export const brand = { logo, 'logo-small': logoSmall, favicon }
