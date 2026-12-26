import type { Glyph, Particle } from './particles'

type Rect = readonly [x: number, y: number, width: number, height: number]

// Row by row, so large shapes keep small pixels
const rows = (reach: number, halfAt: (y: number) => number): Rect[] =>
  Array.from({ length: reach * 2 + 1 }, (_, i) => {
    const half = Math.round(halfAt(i - reach))
    return [-half, i - reach, half * 2 + 1, 1] as const
  })
const round = (reach: number) => rows(reach, (y) => Math.sqrt(reach * reach - y * y))
const hollow = (reach: number): Rect[] => round(reach).flatMap(([x, y, width], i, all) => {
  const inner = Math.min(all[i - 1]?.[2] ?? 0, all[i + 1]?.[2] ?? 0) - 2
  const edge = inner > 0 ? (width - Math.min(inner, width - 2)) / 2 : 0
  return edge ? [[x, y, edge, 1], [x + width - edge, y, edge, 1]] as const : [[x, y, width, 1]] as const
})
// Four long points, hollow sides
const flare = (reach: number) => rows(reach, (y) => (Math.sqrt(reach) - Math.sqrt(Math.abs(y))) ** 2)

const SHAPES: Record<Glyph, readonly Rect[]> = {
  dot: [[0, 0, 1, 1]],
  drop: [[0, -3, 1, 2], [-1, -1, 3, 3], [0, 2, 1, 1]],
  flame: [[0, -4, 1, 2], [-1, -2, 2, 2], [-2, 0, 4, 2], [-1, 2, 2, 1]],
  leaf: [[-3, 0, 2, 1], [-1, -1, 3, 3], [2, 0, 2, 1]],
  streak: [[-6, 0, 5, 1], [-1, -1, 4, 1], [3, 0, 3, 1]],
  rock: [[-2, -3, 4, 1], [-3, -2, 6, 4], [-2, 2, 4, 1]],
  crystal: [[0, -4, 1, 9], [-4, 0, 9, 1], [-2, -2, 1, 1], [2, -2, 1, 1], [-2, 2, 1, 1], [2, 2, 1, 1]],
  bubble: [[-1, -3, 3, 1], [-1, 3, 3, 1], [-3, -1, 1, 3], [3, -1, 1, 3], [-2, -2, 1, 1], [2, -2, 1, 1], [-2, 2, 1, 1], [2, 2, 1, 1]],
  orb: [[-2, -3, 5, 7], [-3, -2, 7, 5]],
  star: [[0, -5, 1, 11], [-5, 0, 11, 1], [-1, -1, 3, 3]],
  plus: [[-1, -3, 2, 6], [-3, -1, 6, 2]],
  chevron: [[0, -2, 1, 2], [-1, -1, 1, 2], [1, -1, 1, 2], [-2, 0, 1, 2], [2, 0, 1, 2]],
  bar: [[-1, -14, 3, 28]],
  crescent: [[-1, -8, 3, 2], [1, -6, 3, 3], [3, -3, 2, 6], [1, 3, 3, 3], [-1, 6, 3, 2]],
  note: [[-2, 2, 3, 2], [0, -4, 1, 7], [1, -4, 2, 1], [2, -3, 1, 2]],
  pillar: [[-3, -12, 6, 2], [-4, -10, 8, 14], [-3, 4, 6, 2]],
  fang: [[-2, -5, 5, 3], [-1, -2, 3, 4], [0, 2, 1, 3]],
  jaw: [[-2, 3, 5, 3], [-1, -1, 3, 4], [0, -4, 1, 3]],
  petal: [[-1, -2, 2, 1], [-2, -1, 4, 2], [-1, 1, 2, 1]],
  feather: [[-3, 1, 2, 1], [-2, 0, 3, 1], [-1, -1, 4, 1], [1, -2, 2, 1]],
  flake: [[0, -2, 1, 5], [-2, 0, 5, 1]],
  hoop: [[-4, -7, 8, 1], [-4, 6, 8, 1], [-7, -4, 1, 8], [6, -4, 1, 8], [-6, -6, 2, 2], [4, -6, 2, 2], [-6, 4, 2, 2], [4, 4, 2, 2]],
  coin: [[-1, -3, 3, 7], [-2, -2, 5, 5]],
  chip: [[-1, -1, 3, 2], [0, 1, 1, 1]],
  plate: [[-2, -3, 5, 4], [-1, 1, 3, 2], [0, 3, 1, 1]],
  shard: [[0, -4, 1, 3], [-1, -1, 2, 3], [0, 2, 1, 2]],
  dash: [[-2, 0, 4, 1]],
  bolt: [[4, -15, 2, 4], [2, -11, 3, 4], [0, -7, 3, 4], [-3, -3, 8, 2], [2, -1, 3, 4], [0, 3, 3, 4], [-2, 7, 3, 4], [-3, 11, 2, 4]],
  blaze: [[0, -8, 1, 3], [-1, -5, 3, 2], [-2, -3, 4, 2], [-3, -1, 6, 2], [-4, 1, 8, 4], [-3, 5, 6, 2], [-1, 7, 3, 1]],
  boulder: [[-3, -5, 6, 1], [-5, -4, 10, 3], [-6, -1, 12, 4], [-5, 3, 9, 2]],
  ball: round(6),
  ringlet: hollow(6),
  flare: flare(9),
  flareWide: flare(16),
  flareGrand: flare(24),
  puddle: [[-3, 0, 6, 1], [-1, -1, 2, 1]],
}

export function drawParticle(context: CanvasRenderingContext2D, { glyph, color, x, y, size, age, life }: Particle) {
  const rects = SHAPES[glyph]
  const left = life - age
  context.globalAlpha = left < 0.12 ? left / 0.12 : 1
  context.fillStyle = color
  const px = Math.round(x)
  const py = Math.round(y)
  for (let i = 0; i < rects.length; i++) {
    const rect = rects[i]!
    context.fillRect(px + rect[0] * size, py + rect[1] * size, rect[2] * size, rect[3] * size)
  }
}
