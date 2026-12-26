import type { Element } from '@hollowtide/contracts'
import { jitter, scatter, type Look, type Point } from './elements'
import { spawn, type Particle } from './particles'

export interface Struck {
  at: Point
  // The ground under it
  floor: number
  // 1 to 4, see blow.ts
  power: number
  // Which way it flies
  away: 1 | -1
}
type Colors = Look['colors']
type Impact = (pool: Particle[], struck: Struck, colors: Colors) => void

const TURN = Math.PI * 2
const some = (low: number, high: number) => low + Math.random() * (high - low)
const pick = <T>(list: readonly T[], i: number) => list[i % list.length]!

// The moment of contact, the same for all: larger with weight
export function contact(pool: Particle[], { at, power }: Struck, color = '#ffffff') {
  const glyph = power < 2 ? 'flare' : power < 4 ? 'flareWide' : 'flareGrand'
  spawn(pool, { glyph, color, x: at.x, y: at.y, life: 0.1 + power * 0.02 })
  spawn(pool, { glyph: power < 3 ? 'flare' : 'flareWide', color: '#ffffff', x: at.x, y: at.y, life: 0.07 + power * 0.015 })
  if (power < 2) return
  const rays = 5 + power * 2
  scatter(pool, rays * 3, (i) => {
    const angle = (Math.floor(i / 3) / rays) * TURN + 0.2
    const speed = 150 + power * 45 - (i % 3) * 26
    return { x: at.x + Math.cos(angle) * 9, y: at.y + Math.sin(angle) * 9, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color: i % 3 ? color : '#ffffff', size: i % 3 ? 1 : 2, life: 0.12 + power * 0.02 }
  })
  if (power > 2) scatter(pool, 26, (i) => ({
    x: at.x, y: at.y, vx: Math.cos((i / 26) * TURN) * 190, vy: Math.sin((i / 26) * TURN) * 190 * 0.8, color, size: power > 3 ? 2 : 1, life: 0.24,
  }))
}

// Dust along the ground, for bodies that slide back
function dust(pool: Particle[], { at, floor, power, away }: Struck, color: string) {
  scatter(pool, 3 + power * 2, (i) => ({ glyph: i % 3 ? 'dot' : 'orb', color, x: at.x + jitter(30), y: floor + jitter(5), vx: away * some(20, 60), vy: -some(4, 16), ax: -away * 60, size: i % 3 ? 2 : 1, life: some(0.25, 0.45) }))
}

export const IMPACTS: Record<Element, Impact> = {
  // Thrown up, comes down, and leaves small puddles
  tide: (pool, { at, floor, power, away }, [main, light, dark]) => {
    scatter(pool, 7 + power * 6, (i) => ({
      glyph: i % 4 ? 'drop' : 'dot', color: pick([main, light, main, dark], i), x: at.x + jitter(16), y: at.y + jitter(18), vx: jitter(90) + away * some(10, 70), vy: -some(60, 110 + power * 28),
      ay: 470, size: i % 4 ? 1 : 2, life: 0.9, floor: floor + jitter(9), lands: 'splash',
    }))
    scatter(pool, 12 + power * 3, (i) => ({ glyph: 'streak', color: light, x: at.x, y: floor, vx: Math.cos(i) * (50 + power * 16), vy: Math.sin(i) * 13, life: 0.3, delay: 0.05 }))
  },
  // Licks upwards, and embers stay in the air
  ember: (pool, { at, floor, power }, [main, light, dark]) => {
    scatter(pool, 6 + power * 4, (i) => ({ glyph: i % 3 ? 'flame' : 'blaze', color: pick([dark, main, main, light], i), x: at.x + jitter(34), y: at.y + some(0, 22), vx: jitter(40), vy: -some(50, 90 + power * 12), ay: -40, size: 1, life: some(0.24, 0.46), delay: (i % 4) * 0.02 }))
    scatter(pool, 5 + power * 5, (i) => ({ color: pick([light, main], i), x: at.x + jitter(12), y: at.y, vx: jitter(190), vy: -some(40, 150), ay: 330, size: i % 3 ? 1 : 2, life: some(0.4, 0.8), floor: floor + jitter(8), lands: 'bounce', bounce: 0.3 }))
    scatter(pool, power * 2, (i) => ({ color: pick([main, light], i), x: at.x + jitter(40), y: at.y + jitter(20), vy: -some(16, 34), sway: 26, size: 1, life: some(0.6, 1), delay: 0.08 }))
  },
  // Petals let go and take their time
  bloom: (pool, { at, floor, power, away }, [main, pink, dark]) => {
    scatter(pool, 5 + power * 4, (i) => ({ glyph: 'petal', color: pick([pink, '#ffd9e8', pink], i), x: at.x + jitter(20), y: at.y + jitter(20), vx: jitter(80) + away * 18, vy: -some(30, 76), ay: 105, drag: 1.7, sway: 34, size: i % 4 ? 1 : 2, life: some(0.7, 1.1), floor: floor + jitter(9), lands: 'rest' }))
    scatter(pool, 4 + power * 3, (i) => {
      const angle = some(0, TURN)
      return { glyph: 'leaf', color: pick([main, dark], i), x: at.x, y: at.y, vx: Math.cos(angle) * 120, vy: Math.sin(angle) * 80, drag: 4, ay: 60, size: 1, life: 0.42 }
    })
  },
  // Everything goes one way, in long cuts
  gale: (pool, { at, power, away }, [main, light, dark]) => {
    scatter(pool, 8 + power * 5, (i) => ({ glyph: 'streak', color: pick([light, main, dark], i), x: at.x - away * some(20, 46), y: at.y - 26 + (i % 9) * 6.5, vx: away * some(200, 300 + power * 30), vy: (i % 9) * 4 - 16, drag: 2.4, size: i % 3 ? 1 : 2, life: some(0.2, 0.36), delay: (i % 4) * 0.022 }))
    scatter(pool, 2 + power, (i) => ({ glyph: 'crescent', color: pick([light, main], i), x: at.x - away * 14, y: at.y - 16 + i * 9, vx: away * 170, size: 1, life: 0.2, delay: i * 0.03 }))
  },
  // Chips off the block: heavy, and they jump once or twice
  stone: (pool, struck, [main, light, dark]) => {
    const { at, floor, power, away } = struck
    scatter(pool, 7 + power * 5, (i) => ({ glyph: i % 7 === 0 && power > 2 ? 'boulder' : i % 3 ? 'chip' : 'rock', color: pick([dark, '#4a3420', main, dark], i), x: at.x + jitter(18), y: at.y + jitter(16), vx: jitter(120) + away * 34, vy: -some(50, 120 + power * 20), ay: 640, size: i % 7 && i % 5 === 0 ? 2 : 1, life: some(0.65, 0.95), floor: floor + jitter(9), lands: 'bounce', bounce: 0.45 }))
    dust(pool, struck, light)
  },
  // Does not fall, it hops about
  spark: (pool, { at, floor, power }, [main, light]) => {
    scatter(pool, 8 + power * 6, (i) => {
      const angle = some(0, TURN)
      const speed = some(120, 220 + power * 26)
      return { glyph: i % 5 ? 'dash' : 'star', color: pick([light, main, '#5fb8f0'], i), x: at.x, y: at.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, ay: 420, jumpy: 0.05, size: 1, life: some(0.2, 0.5), floor: floor + jitter(8), lands: 'bounce', bounce: 0.8 }
    })
    // Each with a dark edge, or sand swallows it
    for (let i = 0; i <= power; i++) {
      const [x, y, delay] = [at.x + jitter(52), at.y + jitter(40), i * 0.04]
      scatter(pool, 3, (layer) => ({ glyph: 'bolt', color: ['#1f4f8a', '#1f4f8a', i % 2 ? light : main][layer]!, x: x + [1, -1, 0][layer]!, y: y + (layer < 2 ? 1 : 0), life: 0.13, delay }))
    }
  },
  // Splinters, then glitter that sinks
  frost: (pool, { at, floor, power, away }, [main, light, dark]) => {
    scatter(pool, 5 + power * 4, (i) => {
      const angle = (i / (5 + power * 4)) * TURN + jitter(0.4)
      return { glyph: i % 3 ? 'shard' : 'crystal', color: pick([light, main, dark], i), x: at.x, y: at.y, vx: Math.cos(angle) * some(90, 150) + away * 24, vy: Math.sin(angle) * some(80, 130) - 30, ay: 300, size: 1, life: some(0.5, 0.8), floor: floor + jitter(9), lands: 'bounce', bounce: 0.22 }
    })
    scatter(pool, 3 + power * 3, (i) => ({ glyph: 'flake', color: light, x: at.x + jitter(44), y: at.y - 14 + jitter(24), vy: some(8, 26), sway: 14, size: 1, life: some(0.5, 0.9), delay: 0.08 + i * 0.012 }))
  },
  // Bubbles climb, drops stick
  venom: (pool, { at, floor, power, away }, [main, acid, dark]) => {
    scatter(pool, 4 + power * 3, (i) => ({ glyph: i % 4 ? 'bubble' : 'ringlet', color: pick([main, acid], i), x: at.x + jitter(34), y: at.y + some(0, 22), vy: -some(24, 58), sway: 22, size: 1, life: some(0.4, 0.8), delay: (i % 5) * 0.04 }))
    scatter(pool, 5 + power * 4, (i) => ({ glyph: i % 3 ? 'drop' : 'orb', color: pick([dark, main, acid], i), x: at.x + jitter(12), y: at.y, vx: jitter(110) + away * 26, vy: -some(40, 110), ay: 420, size: 1, life: 0.95, floor: floor + jitter(9), lands: 'splash' }))
  },
  // Light is drawn in, and what comes back is smoke
  gloom: (pool, { at, power }, [main, dark, light]) => {
    const count = 9 + power * 4
    scatter(pool, count, (i) => {
      const angle = (i / count) * TURN
      const far = 30 + power * 5
      return { glyph: i % 3 ? 'dot' : 'orb', color: pick([dark, main, light], i), x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far, vx: -Math.cos(angle) * far * 4.6 - Math.sin(angle) * 70, vy: -Math.sin(angle) * far * 4.6 + Math.cos(angle) * 70, size: i % 3 ? 2 : 1, life: 0.2 }
    })
    scatter(pool, 1 + power, (i) => ({ glyph: 'ball', color: i % 3 === 2 ? main : dark, x: at.x + (i ? jitter(16) : 0), y: at.y + (i ? jitter(16) : 0), life: 0.16, delay: 0.14 + i * 0.01 }))
    scatter(pool, 5 + power * 3, (i) => ({ glyph: i % 4 === 0 ? 'ball' : i % 3 ? 'orb' : 'dot', color: pick([dark, main, dark, light], i), x: at.x + jitter(26), y: at.y + jitter(22), vx: jitter(30), vy: -some(14, 44), sway: 30, size: 1, life: some(0.45, 0.8), delay: 0.2 }))
  },
  // A cross of light, and gold dust that hangs there
  lumen: (pool, { at, power }, [main, light, dark]) => {
    scatter(pool, 3, (i) => ({ glyph: i || power < 3 ? 'flareWide' : 'flareGrand', color: i < 2 ? main : '#ffffff', x: at.x, y: at.y - (i === 1 ? 18 : 0), life: 0.14 + power * 0.03, delay: i * 0.02 }))
    scatter(pool, 7 + power * 5, (i) => {
      const angle = some(0, TURN)
      return { glyph: i % 4 ? 'plus' : 'star', color: pick([main, light, dark], i), x: at.x, y: at.y, vx: Math.cos(angle) * some(60, 170), vy: Math.sin(angle) * some(60, 150), drag: 4.6, ay: 24, size: 1, life: some(0.4, 0.8) }
    })
  },
}

// Nothing but weight
export const PLAIN: Impact = (pool, struck) => {
  const { at, power, away } = struck
  scatter(pool, 4 + power * 3, (i) => ({ color: i % 2 ? '#ffffff' : '#e0cba4', x: at.x, y: at.y, vx: jitter(140) + away * 40, vy: jitter(120), drag: 3, size: i % 3 ? 1 : 2, life: 0.3 }))
  dust(pool, struck, '#cbb89a')
}

// Bits of brass off its guard, one handful for every point lost
export function chips(pool: Particle[], { at, floor, away }: Struck, lost: number) {
  scatter(pool, Math.min(5, lost) * 5, (i) => ({ glyph: i % 5 ? 'chip' : 'plate', color: pick(['#ffd35c', '#c98a1a', '#fff0b8'], i), x: at.x - away * 8 + jitter(10), y: at.y - 8 + jitter(14), vx: jitter(150) + away * 22, vy: -some(90, 190), ay: 620, size: 1, life: some(0.6, 0.9), floor: floor + jitter(8), lands: 'bounce', bounce: 0.5, delay: 0.02 }))
}
// Savings all over the floor
export function coins(pool: Particle[], { at, floor }: Struck) {
  scatter(pool, 22, (i) => ({ glyph: i % 4 ? 'coin' : 'star', color: pick(['#ffd35c', '#fff0b8', '#c98a1a'], i), x: at.x + jitter(16), y: at.y, vx: jitter(230), vy: -some(90, 230), ay: 560, size: 1, life: some(0.7, 1.1), floor: floor + jitter(12), lands: 'bounce', bounce: 0.55, delay: i * 0.012 }))
}
// The whole guard comes apart
export function burstGuard(pool: Particle[], struck: Struck) {
  const { at, floor } = struck
  scatter(pool, 34, (i) => {
    const angle = (i / 34) * TURN
    return { glyph: i % 3 ? 'chip' : 'plate', color: pick(['#ffd35c', '#c98a1a', '#fff0b8', '#ffffff'], i), x: at.x + Math.cos(angle) * 20, y: at.y + Math.sin(angle) * 24, vx: Math.cos(angle) * some(90, 220), vy: Math.sin(angle) * some(80, 170) - 70, ay: 560, size: i % 4 ? 1 : 2, life: some(0.6, 1), floor: floor + jitter(11), lands: 'bounce', bounce: 0.45 }
  })
}
