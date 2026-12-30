import { Canvas } from '../../kit/png.ts'
import type { Hue, Tone } from '../kit/palette.ts'
import { box, curve, cut, disc, join, mirror, oval, poly, scale, shift, spin, star, stroke, within } from '../kit/shapes.ts'
import type { Shape } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'
import { millWheel } from './program.ts'

const [CX, CY] = [16, 17.4]
const GLASS = disc(CX, CY, 12)
type Paint = (x: number, y: number) => Tone
// The first one is the still picture, the others are its small life
export const POSES = 4
type Pose = 0 | 1 | 2 | 3
type Emblem = (lit: boolean, pose?: Pose) => Sketch

// Every place is seen through the same brass porthole
const porthole = (lit: boolean, hue: Hue, tone: Tone | Paint) => new Sketch(32)
  .fill(disc(CX, CY, 14.4), lit ? 'spark' : 'brass', { bevel: 2, lift: lit ? 0.1 : 0 })
  .fill(disc(CX, CY, 12.2), hue, { flat: typeof tone === 'function' ? tone : () => tone })

const inGlass = (shape: Shape) => within(shape, GLASS)
const waves = (y: number, lift = 0) => join(curve([[-8, y + 0.4, 1.3], [-3, y - 1.6, 1.4], [2, y, 1.2], [7, y - 1.6, 1.4], [12, y + 0.4, 1.3], [17, y - 1.6, 1.4], [22, y + 0.4, 1.3], [30, y - 1.4, 1.2]]), box(0, y + lift, 32, 32))

const adventure: Emblem = (lit, pose = 0) => {
  const [tilt, drop] = ([[0, 0], [-5, 0.6], [0, 1], [5, 0.6]] as const)[pose]
  const rock = (shape: Shape) => shift(spin(shape, tilt, 16, 24), 0, drop)
  return porthole(lit, 'frost', (_, y) => (y < 10 ? 3 : y < 18 ? 4 : 5))
    .fill(inGlass(oval(9 + pose, 14, 4, 1.8)), 'pearl', { flat: 5, seam: false })
    .fill(rock(box(15, 1.4, 16.8, 23)), 'wood', { bevel: 1.2 })
    .fill(rock(poly([[14, 3.6], [14, 18.6], [5.6, 18.6], [9, 11]], 0.4)), 'cream', { bevel: 3, lift: 0.06 })
    .fill(rock(poly([[17.8, 2.8], [23, 8], [25.8, 13.4], [26, 18.6], [17.8, 18.6]], 0.3)), 'coral', { bevel: 4 })
    .stamp(18, 9 + Math.round(drop), ['#######', '       ', '        ', '########'], { '#': 'coral5' })
    .fill(rock(poly([[4.4, 20], [27.6, 20], [24.4, 25.6], [7.6, 25.6]], 0.6)), 'wood', { bevel: 2.6 })
    .fill(rock(box(4, 19.4, 28, 21.6, 0.8)), 'brass', { bevel: 1.4 })
    .fill(inGlass(shift(waves(25.4), pose * 2.4, 0)), 'tide', { bevel: 2, lift: 0.12 })
}

const arena: Emblem = (lit, pose = 0) => {
  const swing = [45, 58, 36, 45][pose]!
  const sketch = porthole(lit, 'crimson', (x, y) => (Math.abs(x - CX) + Math.abs(y - CY) < 8 ? 2 : 1))
  for (const side of [-swing, swing]) {
    const tilt = (shape: Shape) => spin(shape, side, 16, 16)
    sketch
      .fill(tilt(poly([[16, -3], [18.4, 0.6], [18.4, 20], [13.6, 20], [13.6, 0.6]])), 'steel', { bevel: 2.4, lift: 0.14 })
      .fill(tilt(box(16.1, 1, 20, 20)), 'steel', { flat: 2, seam: false, clip: tilt(box(16.1, 0, 18.3, 20)) })
      .fill(tilt(box(14.8, 22, 17.2, 28.4)), 'wood', { bevel: 1.4 })
      .fill(tilt(box(10.8, 19.8, 21.2, 22.8, 1.2)), 'brass', { bevel: 1.8, lift: 0.06 })
      .fill(tilt(disc(16, 29, 1.8)), side < 0 ? 'crimson' : 'tide', { bevel: 1.6 })
  }
  if (pose === 2) sketch.fill(star(16, 15, 8, 8, 2.6), 'spark', { flat: 5 })
  if (pose === 3) sketch.fill(star(16, 15, 4, 5, 1.2), 'lumen', { flat: 5, seam: false })
  return sketch
}

// Two sides, one bolt between them
const duels: Emblem = (lit, pose = 0) => {
  const half = within(oval(CX, CY, 9.6, 10), box(0, 0, 14.6, 32))
  const lean = [0, 1, -1, 0][pose]!
  const bolt = poly([[17.4, 0.8], [21.8, 0.8], [17.4, 13], [21.6, 13], [12.4, 31.2], [14.8, 18.4], [10.8, 18.4]], 0.2)
  return porthole(lit, 'night', pose === 2 ? 3 : 1)
    .fill(inGlass(shift(half, -lean, 0)), 'crimson', { bevel: 5, lift: 0.04 })
    .fill(inGlass(shift(mirror(half, 16), 1.4 + lean, 0)), 'tide', { bevel: 5, lift: 0.04 })
    .stamp(8 - lean, 14, ['ww  ', ' ww ', '  w '], { w: 'cream5' })
    .stamp(21 + lean, 14, ['  ww', ' ww ', ' w  '], { w: 'cream5' })
    .stamp(9 - lean, 21, pose === 2 ? ['wwww', 'wwww'] : ['www ', '   w'], { w: 'cream5' })
    .stamp(21 + lean, 21, pose === 2 ? ['wwww', 'wwww'] : [' www', 'w   '], { w: 'cream5' })
    .fill(pose === 1 ? scale(shift(bolt, 2, 2), 0.88) : bolt, 'spark', pose === 2 ? { flat: 5 } : { bevel: 3, lift: 0.12 })
}

const FLAGS = [
  [[16.7, 0.8], [23.4, 2.4], [16.7, 4.6]],
  [[16.7, 0.8], [20, 2], [24, 1], [23, 4], [19.6, 4.8], [16.7, 4.2]],
  [[16.7, 0.8], [20, 0.4], [24.4, 2.6], [22.8, 5.4], [19.8, 3.8], [16.7, 4.6]],
  [[16.7, 0.8], [20.4, 1.8], [22.6, 4.4], [19.6, 5.2], [16.7, 4.6]],
] as const
const tower: Emblem = (lit, pose = 0) => porthole(lit, 'gloom', (_, y) => (y < 9 ? 0 : y < 17 ? 1 : 2))
  .stamp(7, 10, pose % 2 ? [' #', '  ', '# ', '  ', '  '] : ['# ', '  ', '  ', '  ', ' #'], { '#': 'lumen5' })
  .stamp(23, 8, pose > 1 ? ['   ', '#  ', '   ', '  #'] : ['  #', '   ', '   ', '#  '], { '#': 'lumen5' })
  .fill(inGlass(disc(23.4, 14.4, 2.6)), 'lumen', { bevel: 2.4, lift: 0.12 })
  .fill(poly([[11.4, 12], [20.6, 12], [22.6, 29], [9.4, 29]], 0.2), 'steel', { bevel: 4, lift: -0.02 })
  .fill(join(box(9, 8.6, 23, 13, 0.6), box(9, 5.4, 12.6, 10), box(14.2, 5.4, 17.8, 10), box(19.4, 5.4, 23, 10)), 'steel', { bevel: 2, lift: 0.08 })
  .fill(box(15.3, 0.4, 16.7, 6), 'wood', { flat: 3 })
  .fill(poly(FLAGS[pose], 0.2), 'crimson', { bevel: 1.8, lift: 0.1 })
  .fill(join(disc(16, 17, 1.7), box(14.3, 17, 17.7, 20.4)), 'spark', { flat: ([5, 3, 5, 4] as const)[pose] })
  .stamp(15, 17, pose === 2 ? ['oo', 'oo', 'oo'] : [], { o: 'night1' })
  .stamp(12, 23, ['##', '  ', '  '], { '#': 'steel1' })
  .stamp(18, 21, ['##', '  ', '  '], { '#': 'steel1' })
  .fill(inGlass(waves(27)), 'tide', { bevel: 2, lift: 0.04 })

// Somebody large looks up at a small bell
const deep: Emblem = (lit, pose = 0) => {
  const [sway, open, glance] = ([[0, 4.8, 0], [1, 5.6, 1.4], [0, 6.4, 0], [-1, 1.4, -1.4]] as const)[pose]
  const eye = within(disc(16, 33 - open, 11), disc(16, 11 + open, 11))
  const bell = (shape: Shape) => shift(shape, sway, 0)
  return porthole(lit, 'night', (_, y) => (y < 9 ? 3 : y < 14 ? 2 : 1))
    .fill(inGlass(oval(16, 27, 13, 12)), 'gloom', { bevel: 5, lift: -0.12 })
    .fill(inGlass(eye), 'spark', { bevel: 3, lift: 0.04 })
    .fill(within(disc(16 + glance, 22, 4.2), eye), 'ember', { flat: 4, seam: false })
    .fill(within(oval(16 + glance, 22, 1.4, 4.4), eye), 'night', { flat: 0, seam: false })
    .fill(bell(box(15.4, 0, 16.6, 6)), 'cream', { flat: 3 })
    .fill(bell(join(oval(16, 8.6, 4, 4.4), poly([[12, 8.6], [20, 8.6], [21.4, 14], [10.6, 14]], 0.4))), 'brass', { bevel: 2.4, lift: 0.1 })
    .fill(bell(disc(16, 10, 1.9)), 'spark', { flat: 5 })
}

const encounter: Emblem = (lit, pose = 0) => {
  const glance = [0, -1.4, 1.4, 0][pose]!
  const blade = (foot: number, tip: number, top: number) => curve([[foot, 30, 2], [foot + (tip - foot) * 0.35, 21, 1.8], [tip, top, 0.4]])
  const sketch = porthole(lit, 'bloom', (_, y) => (y < 12 ? 1 : 0))
  for (const [foot, tip, top] of [[11, 9.4, 2.4], [21, 23, 2.4], [16, 15.4, 4]] as const) sketch.fill(blade(foot, tip, top), 'bloom', { bevel: 2, lift: -0.06 })
  sketch.fill(oval(16, 18.6, 8.6, 8.4), 'gloom', { bevel: 6, lift: 0.04 })
  for (const x of [12.2, 19.8]) {
    if (pose === 3) sketch.fill(box(x - 2.6, 16.4, x + 2.6, 17.6), 'night', { flat: 0, seam: false })
    else sketch.fill(oval(x, 16, 2.8, 3.4), 'spark', { bevel: 3, lift: 0.2, seam: false }).fill(oval(x + glance, 16.2, 1, 2.2), 'night', { flat: 0, seam: false })
  }
  for (const [foot, tip, top] of [[8, 5.4, 13], [24, 26.6, 13], [10.4, 8, 18.6], [21.6, 24, 18.6], [13.4, 11.6, 21.4], [18.6, 20.4, 21.4], [16, 16.4, 20.4]] as const) sketch.fill(inGlass(blade(foot, tip, top)), 'bloom', { bevel: 2, lift: 0.1 })
  return sketch
}

const FIN = poly([[8, 17], [2.6, 13.6], [4, 20.6], [8.6, 23]], 0.4)
const collection: Emblem = (lit, pose = 0) => porthole(lit, 'gale', (_, y) => (y < 14 ? 1 : 2))
  .fill(inGlass(oval(16, 31, 8, 6)), 'tide', { bevel: 4, lift: -0.1 })
  .fill(join(spin(FIN, [0, 34, -8, 34][pose]!, 9, 20), mirror(spin(FIN, [0, -8, 34, 34][pose]!, 9, 20), 16)), 'brass', { bevel: 2, lift: 0.06 })
  .fill(oval(16, 19.6, 9.4, 7.8), 'tide', { bevel: 5, lift: 0.06 })
  .fill(join(oval(16, 10.6, 8, 3.2), oval(16.4, 7.6, 5, 3), disc(18.6, 4, 2)), 'coral', { bevel: 4, lift: 0.06 })
  .stamp(9, 11, ['   #######', ' ##       '], { '#': 'cream4' })
  .stamp(13, 7, ['  #####', '##     '], { '#': 'cream4' })
  .fill(oval(16, 23, 4.4, 2.8), 'cream', { bevel: 2.4, seam: false, lift: 0.12 })
  .stamp(10, 17, pose === 3 ? ['          ', 'oo      oo', '          '] : ['wo      wo', 'oo      oo', 'oo      oo'], { o: 'night0', w: 'pearl5' })
  .stamp(15, 21, ['##'], { '#': 'night0' })

const paw = join(oval(17.8, 16.6, 4.4, 3.6), disc(12.8, 12.4, 1.9), disc(16, 9.2, 2), disc(20, 9.2, 2), disc(22.8, 12.4, 1.9))
const almanac: Emblem = (lit, pose = 0) => {
  // The cover turns on its spine and looks narrower
  const share = [1, 0.8, 0.48, 0.72][pose]!
  const turned = (shape: Shape): Shape => (x, y) => shape(8 + (x - 8) / share, y) * share
  const sketch = porthole(lit, 'night', 1)
    .fill(box(8, 6, 26, 28.4, 1.4), 'bloom', { bevel: 2, lift: -0.24 })
    .fill(box(9.4, 24, 25.4, 27.4, 0.6), 'cream', { bevel: 1.8, lift: 0.1 })
  if (pose) sketch.fill(box(8, 5.4, 24.6, 25.4, 0.8), 'cream', { bevel: 2, lift: 0.1 }).stamp(18, 10, ['ooooo', '     ', 'oooo ', '     ', 'ooooo'], { o: 'stone3' })
  return sketch
    .fill(turned(box(6.6, 4.6, 24.6, 25.4, 1.6)), 'bloom', { bevel: 2.2, lift: [0.04, 0.1, -0.06, 0][pose] })
    .fill(box(6.6, 4.6, 10.4, 25.4, 1.2), 'bloom', { bevel: 1.8, lift: -0.18 })
    .fill(turned(shift(scale(paw, 0.82), 2.8, 4.4)), 'lumen', { bevel: 3, lift: 0.14 })
    .fill(turned(join(box(20.6, 4.6, 23.4, 11), poly([[20.6, 10], [23.4, 10], [23.4, 13], [22, 11.6], [20.6, 13]]))), 'crimson', { bevel: 1.4, lift: 0.1 })
}

const QUILL = [[0, 0], [-1, 4], [2, 3], [1, 1]] as const
const LAST_LINE = ['oooooo', '', 'ooo', 'oooooo']
const journal: Emblem = (lit, pose = 0) => {
  const [dx, dy] = QUILL[pose]
  return porthole(lit, 'wood', (_, y) => (y < 16 ? 1 : 2))
    .fill(join(box(5.4, 9, 16, 25.4, 1), box(4.8, 10, 16, 26)), 'cream', { bevel: 3, lift: 0.12 })
    .fill(join(box(16, 9, 26.6, 25.4, 1), box(16, 10, 27.2, 26)), 'cream', { bevel: 3, lift: 0.06 })
    .stamp(7, 12, ['   # ooo', '# #     ', ' #   ooo', '        ', '   # ooo', '# #     ', ' #   oo '], { '#': 'bloom2', o: 'stone3' })
    .stamp(18, 19, ['oooo  ', '      ', LAST_LINE[pose]!], { o: 'stone3' })
    .fill(shift(poly([[17, 19.6], [18.8, 13], [27, 1.6], [29.4, 5.4], [23.4, 15.4]], 0.4), dx, dy), 'tide', { bevel: 3, lift: 0.14 })
    .fill(shift(stroke([[16.6, 20.6, 0.5], [26, 6, 0.5]]), dx, dy), 'frost', { flat: 5, seam: false })
}

// Somebody small runs on the spot, and the wheel goes round under it
const RUNNER = [
  '          xx   xx ',
  '         xaax xaax',
  '         xaaaxaaax',
  ' xx     xaaaaaaaabx',
  'xaax xxxxaaaaoaaobx',
  'xabxxaaaabaaaoaaobx',
  ' xabaaaaabbaaaaaabx',
  '  xbbaaabbbbbwwwwbx',
  '   xbbbbbbcbbwoowx',
  '   xccbbbcccxxxxx',
]
const LEGS = [
  ['   xxccxxxccxx', '    xccx xccx'], ['  xccxxxxxxxccx', ' xccx       xccx'],
  ['   xxxccxccxxx', '     xccxccx'], ['   xccxxxxxccx', '  xccx     xccx'],
] as const
const FUR = { a: 'gale4', b: 'gale3', c: 'gale2', x: 'gale-', w: 'cream5', o: 'night0' } as const
const mill: Emblem = (lit, pose = 0) => millWheel(porthole(lit, 'coral', (_, y) => (y < 9 ? 3 : y < 15 ? 4 : 5)), 16, 21, 9.6, pose * -11.25)
  .fill(disc(16, 21, 4.4), 'wood', { bevel: 2, lift: 0.16 })
  .fill(disc(16, 21, 1.9), 'brass', { bevel: 1.8, lift: 0.16 })
  .stamp(7, pose % 2 ? -1 : 0, [...RUNNER, ...LEGS[pose]], FUR)
  .fill(inGlass(shift(waves(26), pose * 2.4, 0)), 'tide', { bevel: 2, lift: 0.12 })

// An iron lid on a hinge, for places that are still shut
const LID_OPEN = [1, 0.86, 0.5, 0.16] as const
function lid(pose: Pose) {
  const share = LID_OPEN[pose]
  const turned = (shape: Shape): Shape => (x, y) => shape(4 + (x - 4) / share, y) * share
  const bolts = join(...[45, 135, 225, 315].map((turn) => spin(disc(CX + 10, CY, 1.2), turn, CX, CY)))
  return porthole(false, 'night', 0)
    .fill(turned(disc(CX, CY, 12.6)), 'steel', { bevel: 3, lift: -0.16 - pose * 0.05 })
    .fill(turned(cut(disc(CX, CY, 8.4), disc(CX, CY, 7.2))), 'steel', { flat: 1, seam: false })
    .fill(turned(box(CX - 6, CY - 1.4, CX + 6, CY + 1.4, 0.6)), 'steel', { bevel: 1.6, lift: 0.04 })
    .fill(turned(bolts), 'brass', { bevel: 1.2 })
    .fill(join(box(2, CY - 6, 5, CY - 2.4, 0.6), box(2, CY + 2.4, 5, CY + 6, 0.6)), 'brass', { bevel: 1.4 })
}

// Light around a porthole where something waits
const beacon = () => {
  const middle = 22
  // None downwards, the name hangs there
  const rays = join(...[0, 1, 5, 6, 7, 8, 9, 10, 11].map((i) => spin(box(middle + 17.4, middle - 0.9, middle + (i % 2 ? 19.6 : 21.4), middle + 0.9, 0.4), i * 30, middle, middle)))
  return new Sketch(44).fill(rays, 'spark', { flat: 4 }).toCanvas()
}

const strip = (draw: (pose: Pose) => Sketch) => () => {
  const canvas = new Canvas(32 * POSES, 32)
  for (let pose = 0; pose < POSES; pose += 1) canvas.paste(draw(pose as Pose).tidy().outline().toCanvas(), 32 * pose, 0)
  return canvas
}

const places: Record<string, Emblem> = { adventure, arena, duels, tower, deep, encounter, collection, almanac, journal, mill }
export const emblem: Record<string, () => Sketch | Canvas> = {
  ...Object.fromEntries(Object.entries(places).flatMap(([name, draw]) => [
    [name, () => draw(false)], [`${name}-lit`, () => draw(true)],
    [`${name}-life`, strip((pose) => draw(false, pose))], [`${name}-life-lit`, strip((pose) => draw(true, pose))],
  ])),
  lid: strip(lid), beacon,
}
