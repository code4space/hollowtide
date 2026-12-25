import { COVE, type Point } from './land'
import { isFree, nearestFree, type Ground } from './ground'

const [CELL_X, CELL_Y] = [12, 7]
const TOP = 272
// Finer than any corner it could cut
const LOOK = 1
const [COLUMNS, ROWS] = [Math.ceil(COVE.right / CELL_X), Math.ceil((450 - TOP) / CELL_Y)]
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const
const spotOf = (cell: number): Point => [((cell % COLUMNS) + 0.5) * CELL_X, TOP + (Math.floor(cell / COLUMNS) + 0.5) * CELL_Y]
const columnOf = (x: number) => Math.min(COLUMNS - 1, Math.max(0, Math.floor(x / CELL_X)))
const rowOf = (y: number) => Math.min(ROWS - 1, Math.max(0, Math.floor((y - TOP) / CELL_Y)))

function clear(ground: Ground, [ax, ay]: Point, [bx, by]: Point) {
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / LOOK)
  for (let i = 1; i < steps; i++) if (!isFree(ground, ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps)) return false
  return true
}

// The ground once as a grid, then every way over it is cheap
export class Paths {
  private readonly free: Uint8Array

  constructor(readonly ground: Ground) {
    this.free = Uint8Array.from({ length: COLUMNS * ROWS }, (_, cell) => (isFree(ground, ...spotOf(cell)) ? 1 : 0))
  }

  private cellNear([x, y]: Point): number | null {
    const [column, row] = [columnOf(x), rowOf(y)]
    for (let reach = 0; reach < 5; reach++) for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const cell = (row + dy) * COLUMNS + column + dx
      if (Math.max(Math.abs(dx), Math.abs(dy)) === reach && this.free[cell]) return cell
    }
    return null
  }

  // Cells walked from the goal, so each one knows its next
  private flood(start: number, goal: number): Int32Array | null {
    const next = new Int32Array(this.free.length).fill(-1)
    next[goal] = goal
    let edge = [goal]
    while (edge.length && next[start] === -1) {
      const reached: number[] = []
      for (const cell of edge) for (const [dx, dy] of WAYS) {
        const [column, row] = [(cell % COLUMNS) + dx, Math.floor(cell / COLUMNS) + dy]
        const other = row * COLUMNS + column
        if (column < 0 || row < 0 || column >= COLUMNS || row >= ROWS || next[other] !== -1 || !this.free[other]) continue
        if (dx && dy && !(this.free[other - dx] && this.free[cell + dx])) continue
        next[other] = cell
        reached.push(other)
      }
      edge = reached
    }
    return next[start] === -1 ? null : next
  }

  route(from: Point, to: Point): Point[] | null {
    const end = nearestFree(this.ground, ...to)
    if (clear(this.ground, from, end)) return [end]
    const [start, goal] = [this.cellNear(from), this.cellNear(end)]
    const next = start !== null && goal !== null && this.flood(start, goal)
    if (!next) return null
    const points: Point[] = [from]
    for (let cell = start; cell !== goal; cell = next[cell]!) points.push(spotOf(cell))
    return this.tight([...points, spotOf(goal), end])
  }

  private tight(points: readonly Point[]): Point[] {
    const path: Point[] = []
    let at = 0
    while (at < points.length - 1) {
      let far = Math.min(points.length - 1, at + 60)
      while (far > at + 1 && !clear(this.ground, points[at]!, points[far]!)) far--
      path.push(points[far]!)
      at = far
    }
    return path
  }
}
