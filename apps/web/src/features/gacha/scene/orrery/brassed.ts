import { makeSheet, type Ctx, type Sheet } from '../../../../stage/canvas'
import { dot, TURN } from '../../../../stage/strokes'
import type { Adorn, Line } from '../../approach/materials'

const { sin, cos, max, round, floor, ceil } = Math
const EDGE = [['#6d431f', 3], ['#e9bd58', 4], ['#c99238', 5], ['#6d431f', 6]] as const
const [BRIGHT, OUTER] = [5, 6]
const SHINE = '#fff8dc'
const MARKS = 60
// The small worlds of a ring, by the way they go
const WORLDS = [{ pace: 0.9, start: 0, inks: ['#4a2414', '#f2d08a', '#fff6d8'] }, { pace: 0.9, start: 3.4, inks: ['#143048', '#7ec4d8', '#ffffff'] }] as const
// A shine that runs is this wide to both sides
const GLINT = 0.42

const countOf = (r: number) => max(24, round((r + BRIGHT) * TURN))
// Late light on the upper left
const lightAt = (angle: number) => cos(angle + 2.3) * 0.5 + 0.5

const edges = new Map<number, Sheet>()
const MOST_EDGES = 40
// The brass itself never changes, so every size is drawn once
function edgeOf(r: number): Sheet {
  const known = edges.get(r)
  if (known) return known
  const middle = ceil(r) + OUTER + 2
  const sheet = makeSheet(middle * 2 + 1, middle * 2 + 1)
  const count = countOf(r)
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TURN
    const light = lightAt(angle)
    for (const [ink, out] of EDGE) if (out !== OUTER || light < 0.8) dot(sheet.ctx, middle + cos(angle) * (r + out), middle + sin(angle) * (r + out), 1, out === BRIGHT && light > 0.86 ? SHINE : ink)
  }
  if (edges.size >= MOST_EDGES) edges.clear()
  edges.set(r, sheet)
  return sheet
}

function drawGlint(ctx: Ctx, x: number, y: number, r: number, middle: number) {
  const step = TURN / countOf(r)
  for (let angle = middle - GLINT; angle <= middle + GLINT; angle += step) {
    if (lightAt(angle) + max(0, cos(angle - middle)) ** 30 > 0.86) dot(ctx, x + cos(angle) * (r + BRIGHT), y + sin(angle) * (r + BRIGHT), 1, SHINE)
  }
}

// Rings here are brass: a scale that turns, and two small worlds on their way around it
export const brassed: Adorn = (ctx, { x, y, r, t }: Line) => {
  const { canvas } = edgeOf(round(r * 2) / 2)
  ctx.drawImage(canvas, round(x) - (canvas.width >> 1), round(y) - (canvas.height >> 1))
  drawGlint(ctx, x, y, r, t * 2.2)
  for (let i = 0; i < MARKS; i++) {
    const angle = (i / MARKS) * TURN + t * 0.16
    const long = i % 5 === 0 ? 3 : 1
    for (let out = 7; out < 7 + long; out++) dot(ctx, x + cos(angle) * (r + out), y + sin(angle) * (r + out), 1, i % 5 ? '#6d431f' : '#c99238')
  }
  for (const { pace, start, inks: [dark, light, bright] } of WORLDS) {
    const angle = start - t * pace
    const [wx, wy] = [x + cos(angle) * (r + 9), y + sin(angle) * (r + 9)]
    dot(ctx, wx, wy, 5, dark)
    dot(ctx, wx, wy, 3, light)
    dot(ctx, wx - 1, wy - 1, 1, floor(t * 2) % 7 ? light : bright)
  }
}
