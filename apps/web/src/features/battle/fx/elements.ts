import type { Element } from '@hollowtide/contracts'
import { spawn, type Glyph, type Particle, type Seed } from './particles'

export interface Point { x: number; y: number }
type Colors = readonly [string, string, string]
type Burst = (pool: Particle[], at: Point, power: number, colors: Colors) => void

export interface Look {
  colors: Colors
  glyph: Glyph
  burst: (pool: Particle[], at: Point, power: number) => void
}

const around = (index: number, count: number) => (index / count) * Math.PI * 2
export const jitter = (spread: number) => (Math.random() - 0.5) * spread

// One particle per index
export function scatter(pool: Particle[], count: number, make: (index: number) => Seed) {
  for (let i = 0; i < count; i++) spawn(pool, make(i))
}

export function ring(pool: Particle[], at: Point, color: string, count: number, speed: number, squash = 0.5) {
  scatter(pool, count, (i) => ({
    x: at.x, y: at.y, color, life: 0.34,
    vx: Math.cos(around(i, count)) * speed, vy: Math.sin(around(i, count)) * speed * squash,
  }))
}

const fling = (pool: Particle[], at: Point, count: number, speed: number, shape: (i: number) => Seed) =>
  scatter(pool, count, (i) => {
    const angle = around(i, count) + jitter(0.7)
    const force = speed * (0.6 + Math.random() * 0.6)
    return { x: at.x, y: at.y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force, ...shape(i) }
  })

// Zigzag between two points
export function bolt(pool: Particle[], from: Point, to: Point, color: string, core: string, delay: number) {
  const steps = 12
  let last = from
  for (let i = 1; i <= steps; i++) {
    const share = i / steps
    const sway = i === steps ? 0 : 14
    const next = { x: from.x + (to.x - from.x) * share + jitter(sway), y: from.y + (to.y - from.y) * share + jitter(sway) }
    const [start, end] = [last, next]
    scatter(pool, 4, (j) => ({ x: start.x + ((end.x - start.x) * j) / 4, y: start.y + ((end.y - start.y) * j) / 4, color: j % 2 ? core : color, size: 2, life: 0.18, delay }))
    last = next
  }
}

const look = (colors: Colors, glyph: Glyph, burst: Burst): Look => ({
  colors,
  glyph,
  burst: (pool, at, power) => burst(pool, at, power, colors),
})

export const LOOKS: Record<Element, Look> = {
  tide: look(['#3f9be8', '#bfe8ff', '#1d5c9e'], 'drop', (pool, at, power, [main, light]) => {
    ring(pool, { x: at.x, y: at.y + 12 }, light, 22, 90, 0.4)
    fling(pool, at, 12 * power, 75, (i) => ({ glyph: 'drop', color: i % 3 ? main : light, vy: -30 - Math.random() * 70, ay: 260, life: 0.5 }))
  }),
  ember: look(['#ff7a2a', '#ffd84a', '#c4321a'], 'flame', (pool, at, power, [main, light, dark]) => {
    scatter(pool, 16 * power, (i) => ({
      glyph: 'flame', color: [main, light, dark][i % 3]!, x: at.x + jitter(34), y: at.y + 14 + jitter(12),
      vx: jitter(24), vy: -40 - Math.random() * 50, size: i % 4 ? 1 : 2, life: 0.3 + Math.random() * 0.25, delay: (i % 5) * 0.025,
    }))
  }),
  bloom: look(['#6cc95a', '#ff9ec4', '#2c7033'], 'leaf', (pool, at, power, [main, pink, dark]) => {
    scatter(pool, 16 * power, (i) => {
      const angle = around(i, 16 * power)
      return {
        glyph: 'leaf', color: [main, pink, dark, main][i % 4]!, x: at.x, y: at.y, life: 0.5,
        vx: Math.cos(angle) * 90, vy: Math.sin(angle) * 60, ax: -Math.sin(angle) * 260, ay: Math.cos(angle) * 200,
      }
    })
  }),
  gale: look(['#a9dcd6', '#ffffff', '#3f7f83'], 'streak', (pool, at, power, [main, light, dark]) => {
    scatter(pool, 14 * power, (i) => ({
      glyph: 'streak', color: [main, light, dark][i % 3]!, x: at.x - 40 + jitter(14), y: at.y - 24 + (i % 7) * 7,
      vx: 190 + jitter(60), vy: jitter(10), ax: -220, size: i % 3 ? 1 : 2, life: 0.34, delay: (i % 4) * 0.035,
    }))
  }),
  stone: look(['#b99a72', '#e0cba4', '#6a4c2c'], 'rock', (pool, at, power, [main, light, dark]) => {
    scatter(pool, 7 * power, (i) => ({
      glyph: 'rock', color: i % 2 ? main : dark, x: at.x + jitter(40), y: at.y - 56 + jitter(16),
      vx: jitter(20), vy: 60, ay: 620, size: i % 3 ? 1 : 2, life: 0.36, delay: (i % 4) * 0.03,
    }))
    fling(pool, { x: at.x, y: at.y + 16 }, 14, 55, () => ({ color: light, size: 2, life: 0.3, delay: 0.2 }))
  }),
  spark: look(['#ffd84a', '#fffbe0', '#a17400'], 'star', (pool, at, power, [main, light]) => {
    bolt(pool, { x: at.x + jitter(24), y: at.y - 76 }, at, main, light, 0)
    if (power > 1) bolt(pool, { x: at.x + jitter(40), y: at.y - 76 }, at, main, light, 0.09)
    fling(pool, at, 10 * power, 120, (i) => ({ color: i % 2 ? main : light, size: 2, life: 0.24 }))
  }),
  frost: look(['#cdeefb', '#ffffff', '#4d8fb5'], 'crystal', (pool, at, power, [main, light, dark]) => {
    fling(pool, at, 9 * power, 80, (i) => ({ glyph: 'crystal', color: [main, light, dark][i % 3]!, size: i % 4 ? 1 : 2, ay: 90, life: 0.55 }))
    ring(pool, at, light, 16, 60, 1)
  }),
  venom: look(['#b065d6', '#d9f26a', '#5b2478'], 'bubble', (pool, at, power, [main, acid, dark]) => {
    scatter(pool, 13 * power, (i) => ({
      glyph: i % 3 ? 'bubble' : 'orb', color: [dark, main, acid][i % 3]!, x: at.x + jitter(32), y: at.y + 16 + jitter(10),
      vx: jitter(16), vy: -20 - Math.random() * 44, size: i % 5 ? 1 : 2, life: 0.3 + Math.random() * 0.3, delay: (i % 5) * 0.035,
    }))
  }),
  gloom: look(['#8a78c8', '#211c3a', '#c3a8ff'], 'orb', (pool, at, power, [main, dark, light]) => {
    scatter(pool, 16 * power, (i) => {
      const angle = around(i, 16 * power)
      return {
        glyph: 'orb', color: [dark, main, light, dark][i % 4]!, x: at.x + Math.cos(angle) * 34, y: at.y + Math.sin(angle) * 34,
        vx: -Math.cos(angle) * 40 - Math.sin(angle) * 60, vy: -Math.sin(angle) * 40 + Math.cos(angle) * 60,
        ax: -Math.cos(angle) * 190, ay: -Math.sin(angle) * 190, life: 0.42,
      }
    })
    spawn(pool, { glyph: 'orb', color: dark, x: at.x, y: at.y, size: 4, life: 0.16, delay: 0.24 })
  }),
  lumen: look(['#ffe27a', '#ffffff', '#e0a63c'], 'star', (pool, at, power, [main, light, dark]) => {
    scatter(pool, 3 * power, (i) => ({ glyph: 'bar', color: i % 3 ? main : light, x: at.x + jitter(30), y: at.y - 26, size: 1 + (i % 2), life: 0.26, delay: i * 0.035 }))
    fling(pool, at, 9 * power, 90, (i) => ({ glyph: i % 3 ? 'dot' : 'star', color: [main, light, dark][i % 3]!, size: i % 3 ? 2 : 1, life: 0.36 }))
  }),
}
