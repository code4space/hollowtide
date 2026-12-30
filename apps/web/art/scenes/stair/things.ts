import { hex, type RGB } from '../../kit/color.ts'
import { clamp } from '../../kit/math.ts'
import { strand } from '../glade/strand.ts'
import { fbm, noise, random, spot } from '../kit/chance.ts'
import { bayer, mix, pick } from '../kit/color.ts'
import { curve, type Layer, type Point } from '../kit/layer.ts'
import { piece, type Piece } from '../title/sheet.ts'
import { FLAME, INK, IRON, LIP, MOSS, ROOT, STONE, WATER } from './palette.ts'

const { PI, cos, sin, hypot, round } = Math

// ---- Lamps, as large as they are deep ----

// A cage of iron around a glass that keeps the water out. Its foot stands on the step
const LAMP_ROWS: Record<string, readonly string[]> = {
  a: [
    '....ii....', '...i..i...', '....ii....', '..iIIIIi..', '.iIIIIIIi.', '.ighhggfi.', 'ig.hffg.gi', 'igihffgigi', 'igihwffigi', 'igifwffigi', 'igifffgigi', '.ig.ffggi.', '.iggggggi.', '..iIIIIi..', '.iiiiiiii.', '..i....i..',
  ],
  b: ['...ii...', '..i..i..', '..iIIi..', '.iIIIIi.', '.ihffgi.', 'igifwigi', 'igifwigi', '.igffgi.', '..iIIi..', '.i.ii.i.'],
  c: ['..ii..', '.iIIi.', 'ihffgi', 'igfwgi', '.iffi.', '.iiii.'],
  d: ['.ii.', 'ifwi', 'iffi', '.ii.'],
}
const LIT: Record<string, RGB> = { i: IRON[1]!, I: IRON[3]!, g: FLAME[0]!, h: FLAME[3]!, f: FLAME[2]!, w: FLAME[4]! }
const DEAD: Record<string, RGB> = { i: IRON[1]!, I: IRON[3]!, g: WATER[3]!, h: WATER[6]!, f: WATER[2]!, w: WATER[4]! }
const lamps = Object.entries(LAMP_ROWS).flatMap(([name, rows]): Piece[] => {
  const [width, height] = [rows[0]!.length, rows.length]
  const foot: Point = [width / 2, height]
  const flame: Point = [0, -round(height * 0.44)]
  return [
    piece(`lamp-${name}`, width, height, foot, (layer) => layer.sprite(rows, LIT, 0, 0), { flame: [flame] }),
    piece(`lamp-${name}-out`, width, height, foot, (layer) => layer.sprite(rows, DEAD, 0, 0)),
  ]
})

// What you set on the water: a reed boat with a light in it
const float = piece('float', 18, 16, [9, 12], (layer) => layer.sprite([
  '........h.........', '.......hf.........', '.......wff........', '......hwwf........', '......fwwfh.......', '.......fwf........', '....iiigggiii.....', '...iIIIIIIIIIi....', 'ir.iIIhhhhhIIi.ri.', '.rrRIIIIIIIIIRrri.', '..rRRRRRRRRRRRri..', '...rrRRRRRRRrri...', '.....rrrrrrr......',
], { ...LIT, r: hex('#5a4636'), R: hex('#a88a5a') }, 0, 0), { flame: [[0, -8]] })

// ---- The stone that rises under a guest ----

const DRUM = { rx: 66, ry: 17, high: 17 }
const carving = (rounds: number): Point[] => Array.from({ length: 300 }, (_, i) => {
  const t = i / 299
  const angle = 0.6 + t * rounds * PI * 2
  const reach = t ** 0.8 * 0.74
  return [cos(angle) * reach * DRUM.rx, sin(angle) * reach * DRUM.ry]
})
const SPIRAL = carving(3)
function drawDrum(layer: Layer, cx: number, cy: number) {
  const { rx, ry, high } = DRUM
  layer.fill(cx - rx, cy, cx + rx, cy + ry + high, (x, y) => {
    const u = (x - cx) / rx
    if (Math.abs(u) > 1) return undefined
    const down = y - cy - ry * Math.sqrt(1 - u * u)
    if (down < 0 || down > high) return undefined
    const joint = Math.abs(((Math.asin(u) / PI) * 9 + 20) % 1) < 0.05 || Math.abs(down - 8) < 0.6
    const tone = 0.42 - u * 0.12 + (fbm(x / 6, y / 4, 6) - 0.5) * 0.4 - (joint ? 0.16 : 0) + (down < 1.4 ? 0.3 : 0) + down * 0.012
    return down > high - 3 ? mix(pick(STONE, tone), LIP, 0.4) : mix(pick(STONE, tone), WATER[6]!, 0.22 + down * 0.012)
  })
  const cut = new Set(SPIRAL.map(([x, y]) => `${round(cx + x)} ${round(cy + y)}`))
  layer.ellipse(cx, cy, rx, ry, (x, y) => {
    const [u, v] = [(x - cx) / rx, (y - cy) / ry]
    const reach = hypot(u, v)
    const rim = reach > 0.94 ? 0.2 : reach > 0.84 && reach < 0.88 ? -0.2 : 0
    const slabs = reach > 0.88 && Math.abs(((Math.atan2(v, u) / PI) * 7 + 20) % 1) < 0.05 ? -0.2 : 0
    const tone = 0.56 - v * 0.05 + rim + slabs + (fbm(x / 8, y / 3, 14) - 0.5) * 0.36 + (spot(round(x / 7), round(y / 3), 3) - 0.5) * 0.06
    // Wet, so it shines where the light lies
    const shine = noise(x / 13, y / 2.2, 41) > 0.72 ? 0.12 : 0
    if (cut.has(`${x} ${y}`)) return pick(STONE, 0.24)
    if (cut.has(`${x} ${y - 1}`)) return pick(STONE, tone + 0.18)
    const color = pick(STONE, clamp(tone + shine))
    return noise(x / 5, y / 2.4, 77) > 0.8 && reach > 0.5 ? mix(color, MOSS[2]!, 0.55) : color
  })
}
const drum = piece('drum', 140, 60, [70, 20], (layer) => drawDrum(layer, 70, 20), { spiral: SPIRAL.filter((_, i) => i % 2 === 0) })

// ---- Roots of the marsh ----

function hangingRoot(seed: string, long: number, wide: number): Piece {
  const next = random(seed)
  const width = 60
  const lean = (next() - 0.5) * 16
  const path: Point[] = [[30, -4], [30 + lean * 0.3 + 4, long * 0.3], [30 + lean - 3, long * 0.66], [30 + lean, long]]
  const hairs = Array.from({ length: 5 + Math.floor(long / 26) }, () => {
    const at = 0.1 + next() * 0.76
    const [x, y] = curve(path, 20)[Math.floor(at * 60)]!
    const side = next() < 0.5 ? -1 : 1
    const down = 10 + next() * long * 0.3
    return [[x, y], [x + side * (4 + next() * 5), y + down * 0.4], [x + side * (3 + next() * 9), y + down]] as Point[]
  })
  return piece(`root-${seed}`, width, long + 30, [30, 0], (layer) => {
    for (const hair of hairs) layer.line(curve(hair, 8), (_, y) => pick(ROOT, 0.5 + (y / long) * 0.24), 1)
    strand(layer, { path, girth: [wide, wide * 0.72, wide * 0.4, 0.8], seed: long, shade: 0.1, moss: 0.24 }, ROOT, MOSS)
    // The deeper it hangs, the more light it gets
    layer.each((color, x, y) => (layer.has(x, y + 1) ? undefined : mix(color, LIP, 0.12 + 0.3 * (y / long))))
  }, { tip: [[round(lean), long]] })
}
const roots = ([['a', 86, 4.6], ['b', 58, 3.4], ['c', 122, 5.4], ['d', 40, 2.6], ['e', 150, 6]] as const).map(([seed, long, wide]) => hangingRoot(seed, long, wide))

// Black before the eye, at both sides of the view
const HIGHEST = 440
const NEAR: readonly { name: string; paths: readonly { path: readonly Point[]; girth: readonly number[] }[] }[] = [
  { name: 'near-a', paths: [{ path: [[26, -6], [38, 60], [22, 130], [34, 210], [20, 300], [32, 376], [14, 450]], girth: [22, 15, 13, 15, 19, 17, 27] }, { path: [[44, -6], [62, 40], [54, 96], [70, 150]], girth: [10, 6, 4, 1] }, { path: [[30, 190], [58, 236], [92, 260], [112, 296], [134, 312]], girth: [9, 8, 6, 3, 0.8] }] },
  { name: 'near-b', paths: [{ path: [[14, -6], [26, 40], [18, 88], [30, 126]], girth: [12, 7, 4, 1] }, { path: [[34, -6], [44, 26], [40, 62]], girth: [6, 3, 1] }, { path: [[4, -6], [8, 60], [2, 140], [10, 190]], girth: [9, 7, 5, 1] }] },
]
const near = NEAR.map(({ name, paths }) => piece(name, 140, HIGHEST, [0, 0], (layer) => {
  for (const [i, { path, girth }] of paths.entries()) strand(layer, { path, girth, seed: i + 60, shade: 0.24, moss: 0.1 }, ROOT, MOSS)
  layer.each((color, x, y) => mix(color, INK, 0.5 + (bayer(x, y) - 0.5) * 0.06))
}))

export const THINGS: readonly Piece[] = [...lamps, float, drum]
export const ROOTS: readonly Piece[] = [...roots, ...near]
