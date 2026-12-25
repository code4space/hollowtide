import type { Element } from '@hollowtide/contracts'
import { bolt, jitter, scatter, type Look, type Point } from './elements'
import type { Particle } from './particles'

const FLIGHT = 0.22
type Flight = (pool: Particle[], from: Point, to: Point, power: number, look: Look) => void

interface Throw { arc: number; lead: number; size: number; trail: number; spread: number; sway?: number }
const thrown = ({ arc, lead, size, trail, spread, sway = 0 }: Throw): Flight => (pool, from, to, power, { glyph, colors }) => {
  const speed = { vx: (to.x - from.x) / FLIGHT, vy: (to.y - from.y) / FLIGHT - arc, ay: (arc * 2) / FLIGHT }
  scatter(pool, lead * power, (i) => ({
    glyph, color: colors[i % 3]!, x: from.x + jitter(spread), y: from.y + jitter(spread) + Math.sin(i * 2) * sway, ...speed,
    size: i ? Math.max(1, size - 1) : size, life: FLIGHT, delay: (i % 4) * 0.012,
  }))
  scatter(pool, trail * power, (i) => ({
    color: colors[i % 3]!, x: from.x + jitter(4), y: from.y + jitter(4), ...speed, size: i % 3 ? 2 : 1, life: FLIGHT, delay: 0.012 + i * 0.007,
  }))
}

const strike: Flight = (pool, from, to, power, { colors: [main, light] }) => {
  for (let run = 0; run < power + 1; run++) bolt(pool, from, to, main, light, run * 0.07)
}

const beam: Flight = (pool, from, to, power, { colors: [main, light, dark] }) => {
  const steps = 26
  for (const [row, color] of [[0, light], [-3, main], [3, main], [-5, dark], [5, dark]] as const) {
    if (power < 2 && Math.abs(row) > 3) continue
    scatter(pool, steps, (i) => ({
      color, x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps + row,
      size: 4, life: 0.16, delay: i * 0.003,
    }))
  }
}

// Creeps over the ground
const crawl: Flight = (pool, from, to, power, { colors }) => scatter(pool, 16 * power, (i) => ({
  glyph: i % 3 ? 'orb' : 'dot', color: colors[i % 3]!, x: from.x + ((to.x - from.x) * i) / (16 * power), y: Math.max(from.y, to.y) + 24 + jitter(5) + ((to.y - from.y) * (i / (16 * power) - 1)) / 3,
  vy: -34, size: i % 4 ? 1 : 2, life: 0.2, delay: (i / (16 * power)) * FLIGHT * 0.9,
}))

export const FLIGHTS: Record<Element, Flight> = {
  tide: thrown({ arc: 120, lead: 7, size: 2, trail: 12, spread: 8 }),
  ember: thrown({ arc: 40, lead: 3, size: 3, trail: 16, spread: 3 }),
  bloom: thrown({ arc: 70, lead: 8, size: 2, trail: 4, spread: 16, sway: 8 }),
  gale: thrown({ arc: 0, lead: 10, size: 2, trail: 4, spread: 26 }),
  stone: thrown({ arc: 260, lead: 2, size: 4, trail: 6, spread: 5 }),
  spark: strike,
  frost: thrown({ arc: 10, lead: 7, size: 2, trail: 8, spread: 20 }),
  venom: thrown({ arc: 190, lead: 3, size: 3, trail: 12, spread: 5 }),
  gloom: crawl,
  lumen: beam,
}

export const PLAIN_LOOK: Look = { colors: ['#fff6dd', '#ffd35c', '#cdb584'], glyph: 'orb', burst: () => undefined }
export const plainFlight = thrown({ arc: 90, lead: 3, size: 2, trail: 8, spread: 4 })

type Wave = 'roll' | 'rise' | 'fall' | 'strike'
const WAVES: Record<Element, Wave> = {
  tide: 'roll', gale: 'roll', gloom: 'roll', ember: 'rise', bloom: 'rise', venom: 'rise', stone: 'fall', frost: 'fall', lumen: 'fall', spark: 'strike',
}

// Reaches every target at once
export function wave(pool: Particle[], targets: Point[], element: Element | undefined, power: number, { colors, glyph }: Look) {
  const left = Math.min(...targets.map(({ x }) => x)) - 44
  const right = Math.max(...targets.map(({ x }) => x)) + 44
  const span = right - left
  const y = targets.reduce((sum, point) => sum + point.y, 0) / targets.length
  const count = 44 + power * 14
  const kind = element ? WAVES[element] : 'roll'
  if (kind === 'strike') {
    targets.forEach((target, i) => bolt(pool, { x: target.x + jitter(30), y: target.y - 90 }, target, colors[0], colors[1], i * 0.06))
    return
  }
  scatter(pool, count, (i) => {
    const along = (i * 13) % count / count
    const shared = { glyph: i % 4 ? glyph : 'dot' as const, color: colors[i % 3]!, size: i % 5 ? 1 : 2 }
    if (kind === 'rise') return { ...shared, x: left + along * span, y: y + 30 + jitter(8), vy: -110 - Math.random() * 70, ay: 120, life: 0.36, delay: along * 0.16 }
    if (kind === 'fall') return { ...shared, x: left + along * span - 14, y: y - 96 + jitter(16), vx: 40, vy: 330, life: 0.3, delay: along * 0.12 }
    return { ...shared, x: left - (i % 4) * 6, y: y - 30 + ((i * 13) % 64), vx: span / 0.28, vy: ((i % 5) - 2) * 8, life: 0.32, delay: (i % 8) * 0.012 }
  })
}
