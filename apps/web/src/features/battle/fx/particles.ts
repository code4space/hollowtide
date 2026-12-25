export type Glyph =
  | 'dot' | 'drop' | 'flame' | 'leaf' | 'streak' | 'rock' | 'crystal' | 'bubble' | 'orb' | 'star' | 'plus' | 'chevron' | 'bar'
  | 'crescent' | 'note' | 'pillar' | 'fang' | 'jaw' | 'petal' | 'feather' | 'flake' | 'hoop' | 'coin'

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
}

export const CAPACITY = 460

export const createPool = (capacity = CAPACITY): Particle[] =>
  Array.from({ length: capacity }, () => ({
    alive: false, glyph: 'dot', color: '#fff', x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, size: 1, age: 0, life: 0,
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
    particle.x += particle.vx * seconds
    particle.y += particle.vy * seconds
  }
  return live
}
