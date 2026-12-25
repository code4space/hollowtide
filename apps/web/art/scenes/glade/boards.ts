import { hex, type RGB } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { BRASS, frame, NIGHT, ROPE, streaks, type Paint, type Spot } from '../../ui/kit.ts'
import { tones } from '../kit/color.ts'
import type { Point } from '../kit/layer.ts'
import { saveImage } from '../title/sheet.ts'

const MIDDLE = 32
const SHADOW = 2
const sizeOf = ([top, side, foot]: readonly [number, number, number]) => ({ width: side * 2 + MIDDLE, height: top + foot + MIDDLE, shadow: SHADOW })
const lit = ({ side }: Spot) => side === 'top' || side === 'left'
const fromCorner = ({ left, right, top, bottom }: Spot): Point => [Math.min(left, right), Math.min(top, bottom)]

function dots(path: readonly Point[]) {
  const seen = new Set<string>()
  path.forEach(([x, y], i) => {
    const [px, py] = path[i - 1] ?? [x, y]
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x - px), Math.abs(y - py)) * 2))
    for (let s = 0; s <= steps; s++) seen.add(`${Math.round(px + ((x - px) * s) / steps)},${Math.round(py + ((y - py) * s) / steps)}`)
  })
  return seen
}

// Night glass with a piece of a star chart in each corner. Slices 15, 24, 17
const CHART = [15, 24, 17] as const
const NIGHT_EDGE: Record<Spot['side'], RGB> = { top: BRASS[4]!, left: BRASS[3]!, right: BRASS[2]!, bottom: BRASS[1]! }
const LINES = { near: hex('#4c4483'), far: hex('#3a3369') }
const FIGURE = [[8, 11], [13, 6], [19, 8], [22, 5]] as const
const FIGURE_LINES = dots(FIGURE)

function cornerPlate(spot: Spot): Paint | undefined {
  const [x, y] = fromCorner(spot)
  if (spot.depth < 1 || x > 6 || y > 6 || x + y > 7) return undefined
  if (x + y === 7) return NIGHT[0]!
  if (x === 3 && y === 3) return BRASS[0]!
  if (x === 2 && y === 3) return BRASS[1]!
  const up = spot.top < spot.bottom
  return spot.depth === 1 ? BRASS[up ? 5 : 2]! : BRASS[up ? 4 : 3]!
}

// Two orbits, somebody on each
const WANDERERS = ['11,9', '11,10', '12,9', '12,10', '4,9']
function orbits([x, y]: Point): RGB | undefined {
  if (WANDERERS.includes(`${x},${y}`)) return x === 12 || y === 10 ? BRASS[2]! : BRASS[5]!
  const reach = Math.hypot(x - 2, y - 2)
  if (Math.abs(reach - 12) < 0.5) return LINES.near
  return Math.abs(reach - 7) < 0.5 ? LINES.far : undefined
}
function figure([x, y]: Point): RGB | undefined {
  if (FIGURE.some(([sx, sy], i) => i % 2 === 1 && Math.abs(x - sx) + Math.abs(y - sy) === 1)) return LINES.near
  if (FIGURE.some(([sx, sy]) => x === sx && y === sy)) return hex('#cfc6f2')
  return FIGURE_LINES.has(`${x},${y}`) ? LINES.far : undefined
}

const chart = (): Canvas => frame(sizeOf(CHART), (spot) => {
  const { depth, side } = spot
  if (depth === 0) return NIGHT[0]!
  const plate = cornerPlate(spot)
  if (plate) return plate
  if (depth === 1) return NIGHT_EDGE[side]
  if (depth === 2) return NIGHT[0]!
  if (depth === 3) return side === 'top' ? hex('#453d70') : side === 'left' ? hex('#322b56') : NIGHT[2]!
  const at = fromCorner(spot)
  const sameSides = spot.left < spot.right === spot.top < spot.bottom
  const drawn = at[0] < CHART[1] && at[1] < CHART[0] ? (sameSides ? orbits : figure)(at) : undefined
  return drawn ?? NIGHT[2]!
})

// Dark coral behind a brass edge with enamel. Slices 12, 24, 20
const CORAL = [12, 24, 20] as const
const ENAMEL = tones('#a63a3a', '#d95a4c', '#f0705c', '#ffb59a')
const REEF = tones('#6d1f2f', '#8f2f38', '#b8483f')

const rivet = (x: number, y: number): RGB | undefined => {
  if (Math.hypot(x - 1.5, y - 1.5) > 2) return undefined
  if (x + y < 2) return BRASS[6]!
  return x + y < 4 ? BRASS[5]! : x + y === 4 ? BRASS[2]! : BRASS[1]!
}
// A branch of coral, cut into the plate
const BRANCH = [
  '.....#.......',
  '.#...#..#....',
  '.#.#.##.#..#.',
  '.##..#.##.#..',
  '..#.##.#..#.#',
  '#.###.##.##.#',
  '.#..#.#.##.#.',
  '..#.###.#.##.',
  '...##.####...',
  '....####.....',
]
// Grows out of the foot, once on either side
function branch({ left, right, top, bottom }: Spot): RGB | undefined {
  if (bottom > top) return undefined
  const [x, y] = [Math.min(left, right) - 9, BRANCH.length - 1 - (bottom - 8)]
  const before = left < right ? -1 : 1
  const cut = (dx: number, dy: number) => BRANCH[y + dy]?.[x + dx] === '#'
  if (cut(0, 0)) return REEF[1]!
  return cut(before, 0) || cut(0, -1) ? REEF[2]! : undefined
}

const coral = (): Canvas => frame(sizeOf(CORAL), (spot) => {
  const { depth, side, x, y } = spot
  const bright = lit(spot)
  if (depth === 0) return BRASS[0]!
  if (depth === 1) return bright ? BRASS[6]! : BRASS[2]!
  if (depth === 2) return side === 'bottom' ? BRASS[1]! : bright ? BRASS[5]! : BRASS[3]!
  const [cx, cy] = fromCorner(spot)
  if (cx < 9 && cy < 9 && cx + cy < 15) {
    // Light comes from the same side on every rivet
    const head = rivet(spot.left < spot.right ? cx - 3 : 6 - cx, spot.top < spot.bottom ? cy - 3 : 6 - cy)
    return head ?? (cx === 8 || cy === 8 || cx + cy === 14 ? BRASS[1]! : cx === 7 || cy === 7 ? BRASS[3]! : BRASS[4]!)
  }
  if (depth === 3) return bright ? BRASS[1]! : BRASS[2]!
  if (depth === 4) return bright ? ENAMEL[0]! : ENAMEL[2]!
  if (depth === 5) return GLOSS.has(side === 'top' || side === 'bottom' ? x : y) && bright ? ENAMEL[3]! : ENAMEL[2]!
  if (depth === 6) return bright ? ENAMEL[1]! : ENAMEL[0]!
  if (depth === 7) return bright ? BRASS[5]! : BRASS[1]!
  return branch(spot) ?? REEF[0]!
})
const GLOSS = new Set([11, 12, 13, 14, 16])

// A slab of the Held Tide in a driftwood rim. Slices 13, 24, 18
const SLAB = [13, 24, 18] as const
const DRIFT = tones('#1b1829', '#4a414b', '#74675f', '#96866f', '#b5a484', '#d9cca6')
const WATER = { shade: hex('#0c2430'), deep: hex('#12323f'), soft: hex('#174855'), line: hex('#1f6f78'), foam: hex('#e4f5dc') }
const RIM = 5
const across = streaks('drift-c', 80, 5, 9, [-1, 1], [8, 26])
const down = streaks('drift-d', 63, 5, 7, [-1, 1], [8, 22])
const LASHING = ['obaco', 'oacbo', 'ocbao']
const STRANDS: Record<string, RGB> = { o: ROPE[0]!, a: ROPE[1]!, b: ROPE[2]!, c: ROPE[4]! }

function driftwood({ x, y, left, right, top, bottom, depth }: Spot): RGB {
  if (depth === 0) return DRIFT[0]!
  const beam = Math.min(top, bottom) <= RIM
  const [end, inwards] = beam ? [Math.min(left, right), top < bottom ? top : RIM + 1 - bottom] : [9, left < right ? left - 1 : RIM + 1 - right]
  if (beam && end > 6 && end < 12) return STRANDS[LASHING[inwards % 3]![end - 7]!]!
  if (inwards >= RIM) return DRIFT[1]!
  if (beam && end === 1) return DRIFT[inwards % 2 ? 4 : 2]!
  if (beam && end === 2) return DRIFT[2]!
  const vein = beam ? across(x, inwards) : down(y, inwards)
  return DRIFT[(inwards === 1 ? 4 : inwards === RIM - 1 ? 2 : 3) + vein]!
}

// The surface goes up and down by one pixel
const SURFACE = [1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1]
const SWELL = [2, 2, 1, 1, 0, 0, 0, 1, 1, 2, 2, 2, 2, 2, 2, 2]
// The wave that stands still
const HELD = [
  '.....####.......',
  '...##....##.....',
  '..#........##...',
  '..#.##.......#..',
  '..##..#.......#.',
  '......#........#',
  '.....#..........',
  '..###...........',
]

const slab = (): Canvas => frame({ ...sizeOf(SLAB), cuts: [1, 2, 2, 1], worn: ({ top, bottom }) => (Math.min(top, bottom) > RIM + 1 ? 1 : 0) }, (spot) => {
  const { x, left, right, top, bottom } = spot
  if (Math.min(left, right, top, bottom) <= RIM) return driftwood(spot)
  const deep = top - RIM - 1 - SURFACE[x % 16]!
  if (deep < 0) return WATER.shade
  if (deep === 0) return WATER.foam
  if (deep === 1) return WATER.line
  if (left === RIM + 1) return WATER.shade
  if (deep === 2 || right === RIM + 1) return WATER.soft
  const up = bottom - RIM - 3
  if (left >= SLAB[1] && up === 2 - SWELL[(x - SLAB[1]) % 16]!) return WATER.line
  return HELD[HELD.length - 1 - up]?.[left - RIM - 3] === '#' ? WATER.line : WATER.deep
})

export function drawBoards() {
  for (const [name, slices, draw] of [['chart', CHART, chart], ['coral', CORAL, coral], ['tide', SLAB, slab]] as const) {
    const { width, height } = sizeOf(slices)
    saveImage(`glade/board-${name}`, width, height, (layer) => layer.paste(draw(), 0, 0))
  }
}
