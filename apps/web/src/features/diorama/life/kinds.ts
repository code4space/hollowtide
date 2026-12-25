import type { Rgb } from '../canvas'
import type { Plane } from '../places'

export type Area = readonly [left: number, top: number, right: number, bottom: number]
interface Swarm { count: number; area: Area; front?: boolean }

export type Life =
  | ({ kind: 'snow'; color: Rgb; size: 1 | 2 } & Swarm)
  | ({ kind: 'petals' | 'embers'; colors: readonly Rgb[] } & Swarm)
  | ({ kind: 'motes' | 'seeds' | 'gusts' | 'rain' | 'sparkles'; color: Rgb } & Swarm)
  | { kind: 'glints'; color: Rgb; area: Area; count: number; plane: Plane; front?: false }
  | { kind: 'butterflies'; colors: readonly Rgb[]; area: Area; front?: boolean }
  | { kind: 'gulls'; color: Rgb; tip: Rgb; area: Area; front?: false }
  | { kind: 'kites'; at: readonly (readonly [x: number, y: number, cloth: string, stripe: string])[]; front?: false }
  | { kind: 'flow'; color: Rgb; path: readonly (readonly [number, number])[]; count: number; front?: false }
  | { kind: 'bubbles'; color: Rgb; edge: Rgb; pools: readonly (readonly [x: number, y: number, rx: number, ry: number])[]; long?: number; front?: false }
  | { kind: 'fog'; color: Rgb; y: number; thick: number; power: number; front?: boolean }
  | { kind: 'veil'; color: Rgb; area: Area; power: number; front?: false }
  | { kind: 'swells'; color: Rgb; at: readonly (readonly [x: number, y: number, radius: number])[]; front?: false }
  | { kind: 'arcs'; color: Rgb; glow: Rgb; at: readonly (readonly [x: number, y: number, plane: Plane])[]; front?: false }
  | { kind: 'wisps'; color: Rgb; at: readonly (readonly [number, number])[]; front?: false }
