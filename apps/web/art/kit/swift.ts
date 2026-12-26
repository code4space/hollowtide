import type { V3 } from './math.ts'
import { swiftDistance, type Ready } from './render.ts'

export interface Search {
  // Distance to the closest of a few parts, and which one it is
  near: (list: Ready[], p: V3) => { d: number; index: number }
  // Distance to anything at all
  around: (p: V3) => number
}

const CELL = 0.4
// Nothing further away than this is asked for
const MARGIN = 0.3

interface Part { item: Ready; index: number; group: number; blend: number }

// The same answers as the plain search, for sculptures of hundreds of parts
export function swiftSearch(ready: Ready[]): Search {
  const groupIds = [...new Set(ready.map(({ prim }) => prim.group))]
  const parts = new Map(ready.map((item, index): [Ready, Part] => [item, { item, index, group: groupIds.indexOf(item.prim.group), blend: item.prim.blend }]))
  const melting = Math.max(0, ...ready.map(({ prim }) => prim.blend))
  // Reused on every call, so nothing is thrown away
  const groups = new Float64Array(groupIds.length)
  const seen = new Int32Array(groupIds.length)
  const local: V3 = [0, 0, 0]
  let call = 0
  let index = -1
  let last: Part | null = null

  const gap = ({ item: { box } }: Part, x: number, y: number, z: number) => {
    const dx = x < box[0] ? box[0] - x : x > box[1] ? x - box[1] : 0
    const dy = y < box[2] ? box[2] - y : y > box[3] ? y - box[3] : 0
    const dz = z < box[4] ? box[4] - z : z > box[5] ? z - box[5] : 0
    return dx * dx + dy * dy + dz * dz
  }
  const exact = ({ item: { inverse: m, prim, factor } }: Part, x: number, y: number, z: number) => {
    local[0] = m[0]! * x + m[1]! * y + m[2]! * z + m[3]!
    local[1] = m[4]! * x + m[5]! * y + m[6]! * z + m[7]!
    local[2] = m[8]! * x + m[9]! * y + m[10]! * z + m[11]!
    return swiftDistance(prim, local) * factor
  }
  function closest(list: Part[], x: number, y: number, z: number, limit: number): number {
    call++
    index = -1
    let nearest = Infinity
    // Neighbouring rays mostly meet the same part
    let bound = (last ? Math.min(limit, Math.max(0, exact(last, x, y, z))) : limit) + melting
    let best = Infinity
    for (let i = 0; i < list.length; i++) {
      const part = list[i]!
      if (gap(part, x, y, z) > bound * bound) continue
      const d = exact(part, x, y, z)
      if (d < nearest) {
        nearest = d
        index = part.index
        bound = Math.min(bound, Math.max(0, d) + melting)
      }
      const { group, blend } = part
      let value = d
      if (seen[group] === call) {
        const before = groups[group]!
        const h = blend ? Math.max(blend - Math.abs(before - d), 0) / blend : 0
        value = Math.min(before, d) - h * h * blend * 0.25
      }
      seen[group] = call
      groups[group] = value
      if (value < best) best = value
    }
    return best
  }

  let latest: Ready[] | null = null
  let latestParts: Part[] = []
  const near: Search['near'] = (list, [x, y, z]) => {
    if (list !== latest) {
      latest = list
      latestParts = list.map((item) => parts.get(item)!)
      last = null
    }
    const d = closest(latestParts, x, y, z, Infinity)
    if (index >= 0) last = parts.get(ready[index]!)!
    return { d, index }
  }

  const everything = [...parts.values()]
  const cells = new Map<number, Part[]>()
  const cellOf = (v: number) => Math.floor(v / CELL) + 512
  function neighbours(x: number, y: number, z: number): Part[] {
    const [cx, cy, cz] = [cellOf(x), cellOf(y), cellOf(z)]
    const key = (cx * 1024 + cy) * 1024 + cz
    const known = cells.get(key)
    if (known) return known
    const reach = MARGIN + melting + CELL * 0.87
    const [mx, my, mz] = [cx, cy, cz].map((cell) => (cell - 511.5) * CELL) as V3
    const found = everything.filter((part) => gap(part, mx, my, mz) < reach * reach)
    cells.set(key, found)
    return found
  }
  const around: Search['around'] = ([x, y, z]) => {
    const kept = last
    last = null
    const d = closest(neighbours(x, y, z), x, y, z, MARGIN)
    last = kept
    return Math.min(MARGIN, d)
  }
  return { near, around }
}
