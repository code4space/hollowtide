import type { Art } from '../../../stage/art'
import type { Ctx } from '../../../stage/canvas'
import type { Tuft } from './layout'

interface Blade extends Tuft { push: number; speed: number; beat: number }

const REACH = 34
const STIFF = 90
const DAMP = 9

// Reeds and grass that give way to whatever passes
export class Grass {
  private readonly blades = new Map<readonly Tuft[], Blade[]>()

  constructor(private readonly art: Art) {}

  look(beds: readonly (readonly Tuft[])[]) {
    this.blades.clear()
    for (const bed of beds) this.blades.set(bed, bed.map((tuft, i) => ({ ...tuft, push: 0, speed: 0, beat: tuft.x * 0.05 + i })))
  }

  // Somebody pushes through at x with this much force
  part(x: number, y: number, force: number) {
    for (const bed of this.blades.values()) for (const blade of bed) {
      const gap = blade.x - x
      if (Math.abs(gap) > REACH || Math.abs(blade.y - y) > 26) continue
      blade.speed += (Math.sign(gap || 1) * (1 - Math.abs(gap) / REACH) * 0.8 + (Math.random() - 0.5) * 0.7) * force
    }
  }

  step(dt: number) {
    for (const bed of this.blades.values()) for (const blade of bed) {
      blade.speed += (-blade.push * STIFF - blade.speed * DAMP) * dt
      blade.push = Math.max(-16, Math.min(16, blade.push + blade.speed * dt))
    }
  }

  draw(ctx: Ctx, bed: readonly Tuft[], x: number, y: number, time: number) {
    for (const blade of this.blades.get(bed) ?? []) {
      const breeze = Math.sin(time * 1.1 - blade.x * 0.018) * 1.7 + Math.sin(time * 2.3 + blade.beat) * 0.8
      this.art.bend(ctx, blade.name, x + blade.x, y + blade.y, breeze + blade.push, blade)
    }
  }
}
