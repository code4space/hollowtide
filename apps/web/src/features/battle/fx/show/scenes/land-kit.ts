import type { Point } from '../../elements'
import { between, ease, luck, mix, range, span, type Kit, type Layer } from '../kit'

// Set pieces of fire, stone and leaf. Seconds count from the start of the phase

const TURN = Math.PI * 2
export type Three = readonly [string, string, string]
export type Ground = Point & { feet: number }
export const FIRE: Three = ['#ff7a2a', '#ffd84a', '#c4321a']
export const HEAT = '#fff3c4'

// Between the two sides, beside each other or one above the other
export const amid = (s: Kit, share = 0.5): Ground => {
  const feet = s.cast.wide ? s.teamMid.feet : mix(s.teamMid.feet, s.foeMid.feet, share)
  return { x: s.cast.wide ? mix(s.teamMid.x, s.foeMid.x, share) : s.teamMid.x, y: feet - 40, feet }
}
// Keeps something wide on the stage
export const inside = (s: Kit, x: number, half: number) => (half * 2 > s.width ? s.width / 2 : Math.max(half, Math.min(s.width - half, x)))

const parts = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16))
export const blend = (a: string, b: string, share: number) => {
  const [from, to] = [parts(a), parts(b)]
  return `#${from.map((value, i) => Math.round(mix(value, to[i]!, share)).toString(16).padStart(2, '0')).join('')}`
}

interface Burning { wide?: number; tall?: number | ((seconds: number) => number); colors?: Three; layer?: Layer; seed?: number; stays?: boolean }
// A row of tongues on the ground
export function fire(s: Kit, from: number, lasts: number, at: Point, { wide = 34, tall = 40, colors = FIRE, layer = 'front', seed = 0, stays = false }: Burning = {}) {
  const tongues = Math.max(2, Math.round(wide / 11))
  s.paint(from, lasts, (b, k, t) => {
    const grown = ease.out(Math.min(1, t / 0.12)) * (stays ? 1 : 1 - ease.in(span(k, 0.65, 1)))
    const high = (typeof tall === 'number' ? tall : tall(t)) * grown
    if (high < 2) return
    for (const [share, color] of [[1, colors[2]], [0.78, colors[0]], [0.5, colors[1]], [0.24, HEAT]] as const) {
      const edge = range(tongues * 2 + 1).map((i) => {
        const along = (i / (tongues * 2)) * 2 - 1
        const lick = i % 2 ? 0.76 + 0.24 * Math.sin(t * 17 + i * 2.1 + seed) : 0.3 + 0.08 * Math.sin(t * 13 + i + seed)
        return { x: at.x + along * (wide / 2) * (0.5 + share * 0.5) + (i % 2 ? Math.sin(t * 11 + i + seed) * 2.5 : 0), y: at.y - high * share * lick * (1 - Math.abs(along) ** 3 * 0.7) }
      })
      const half = (wide / 2) * (0.5 + share * 0.5)
      b.poly([...edge, { x: at.x + half * 0.7, y: at.y + 3 * share }, { x: at.x - half * 0.7, y: at.y + 3 * share }], color)
    }
  }, layer, stays)
}

// A ragged star of light, gone at once
export function blast(s: Kit, from: number, at: Point, { reach = 46, lasts = 0.3, colors = [FIRE[2], FIRE[0], FIRE[1]], points = 9, layer = 'front' }: { reach?: number; lasts?: number; colors?: Three; points?: number; layer?: Layer } = {}) {
  s.paint(from, lasts, (b, k) => {
    const out = ease.out(Math.min(1, k * 2.2)) * (1 - ease.in(span(k, 0.45, 1)))
    for (const [share, color] of [[1, colors[0]], [0.76, colors[1]], [0.52, colors[2]], [0.28, '#ffffff']] as const) {
      const far = reach * share * out
      if (far < 2) continue
      b.poly(range(points * 2).map((i) => {
        const angle = (i / (points * 2)) * TURN + luck(points) * 2
        const length = far * (i % 2 ? 0.52 : 0.8 + luck(i + points) * 0.4)
        return { x: at.x + Math.cos(angle) * length, y: at.y + Math.sin(angle) * length }
      }), color)
    }
  }, layer)
}

interface Thrown { count?: number; reach?: number; up?: number; lasts?: number; size?: number; layer?: Layer; spread?: number; way?: number }
// Pieces fly, fall, and jump once more
export function debris(s: Kit, from: number, at: Point, ground: number, name: 'brick' | 'boulder' | 'cork', { count = 16, reach = 120, up = 150, lasts = 0.8, size = 1, layer = 'front', spread = 40, way = 0 }: Thrown = {}) {
  range(count).forEach((i) => {
    const [x, y] = [at.x + (luck(i) - 0.5) * spread, at.y + (luck(i + 20) - 0.5) * spread]
    const [push, lift] = [(way + (luck(i + 40) - 0.5) * (way ? 1 : 2)) * reach, up * (0.4 + luck(i + 60) * 0.8)]
    const land = ground + (luck(i + 80) - 0.4) * 12
    s.thing(name, from + luck(i + 9) * 0.05, lasts, (k, t) => {
      const falls = y - lift * t + 380 * t * t
      const over = Math.max(0, falls - land)
      return { x: x + push * t * 1.5, y: over > 0 ? land - Math.abs(Math.sin(Math.min(1, over / 60) * Math.PI)) * 7 : falls, frame: over > 60 ? i % 4 : Math.floor(t * 16 + i) % 4, size, alpha: 1 - span(k, 0.8, 1) }
    }, layer)
  })
}

// Dust or steam that hugs the ground
export function puffs(s: Kit, from: number, at: Point, { count = 10, wide = 60, colors = ['#d8c6a8', '#b09a7c', '#7d6a56'], size = 9, lasts = 0.5, layer = 'front' }: { count?: number; wide?: number; colors?: Three; size?: number; lasts?: number; layer?: Layer } = {}) {
  s.paint(from, lasts + 0.06, (b, _, t) => {
    const cloud = range(count).flatMap((i) => {
      const k = span(t, luck(i) * 0.06, lasts + luck(i) * 0.06)
      const way = count > 1 ? ((i + (luck(i + 7) - 0.5) * 0.9) / (count - 1)) * 2 - 1 : 0
      // Highest in the middle, thin at both ends
      const big = size * (0.35 + luck(i + 3) * 0.9) * (1.15 - 0.6 * Math.abs(way)) * Math.sin(Math.min(1, k * 1.1 + 0.12) * Math.PI)
      return big < 1 ? [] : [{ i, big, x: at.x + way * wide * (0.35 + 0.65 * ease.out(k)), y: at.y - big * 0.55 - k * 12 * luck(i) - luck(i + 5) * size * 0.6 }]
    })
    // One cloud, not many balls
    for (const { x, y, big } of cloud) b.disc(x, y, big + 1, colors[2])
    for (const { x, y, big } of cloud) b.disc(x - 1, y - 1, big * 0.86, colors[1])
    for (const { x, y, big, i } of cloud) if (i % 3) b.disc(x - big * 0.2, y - big * 0.28, big * 0.5, colors[0])
  }, layer)
}

// Small lights on their way from one place to another
export function stream(s: Kit, from: number, lasts: number, a: Point, z: Point, { count = 18, colors = s.colors, size = 3, arc = 24, wander = 16, each = 0.36, layer = 'front' }: { count?: number; colors?: readonly string[]; size?: number; arc?: number; wander?: number; each?: number; layer?: Layer } = {}) {
  range(count).forEach((i) => s.paint(from + (i / count) * Math.max(0, lasts - each), each, (b, k) => {
    const spot = between(a, z, ease.in(k) * 0.6 + k * 0.4, arc * (luck(i) * 1.6 - 0.3))
    const off = (luck(i + 11) - 0.5) * 2 * wander * Math.sin(k * Math.PI)
    const big = size * (0.7 + luck(i + 5) * 0.8) * (1 - k * 0.4)
    b.disc(spot.x + off * 0.4, spot.y + off, big, colors[i % colors.length]!)
    b.rect(spot.x + off * 0.4 - 1, spot.y + off - 1, 1, 1, '#ffffff')
  }, layer))
}
