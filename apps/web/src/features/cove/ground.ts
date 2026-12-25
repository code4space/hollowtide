import type { CornerId } from '@hollowtide/contracts'
import { POOL_WALL, THINGS, type Thing } from './coveMap'
import { backAt, CORNERS, frontAt, SIDES, type Point } from './land'

export interface Solid { x: number; y: number; halfX: number; halfY: number }
export interface Ground { left: number; right: number; open: readonly CornerId[]; solids: readonly Solid[] }

// Half a body, so nobody sinks into a rock
const [BODY, HEEL] = [9, 2]
const MARGIN = 14
const STEP = 3

export const stands = ({ closed, open }: Thing, corners: readonly CornerId[]) => (!closed || !corners.includes(closed)) && (!open || corners.includes(open))

export function groundOf(open: readonly CornerId[], extra: readonly Solid[] = []): Ground {
  const solids = THINGS.filter((thing) => thing.solid && stands(thing, open)).map(({ x, y, solid }) => ({ x, y, halfX: solid![0], halfY: solid![1] }))
  const right = open.includes('jetty') ? SIDES[1] : open.includes('cave') ? CORNERS.cave[1] - 10 : CORNERS.shore[1] - 12
  return { left: open.includes('grove') ? SIDES[0] : CORNERS.shore[0] + 32, right: right, open, solids: [...solids, POOL_WALL, ...extra] }
}

export const isFree = ({ left, right, solids }: Ground, x: number, y: number) =>
  x >= left && x <= right && y >= backAt(x) && y <= frontAt(x) && !solids.some((solid) => Math.abs(x - solid.x) < solid.halfX + BODY && Math.abs(y - solid.y) < solid.halfY + HEEL)

// Small steps, so a slow frame never jumps a wall. Slides along what is in the way.
export function slide(ground: Ground, [x, y]: Point, dx: number, dy: number): Point {
  const parts = Math.max(1, Math.ceil(Math.hypot(dx, dy) / STEP))
  let [px, py] = [x, y]
  for (let i = 0; i < parts; i++) {
    const [nx, ny] = [px + dx / parts, py + dy / parts]
    if (isFree(ground, nx, ny)) [px, py] = [nx, ny]
    else if (isFree(ground, nx, py)) px = nx
    else if (isFree(ground, px, ny)) py = ny
    // The shore is crooked, follow it
    else if (dx && isFree(ground, nx, py + 1.5)) [px, py] = [nx, py + 1.5]
    else if (dx && isFree(ground, nx, py - 1.5)) [px, py] = [nx, py - 1.5]
  }
  return [px, py]
}

export function nearestFree(ground: Ground, x: number, y: number): Point {
  const px = Math.min(ground.right - 1, Math.max(ground.left + 1, x))
  const start: Point = [px, Math.min(frontAt(px) - 1, Math.max(backAt(px) + 1, y))]
  if (isFree(ground, ...start)) return start
  for (let reach = 4; reach < 160; reach += 4) for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + Math.PI / 2
    const [nx, ny] = [start[0] + Math.cos(angle) * reach, start[1] + Math.sin(angle) * reach * 0.6]
    if (isFree(ground, nx, ny)) return [nx, ny]
  }
  return start
}

// How far the picture may move
export const viewLimits = ({ left, right, open }: Ground): Point => [Math.max(0, left - MARGIN - (open.includes('grove') ? 32 : 148)), open.includes('jetty') ? 3078 : right + (open.includes('cave') ? 260 : 210)]
