export type Step = readonly [x: number, y: number]
export interface Solid { x: number; y: number; halfX: number; halfY: number }
export interface Ground { left: number; right: number; back: number; front: number; solids: readonly Solid[]; folk?: readonly Step[] }
// What walkers ask of a world, however crooked its shore
export interface Land {
  solids: readonly Solid[]
  isFree: (x: number, y: number) => boolean
  near: (x: number, y: number) => Step
  route: (from: Step, to: Step) => Step[] | null
}

const [CELL_X, CELL_Y] = [10, 6]
// Bodies are wider than their feet
const BODY = 12

export const blocked = ({ solids }: Ground, x: number, y: number) =>
  solids.some((solid) => Math.abs(x - solid.x) < solid.halfX + BODY && Math.abs(y - solid.y) < solid.halfY + 2)

const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const

// Straight if nothing stands between
function clear(ground: Ground, [ax, ay]: Step, [bx, by]: Step) {
  const steps = Math.ceil(Math.hypot(bx - ax, (by - ay) * 2) / 5)
  for (let i = 1; i < steps; i++) if (blocked(ground, ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps)) return false
  return true
}

// Shortest way over a coarse grid, then pulled tight
export function route(ground: Ground, from: Step, to: Step): Step[] | null {
  if (clear(ground, from, to)) return [to]
  const columns = Math.floor((ground.right - ground.left) / CELL_X) + 1
  const rows = Math.floor((ground.front - ground.back) / CELL_Y) + 1
  const spot = (cell: number): Step => [ground.left + (cell % columns) * CELL_X, ground.back + Math.floor(cell / columns) * CELL_Y]
  const cellOf = ([x, y]: Step) =>
    Math.min(rows - 1, Math.max(0, Math.round((y - ground.back) / CELL_Y))) * columns + Math.min(columns - 1, Math.max(0, Math.round((x - ground.left) / CELL_X)))
  const [start, goal] = [cellOf(from), cellOf(to)]
  const came = new Map<number, number>([[start, start]])
  let edge = [start]
  while (edge.length && !came.has(goal)) {
    const next: number[] = []
    for (const cell of edge) for (const [dx, dy] of WAYS) {
      const [column, row] = [(cell % columns) + dx, Math.floor(cell / columns) + dy]
      if (column < 0 || row < 0 || column >= columns || row >= rows) continue
      const other = row * columns + column
      if (came.has(other) || (other !== goal && blocked(ground, ...spot(other)))) continue
      came.set(other, cell)
      next.push(other)
    }
    edge = next
  }
  if (!came.has(goal)) return null
  const cells = [goal]
  while (cells[0] !== start) cells.unshift(came.get(cells[0]!)!)
  const points = [from, ...cells.slice(1, -1).map(spot), to]
  const path: Step[] = []
  let at = 0
  while (at < points.length - 1) {
    let far = points.length - 1
    while (far > at + 1 && !clear(ground, points[at]!, points[far]!)) far--
    path.push(points[far]!)
    at = far
  }
  return path
}

function nearestFree(ground: Ground, x: number, y: number): Step {
  const { left, right, back, front } = ground
  const into = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
  const at: Step = [into(x, left, right), into(y, back, front)]
  if (!blocked(ground, ...at)) return at
  for (let far = 12; far < 160; far += 12) for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]] as const) {
    const near: Step = [into(at[0] + dx * far, left, right), into(at[1] + (dy * far) / 2, back, front)]
    if (!blocked(ground, ...near)) return near
  }
  return at
}

// The land of a plain rectangle
export const landOf = (ground: Ground): Land => ({
  solids: ground.solids,
  isFree: (x, y) => x >= ground.left && x <= ground.right && y >= ground.back && y <= ground.front && !blocked(ground, x, y),
  near: (x, y) => nearestFree(ground, x, y),
  route: (from, to) => route(ground, from, to),
})
