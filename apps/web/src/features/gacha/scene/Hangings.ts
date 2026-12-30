import type { Art } from '../../../stage/art'
import type { Ctx } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import type { Hanging } from './layout'

interface Swing extends Hanging { angle: number; speed: number; beat: number }

const STRING = '#1c1a30'
const STRING_LIT = '#7a6a5c'
const SHINE = [150, 122, 62] as const

// Charms of earlier drifters on their strings
export class Hangings {
  private swings: Swing[] = []

  constructor(private readonly art: Art) {}

  look(hangings: readonly Hanging[]) {
    this.swings = hangings.map((hanging, i) => ({ ...hanging, angle: 0.05, speed: 0, beat: i * 1.9 }))
  }

  push(force: number) {
    this.swings.forEach((swing, i) => { swing.speed += force * (i % 2 ? 1 : -0.8) * (0.7 + (i % 3) * 0.2) })
  }

  // The pointer brushes past
  touch(x: number, y: number, speed: number) {
    for (const swing of this.swings) if (Math.abs(swing.x - x) < 9 && y > swing.y && y < swing.y + swing.long + 14) swing.speed += Math.max(-1.6, Math.min(1.6, speed * 0.06))
  }

  step(dt: number, time: number) {
    for (const swing of this.swings) {
      const breeze = Math.sin(time * 0.7 + swing.beat) * 0.34
      swing.speed += (-swing.angle * (620 / swing.long) + breeze - swing.speed * 0.55) * dt
      swing.angle += swing.speed * dt
    }
  }

  // They answer to a guest with a little light
  drawShine(ctx: Ctx, x: number, y: number, power: number, time: number) {
    if (power <= 0.02) return
    this.swings.forEach(({ x: hx, y: hy, long, angle }, i) => {
      const lean = Math.sin(angle) * long
      drawGlow(ctx, x + hx + lean, y + hy + long + 6, 15, SHINE, power * (0.62 + Math.sin(time * 5 + i * 1.7) * 0.3))
    })
  }

  draw(ctx: Ctx, x: number, y: number) {
    for (const { name, x: hx, y: hy, long, angle } of this.swings) {
      const lean = Math.sin(angle)
      for (let s = 0; s <= long; s++) {
        ctx.fillStyle = s % 5 === 4 ? STRING_LIT : STRING
        ctx.fillRect(x + hx + Math.round(lean * s), y + hy + s, 1, 1)
      }
      this.art.draw(ctx, name, x + hx + Math.round(lean * long), y + hy + long)
    }
  }
}
