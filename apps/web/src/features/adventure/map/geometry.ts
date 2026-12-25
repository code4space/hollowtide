import type { IslandNodeView, Wind } from '@hollowtide/contracts'

export interface Point { x: number; y: number }

// Drawn pixels of one island, `art/chart/ground` paints on them
export const WORLD = { width: 368, height: 232 }
// Server chart units
const CHART = { x: 96, y: 60 }
const PAD = { side: 20, top: 40, bottom: 20 }
const BEND = 0.15

export const place = ({ x, y }: Point): Point => ({
  x: Math.round(PAD.side + (x / CHART.x) * (WORLD.width - 2 * PAD.side)),
  y: Math.round(PAD.top + (y / CHART.y) * (WORLD.height - PAD.top - PAD.bottom)),
})

// Same bow from both ends, one point per drawn pixel or so
export function pathBetween(a: Point, b: Point): Point[] {
  const forth = a.x < b.x || (a.x === b.x && a.y < b.y)
  const [from, to] = forth ? [a, b] : [b, a]
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  const side = (from.x * 7 + to.y * 13) % 2 ? 1 : -1
  const middle = { x: (from.x + to.x) / 2 - dy * BEND * side, y: (from.y + to.y) / 2 + dx * BEND * side }
  const steps = Math.max(2, Math.round(Math.hypot(dx, dy)))
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const at = (p: number, q: number, r: number) => p * (1 - t) ** 2 + 2 * q * t * (1 - t) + r * t * t
    return { x: at(from.x, middle.x, to.x), y: at(from.y, middle.y, to.y) }
  })
  return forth ? points : points.reverse()
}

export interface Trail {
  id: string
  ends: [string, string]
  path: Point[]
  walked: boolean
  // Null holds in any wind
  wind: Wind | null
}

export function trailsOf(nodes: IslandNodeView[]): Trail[] {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const trails = new Map<string, Trail>()
  for (const node of nodes) {
    for (const exit of new Set([...node.exits, ...node.bridges.map(({ to }) => to)])) {
      const next = byId.get(exit)
      if (!next || trails.has(`${exit}-${node.id}`)) continue
      const bridge = node.bridges.find(({ to }) => to === exit) ?? next.bridges.find(({ to }) => to === node.id)
      trails.set(`${node.id}-${exit}`, {
        id: `${node.id}-${exit}`, ends: [node.id, exit], path: pathBetween(place(node), place(next)),
        walked: node.cleared && next.cleared, wind: bridge?.wind ?? null,
      })
    }
  }
  return [...trails.values()]
}
