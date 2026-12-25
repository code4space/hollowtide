import type { Art } from '../../../stage/art'
import type { Ctx, Random } from '../../../stage/canvas'

interface Watcher { name: string; x: number; beat: number; deep: number }
const KINDS = 6
const APART = 21

// Heads behind the ropes
export class Crowd {
  private folk: Watcher[] = []
  private time = 0
  private joy = 0

  constructor(private readonly art: Art, private readonly random: Random) {}

  look(width: number) {
    this.folk = Array.from({ length: Math.ceil(width / APART) + 1 }, (_, i) => ({
      name: `folk-${Math.floor(this.random() * KINDS)}`, x: i * APART + Math.round((this.random() - 0.5) * 9), beat: this.random() * 7, deep: Math.round(this.random() * 6),
    }))
  }

  cheer() {
    this.joy = 1
  }

  settle() {
    this.time = 0
    this.joy = 0
  }

  step(dt: number) {
    this.time += dt
    this.joy = Math.max(0, this.joy - dt * 0.3)
  }

  draw(ctx: Ctx, y: number) {
    for (const { name, x, beat, deep } of this.folk) {
      const hop = Math.abs(Math.sin(this.time * 7 + beat)) * 7 * this.joy + (Math.sin(this.time * 1.1 + beat) > 0.6 ? 1 : 0)
      this.art.draw(ctx, name, x, y + deep - Math.round(hop))
    }
  }
}
