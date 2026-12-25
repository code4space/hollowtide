import { bolt, jitter, scatter, type Point } from './elements'
import type { Glyph, Particle } from './particles'

export interface Scene {
  pool: Particle[]
  from: Point
  targets: Point[]
  colors: readonly string[]
}
export type Part = (scene: Scene) => void

interface Style { count?: number; size?: number; life?: number; delay?: number; color?: number; radius?: number }
const TURN = Math.PI * 2
const FEET = 30

const each = (draw: (scene: Scene, at: Point, hue: (i: number) => string) => void, color?: number): Part => (scene) => {
  const hue = (i: number) => scene.colors[(color ?? i) % scene.colors.length]!
  for (const at of scene.targets) draw(scene, at, hue)
}

// Closes over the target like a shell
export const dome = (glyph: Glyph, { count = 22, size = 1, life = 0.5, delay = 0, color, radius = 40 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => {
    const angle = Math.PI + (i / (count - 1)) * Math.PI
    return { glyph, color: hue(i), size, x: at.x + Math.cos(angle) * radius, y: at.y + FEET + Math.sin(angle) * radius * 1.5, life, delay: delay + Math.abs(i / (count - 1) - 0.5) * 0.24 }
  }), color)

// Rises out of the ground around the target
export const pillars = (glyph: Glyph, { count = 5, size = 2, life = 0.5, delay = 0, color, radius = 40 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => {
    const angle = (i / count) * TURN
    return { glyph, color: hue(i), size, x: at.x + Math.cos(angle) * radius, y: at.y + FEET + 26 + Math.sin(angle) * 10, vy: -230, ay: 900, life, delay: delay + i * 0.04 }
  }), color)

export const rainfall = (glyph: Glyph, { count = 20, size = 1, life = 0.34, delay = 0, color, radius = 34 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => ({ glyph, color: hue(i), size: i % 4 ? size : size + 1, x: at.x + jitter(radius * 2), y: at.y - 100 + jitter(20), vy: 320, life, delay: delay + i * 0.012 })), color)

export const spiral = (glyph: Glyph, inward: boolean, { count = 26, size = 1, life = 0.46, delay = 0, color, radius = 48 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => {
    const angle = (i / count) * TURN * 2
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const [start, pull] = inward ? [radius, -radius / life] : [6, radius / life]
    return {
      glyph, color: hue(i), size, x: at.x + cos * start, y: at.y + sin * start, life, delay: delay + i * 0.008,
      vx: cos * pull - sin * 110, vy: sin * pull + cos * 110, ax: sin * 180, ay: -cos * 180,
    }
  }), color)

// Clean cuts, one after the other
export const slash = (cuts: number, { size = 3, life = 0.16, delay = 0, color }: Style = {}): Part => each(({ pool }, at, hue) => {
  for (let cut = 0; cut < cuts; cut++) {
    const way = cut % 2 ? -1 : 1
    scatter(pool, 16, (i) => ({
      color: hue(i % 3 ? 1 : 0), size: i > 3 && i < 12 ? size : 2, x: at.x + way * (i - 8) * 6, y: at.y + (i - 8) * 5 + (cut - cuts / 2) * 7,
      life, delay: delay + cut * 0.07 + i * 0.003,
    }))
    scatter(pool, 1, () => ({ glyph: 'crescent', color: hue(1), size: 2, x: at.x + way * 10, y: at.y, vx: way * 160, life, delay: delay + cut * 0.07 }))
  }
}, color)

export const orbit = (glyph: Glyph, { count = 8, size = 2, life = 0.6, delay = 0, color, radius = 44 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => {
    const angle = (i / count) * TURN
    const speed = 150
    return {
      glyph, color: hue(i), size, x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius * 0.45, life, delay,
      vx: -Math.sin(angle) * speed, vy: Math.cos(angle) * speed * 0.45, ax: -Math.cos(angle) * (speed ** 2 / radius), ay: -Math.sin(angle) * ((speed * 0.45) ** 2 / radius),
    }
  }), color)

export const geyser = (glyph: Glyph, { count = 26, size = 1, life = 0.5, delay = 0, color, radius = 14 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => ({ glyph, color: hue(i), size: i % 5 ? size : size + 1, x: at.x + jitter(radius * 2), y: at.y + FEET, vx: jitter(70), vy: -250 - Math.random() * 90, ay: 520, life, delay: delay + i * 0.009 })), color)

// Bars that close from both sides
export const cage = (glyph: Glyph, { count = 8, size = 2, life = 0.5, delay = 0, color, radius = 60 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => {
    const side = i % 2 ? 1 : -1
    return { glyph, color: hue(i), size, x: at.x + side * radius, y: at.y - 26 + Math.floor(i / 2) * 18, vx: -side * radius * 3.4, ax: side * radius * 4.4, life, delay: delay + Math.floor(i / 2) * 0.03 }
  }), color)

// Petals along a rose curve
export const rose = (glyph: Glyph, petals: number, { count = 40, size = 1, life = 0.5, delay = 0, color, radius = 46 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => {
    const angle = (i / count) * TURN
    const reach = radius * Math.abs(Math.cos((petals * angle) / 2))
    return { glyph, color: hue(i), size, x: at.x, y: at.y, vx: (Math.cos(angle) * reach) / 0.2, vy: (Math.sin(angle) * reach) / 0.2, ax: (-Math.cos(angle) * reach) / 0.05, ay: (-Math.sin(angle) * reach) / 0.05, life: Math.min(life, 0.2), delay }
  }), color)

export const twinkle = (glyph: Glyph, { count = 14, size = 1, life = 0.24, delay = 0, color, radius = 44 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => ({ glyph, color: hue(i), size: i % 3 ? size : size + 1, x: at.x + jitter(radius * 2), y: at.y + jitter(radius * 1.8), life, delay: delay + i * 0.03 })), color)

export const drift = (glyph: Glyph, { count = 22, size = 1, life = 0.6, delay = 0, color, radius = 46 }: Style = {}): Part => each(({ pool }, at, hue) =>
  scatter(pool, count, (i) => ({ glyph, color: hue(i), size, x: at.x + jitter(radius * 2), y: at.y - 56 + jitter(30), vx: i % 2 ? 46 : -30, vy: 90, ax: i % 2 ? -160 : 130, life, delay: delay + i * 0.01 })), color)

// Two rows of teeth snap shut
export const jaws = ({ size = 3, life = 0.3, delay = 0, color }: Style = {}): Part => each(({ pool }, at, hue) => {
  for (const [glyph, way] of [['fang', 1], ['jaw', -1]] as const) {
    scatter(pool, 5, (i) => ({ glyph, color: hue(i), size, x: at.x + (i - 2) * 17, y: at.y - way * 52, vy: way * 260, ay: -way * 420, life, delay }))
  }
}, color)

// Rings that travel out from the caster
export const chorus = (glyph: Glyph, { count = 3, size = 1, life = 0.5, delay = 0, color }: Style = {}): Part => ({ pool, from, colors }) => {
  for (let ring = 0; ring < count; ring++) scatter(pool, 18, (i) => {
    const angle = (i / 18) * TURN
    return { glyph: i % 3 ? 'dot' : glyph, color: colors[(color ?? i) % colors.length]!, size: i % 3 ? 2 : size, x: from.x, y: from.y, vx: Math.cos(angle) * 190, vy: Math.sin(angle) * 110, life, delay: delay + ring * 0.11 }
  })
}

// Runs from the caster through every target
export const chain = ({ delay = 0 }: Style = {}): Part => ({ pool, from, targets, colors }) => {
  let last = from
  targets.forEach((target, i) => {
    bolt(pool, last, target, colors[0]!, colors[1]!, delay + i * 0.08)
    last = target
  })
}

// Blows across the whole stage
export const gust = (glyph: Glyph, { count = 40, size = 1, life = 0.42, delay = 0, color }: Style = {}): Part => ({ pool, targets, colors }) => {
  const [left, right] = [Math.min(...targets.map(({ x }) => x)) - 90, Math.max(...targets.map(({ x }) => x)) + 90]
  const y = targets.reduce((sum, at) => sum + at.y, 0) / targets.length
  scatter(pool, count, (i) => ({
    glyph: i % 3 ? glyph : 'streak', color: colors[(color ?? i) % colors.length]!, size: i % 6 ? size : size + 1,
    x: left - jitter(20), y: y - 46 + ((i * 17) % 92), vx: (right - left) / life, vy: Math.sin(i) * 26, life, delay: delay + (i % 9) * 0.02,
  }))
}
