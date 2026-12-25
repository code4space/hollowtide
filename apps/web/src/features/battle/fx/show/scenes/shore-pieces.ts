import type { Point } from '../../elements'
import type { Brush } from '../brush'
import { ease, luck, mix, range, span, type Kit, type Layer } from '../kit'

// Set pieces of water, glass and ice

const TURN = Math.PI * 2
export type Ground = Point & { feet: number }
type Three = readonly [string, string, string]
export const WATER: Three = ['#3f9be8', '#dff3ff', '#1d5c9e']
export const GLASS: Three = ['#e2f5ff', '#9fd4f0', '#ffffff']
export const FROST: Three = ['#8fd0ee', '#ffffff', '#4d8fb5']

// A curve through every point
export const curve = (points: readonly Point[], steps = 5): Point[] => points.flatMap((_, i) => {
  if (i === points.length - 1) return [points[i]!]
  const [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!]
  const along = (key: 'x' | 'y', t: number) => 0.5 * (2 * b[key] + (c[key] - a[key]) * t + (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key]) * t * t + (3 * b[key] - a[key] - 3 * c[key] + d[key]) * t ** 3)
  return range(steps).map((s) => ({ x: along('x', s / steps), y: along('y', s / steps) }))
})

// The open ground between both sides
export function between2(s: Kit): Ground {
  const feet = mix(s.teamMid.feet, s.foeMid.feet, 0.5)
  if (!s.cast.wide) return { x: s.width / 2, y: feet - 30, feet }
  const x = mix(s.teamMid.x + (s.ahead * s.teamMid.w) / 2, s.foeMid.x - (s.ahead * s.foeMid.w) / 2, 0.5)
  return { x, y: feet - 34, feet }
}

// Where a thing comes from that enters behind the team
export const behindTeam = (s: Kit, far = 90): Point =>
  s.cast.wide ? { x: s.ahead > 0 ? -far : s.width + far, y: s.teamMid.feet } : { x: s.teamMid.x, y: s.ahead > 0 ? s.height + far : -far }

interface Breaker { x: (share: number) => number; high: (share: number) => number; feet: number; curl?: (share: number) => number; way?: 1 | -1; colors?: Three; layer?: Layer; long?: number }
const BACK: readonly [number, number][] = [[-2.3, 0], [-1.75, 0.1], [-1.15, 0.36], [-0.6, 0.74], [-0.15, 0.97]]

// One wave from the side, with a lip that comes over
export function breaker(s: Kit, from: number, lasts: number, { x, high, feet, curl = () => 1, way = s.ahead, colors = WATER, layer = 'front', long = 1 }: Breaker) {
  s.paint(from, lasts, (b, k, t) => {
    const [foot, tall, bend] = [x(k), high(k), curl(k)]
    if (tall < 4) return
    const spot = (u: number, v: number): Point => ({ x: foot + way * u * tall * (u < 0 ? long : 1), y: feet - v * tall })
    const back = BACK.map(([u, v]) => spot(u, v))
    const lip = [spot(0.14, 1.02), spot(0.36 + bend * 0.12, 0.98 - bend * 0.06), spot(0.44 + bend * 0.3, 0.9 - bend * 0.24)]
    const face = [spot(0.34 + bend * 0.12, 0.8 - bend * 0.04), spot(0.16, 0.6), spot(0.12, 0.34), spot(0.26, 0.12), spot(0.62, 0)]
    const top = curve([...back, ...lip])
    b.poly([...top, ...curve([lip[2]!, ...face])], colors[2])
    // The lit back, in long stripes
    for (const [size, color] of [[0.95, colors[0]], [0.66, colors[2]], [0.58, colors[0]], [0.3, colors[2]], [0.24, colors[0]]] as const) {
      const inner = curve([spot(-2.3 * size - 0.1, 0), ...BACK.slice(1).map(([u, v]) => spot(u * size - 0.04, v * size)), spot(0.06, 0.9 * size), spot(0.02, 0.4 * size), spot(0.14, 0)])
      b.poly(inner, color, 0.92)
    }
    b.stroke(curve([spot(0.5 + bend * 0.12, 0.84 - bend * 0.16), spot(0.3, 0.68), spot(0.22, 0.4), spot(0.36, 0.12)]), colors[0], Math.max(2, tall * 0.035), 1)
    foam(b, top, tall, t, colors[1])
    range(9).forEach((i) => {
      const loop = (t * 1.7 + luck(i)) % 1
      const tip = lip[2]!
      b.rect(tip.x + way * (loop * tall * 0.36 + luck(i + 3) * 8), tip.y - tall * 0.12 + loop * loop * tall * 0.8, 2 + (i % 2), 3, i % 3 ? colors[1] : colors[0], 1 - loop * 0.6)
    })
    // Boils along the ground
    range(24).forEach((i) => b.disc(foot + way * tall * (-0.95 + i * 0.075), feet - Math.abs(Math.sin(t * 8 + i * 2)) * tall * 0.045, tall * (0.04 + luck(i) * 0.055) * Math.min(1, i / 5 + 0.2), i % 3 ? colors[1] : '#ffffff', 1, 0.75))
  }, layer)
}
function foam(b: Brush, top: readonly Point[], tall: number, t: number, color: string) {
  top.forEach(({ x, y }, i) => {
    const share = i / (top.length - 1)
    if (share < 0.3) return
    b.disc(x, y + Math.sin(t * 11 + i) * 1.2, Math.max(1, tall * 0.05 * share * (0.7 + luck(i) * 0.6)), i % 4 ? color : '#ffffff')
  })
}

// Splinters that turn and fall
export function shards(s: Kit, from: number, at: Point, { count = 14, reach = 60, size = 7, lasts = 0.62, colors = GLASS, seed = 0, fall = 70, layer = 'front' }: { count?: number; reach?: number; size?: number; lasts?: number; colors?: Three; seed?: number; fall?: number; layer?: Layer } = {}) {
  s.paint(from, lasts, (b, k) => range(count).forEach((i) => {
    const angle = (i / count) * TURN + luck(i + seed) * 0.8
    const far = reach * (0.35 + luck(i + seed + 20) * 0.65) * ease.out(k)
    const [x, y] = [at.x + Math.cos(angle) * far, at.y + Math.sin(angle) * far * 0.8 - 14 * Math.sin(k * Math.PI) + fall * k * k]
    const big = size * (0.6 + luck(i + seed + 40) * 0.8) * (1 - span(k, 0.65, 1))
    if (big < 1) return
    const turn = angle + k * (i % 2 ? 8 : -8)
    const corner = (more: number, far: number) => ({ x: x + Math.cos(turn + more) * far, y: y + Math.sin(turn + more) * far })
    b.poly([corner(0, big), corner(2.2, big * 0.55), corner(3.8, big * 0.75)], colors[i % 3]!)
  }), layer)
}

// Ice that shoots up in a row
export function spikes(s: Kit, from: number, at: Ground, { count = 9, tall = 60, wide = 44, lasts = 0.7, colors = FROST, layer = 'front', stays = false, seed = 0 }: { count?: number; tall?: number; wide?: number; lasts?: number; colors?: Three; layer?: Layer; stays?: boolean; seed?: number } = {}) {
  const order = range(count).sort((a, b) => Math.abs(a - (count - 1) / 2) - Math.abs(b - (count - 1) / 2)).reverse()
  s.paint(from, lasts, (b, k, t) => order.forEach((i) => {
    const side = count === 1 ? 0 : (i / (count - 1)) * 2 - 1
    const up = ease.back(span(t, Math.abs(side) * 0.08, Math.abs(side) * 0.08 + 0.14)) * (stays ? 1 : 1 - ease.in(span(k, 0.72, 1)))
    const high = tall * (1 - Math.abs(side) * 0.5) * (0.72 + luck(i + seed) * 0.42) * up
    if (high < 2) return
    const half = 4 + luck(i + seed + 3) * 4 + tall * 0.03
    const foot = { x: at.x + side * wide, y: at.feet + (1 - Math.abs(side)) * 5 }
    const tip = { x: foot.x + side * high * 0.42, y: foot.y - high }
    b.poly([{ x: foot.x - half - 1, y: foot.y }, { x: tip.x, y: tip.y - 2 }, { x: foot.x + half + 1, y: foot.y }, { x: foot.x, y: foot.y + 3 }], colors[2])
    b.poly([{ x: foot.x - half, y: foot.y }, tip, { x: foot.x + half * 0.3, y: foot.y + 2 }], colors[0])
    b.stroke([{ x: foot.x - half * 0.4, y: foot.y - 2 }, { x: mix(foot.x, tip.x, 0.7) - 1, y: mix(foot.y, tip.y, 0.7) }], colors[1], 2, 1)
  }), layer, stays)
}

// Rings in the air, round as sound is
export function tone(s: Kit, from: number, at: Point, { rings = 3, reach = 130, lasts = 0.6, gap = 0.1, color = '#ffffff', layer = 'front', thick = 3 }: { rings?: number; reach?: number; lasts?: number; gap?: number; color?: string; layer?: Layer; thick?: number } = {}) {
  range(rings).forEach((i) => s.paint(from + i * gap, lasts, (b, k) => b.hoop(at.x, at.y, 8 + ease.out(k) * reach, color, Math.max(1, Math.round(thick * (1 - k * 0.7))), 1 - ease.in(k)), layer))
}

// Something to remember for as long as one ultimate lasts
export function memory<T>(start: () => T) {
  const kept = new WeakMap<Kit, T>()
  return (s: Kit): T => {
    if (!kept.has(s)) kept.set(s, start())
    return kept.get(s)!
  }
}
