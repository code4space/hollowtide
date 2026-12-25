import { mix } from '../../kit/math.ts'

type Random = () => number

const hash = (text: string) => {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

export function random(seed: string): Random {
  let state = hash(seed)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Repeatable value at a lattice point
export function spot(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const ease = (t: number) => t * t * (3 - 2 * t)
const wrap = (value: number, size: number) => (size ? ((value % size) + size) % size : value)

// `period` makes it tile
export function noise(x: number, y: number, seed: number, period = 0): number {
  const [x0, y0] = [Math.floor(x), Math.floor(y)]
  const [tx, ty] = [ease(x - x0), ease(y - y0)]
  const at = (dx: number, dy: number) => spot(wrap(x0 + dx, period), wrap(y0 + dy, period), seed)
  return mix(mix(at(0, 0), at(1, 0), tx), mix(at(0, 1), at(1, 1), tx), ty)
}

export const fbm = (x: number, y: number, seed: number, period = 0) =>
  noise(x, y, seed, period) * 0.55 + noise(x * 2, y * 2, seed + 7, period * 2) * 0.3 + noise(x * 4, y * 4, seed + 13, period * 4) * 0.15

interface Facet { x: number; y: number; luck: number; edge: number }

// Jittered cells: the same chiselled clusters creatures have
export function facets(width: number, height: number, seed: number, period = 0) {
  return (x: number, y: number): Facet => {
    const [u, v] = [x / width, y / height]
    const [cu, cv] = [Math.floor(u), Math.floor(v)]
    let best = { x: 0, y: 0, luck: 0 }
    let [first, second] = [Infinity, Infinity]
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const [gu, gv] = [wrap(cu + i, period), wrap(cv + j, period)]
      const [pu, pv] = [cu + i + 0.15 + 0.7 * spot(gu, gv, seed), cv + j + 0.15 + 0.7 * spot(gu, gv, seed + 1)]
      const gap = (pu - u) ** 2 + (pv - v) ** 2
      if (gap < first) {
        second = first
        first = gap
        best = { x: pu * width, y: pv * height, luck: spot(gu, gv, seed + 2) }
      } else if (gap < second) second = gap
    }
    return { ...best, edge: Math.sqrt(second) - Math.sqrt(first) }
  }
}
