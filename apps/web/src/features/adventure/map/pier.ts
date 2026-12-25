import type { IslandNodeView } from '@hollowtide/contracts'
import { pathBetween, place, type Point } from './geometry'

// Before the first step the party waits on the ferry
export const FERRY = 'ferry'
const OFFSHORE = { x: -33, y: 7 }

export function standAt(nodes: readonly IslandNodeView[], id: string | null): Point | null {
  if (id === FERRY) {
    const shore = nodes[0] && place(nodes[0])
    return shore ? { x: shore.x + OFFSHORE.x, y: shore.y + OFFSHORE.y } : null
  }
  const node = nodes.find((each) => each.id === id)
  return node ? place(node) : null
}

export function wayBetween(nodes: readonly IslandNodeView[], from: string, to: string): Point[] | null {
  const [start, end] = [standAt(nodes, from), standAt(nodes, to)]
  return start && end && from !== to ? pathBetween(start, end) : null
}
