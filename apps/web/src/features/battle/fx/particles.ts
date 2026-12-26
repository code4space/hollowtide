export type Glyph =
  | 'dot' | 'drop' | 'flame' | 'leaf' | 'streak' | 'rock' | 'crystal' | 'bubble' | 'orb' | 'star' | 'plus' | 'chevron' | 'bar'
  | 'crescent' | 'note' | 'pillar' | 'fang' | 'jaw' | 'petal' | 'feather' | 'flake' | 'hoop' | 'coin'
  | 'chip' | 'plate' | 'shard' | 'dash' | 'bolt' | 'puddle' | 'blaze' | 'boulder' | 'ball' | 'ringlet' | 'flare' | 'flareWide' | 'flareGrand'

export type Landing = 'bounce' | 'splash' | 'rest'

export interface Particle {
  alive: boolean
  glyph: Glyph
  color: string
  x: number
  y: number
  vx: number
  vy: number
  ax: number
  ay: number
  size: number
  // Seconds; negative age waits
  age: number
  life: number
  // Where it lands, and what it does there
  floor: number | null
  lands: Landing
  bounce: number
  // Slowed by the air, per second
  drag: number
  // Swings from side to side, px per second
  sway: number
  // Chance of a new course with every step
  jumpy: number
}

export const CAPACITY = 460

export const createPool = (capacity = CAPACITY): Particle[] =>
  Array.from({ length: capacity }, () => ({
    alive: false, glyph: 'dot', color: '#fff', x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, size: 1, age: 0, life: 0,
    floor: null, lands: 'rest', bounce: 0, drag: 0, sway: 0, jumpy: 0,
  }))

export type Seed = Partial<Omit<Particle, 'alive' | 'age'>> & { delay?: number }

// Reuses slots, drops extras when full
export function spawn(pool: Particle[], seed: Seed) {
  const slot = pool.find((particle) => !particle.alive)
  if (!slot) return
  slot.alive = true
  slot.glyph = seed.glyph ?? 'dot'
  slot.color = seed.color ?? '#fff'
  slot.x = seed.x ?? 0
  slot.y = seed.y ?? 0
  slot.vx = seed.vx ?? 0
  slot.vy = seed.vy ?? 0
  slot.ax = seed.ax ?? 0
  slot.ay = seed.ay ?? 0
  slot.size = seed.size ?? 1
  slot.life = seed.life ?? 0.4
  slot.age = -(seed.delay ?? 0)
  slot.floor = seed.floor ?? null
  slot.lands = seed.lands ?? 'rest'
  slot.bounce = seed.bounce ?? 0
  slot.drag = seed.drag ?? 0
  slot.sway = seed.sway ?? 0
  slot.jumpy = seed.jumpy ?? 0
}

const PUDDLE = 0.2
const TIRED = 34
const LEAP = 260

function land(particle: Particle, floor: number) {
  particle.y = floor
  if (particle.lands === 'bounce' && particle.vy * particle.bounce > TIRED) {
    particle.vy *= -particle.bounce
    particle.vx *= 0.7
    return
  }
  particle.vx = particle.vy = particle.ax = particle.ay = particle.sway = particle.jumpy = 0
  particle.floor = null
  if (particle.lands !== 'splash') return
  particle.glyph = 'puddle'
  particle.life = Math.min(particle.life, particle.age + PUDDLE)
}

// Returns how many are still alive
export function step(pool: Particle[], seconds: number) {
  let live = 0
  for (let i = 0; i < pool.length; i++) {
    const particle = pool[i]!
    if (!particle.alive) continue
    particle.age += seconds
    if (particle.age >= particle.life) {
      particle.alive = false
      continue
    }
    live++
    if (particle.age < 0) continue
    particle.vx += particle.ax * seconds
    particle.vy += particle.ay * seconds
    if (particle.drag) {
      const kept = Math.max(0, 1 - particle.drag * seconds)
      particle.vx *= kept
      particle.vy *= kept
    }
    if (particle.jumpy && Math.random() < particle.jumpy) {
      particle.vx += (Math.random() - 0.5) * LEAP
      particle.vy -= Math.random() * LEAP * 0.4
    }
    particle.x += (particle.vx + Math.sin(particle.age * 9 + i) * particle.sway) * seconds
    particle.y += particle.vy * seconds
    if (particle.floor !== null && particle.vy > 0 && particle.y >= particle.floor) land(particle, particle.floor)
  }
  return live
}
