import type { Ctx, Random } from './canvas'

export interface Mote {
  x: number; y: number; vx: number; vy: number
  age: number; life: number
  size: number; color: string
  pull?: number
  // Sways like a leaf
  sway?: number
}

const LIMIT = 260

// Small bright bits: sparks, drops, pollen
export class Motes {
  private motes: Mote[] = []

  constructor(readonly random: Random) {}

  add(mote: Omit<Mote, 'age'>) {
    if (this.motes.length < LIMIT) this.motes.push({ age: 0, ...mote })
  }

  burst(x: number, y: number, count: number, colors: readonly string[], { force = 60, life = 0.8, pull = 90, up = 0.7, size = 1 } = {}) {
    for (let i = 0; i < count; i++) {
      const angle = this.random() * Math.PI * 2
      const speed = force * (0.35 + this.random() * 0.65)
      this.add({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.6 - force * up, life: life * (0.6 + this.random() * 0.6), size: this.random() > 0.7 ? size + 1 : size, color: colors[i % colors.length]!, pull })
    }
  }

  step(dt: number) {
    for (const mote of this.motes) {
      mote.age += dt
      mote.vy += (mote.pull ?? 0) * dt
      mote.x += (mote.vx + (mote.sway ? Math.sin(mote.age * 3.4 + mote.life * 9) * mote.sway : 0)) * dt
      mote.y += mote.vy * dt
    }
    this.motes = this.motes.filter(({ age, life }) => age < life)
  }

  clear() {
    this.motes = []
  }

  draw(ctx: Ctx) {
    for (const { x, y, age, life, size, color } of this.motes) {
      const rest = 1 - age / life
      ctx.globalAlpha = rest > 0.4 ? 1 : rest > 0.18 ? 0.66 : 0.33
      ctx.fillStyle = color
      ctx.fillRect(Math.round(x), Math.round(y), rest < 0.3 ? 1 : size, rest < 0.3 ? 1 : size)
    }
    ctx.globalAlpha = 1
  }
}
