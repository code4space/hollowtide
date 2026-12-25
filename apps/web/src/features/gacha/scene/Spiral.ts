import type { Art } from '../../../stage/art'
import { clamp, type Ctx, type RGB, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { css, dimmed, lifted } from './tierLight'

const IDLE: RGB = [120, 214, 190]
const TAIL = 16

// The old carving. A small light walks along it, a guest fills it.
export class Spiral {
  private readonly path: readonly Spot[]
  private filled = 0
  private goal = 0
  private color: RGB = IDLE

  constructor(art: Art) {
    this.path = art.marks('tree', 'spiral')
  }

  light(color: RGB | null) {
    if (color) this.color = color
    this.goal = color ? 1 : 0
  }

  settle() {
    this.filled = this.goal
  }

  step(dt: number) {
    this.filled = clamp(this.filled + Math.sign(this.goal - this.filled) * dt * (this.goal ? 2.6 : 1.4))
  }

  draw(ctx: Ctx, x: number, y: number, time: number) {
    const { path, color } = this
    const lit = Math.round(this.filled * path.length)
    const [cx, cy] = path[0]!
    if (lit) {
      const pulse = 0.8 + Math.sin(time * 2.2) * 0.2
      drawGlow(ctx, x + cx, y + cy, 34, dimmed(color, 0.5), this.filled * pulse * 0.8)
      path.slice(0, lit).forEach(([px, py], i) => {
        ctx.fillStyle = css(lifted(color, i % 9 === Math.floor(time * 8) % 9 ? 0.85 : 0.3))
        ctx.fillRect(x + px, y + py, 1, 1)
      })
      return
    }
    const head = Math.floor((time * 13) % (path.length * 3))
    for (let i = Math.max(0, head - TAIL); i <= Math.min(head, path.length - 1); i++) {
      ctx.globalAlpha = 1 - (head - i) / TAIL
      ctx.fillStyle = css(IDLE)
      ctx.fillRect(x + path[i]![0], y + path[i]![1], 1, 1)
    }
    ctx.globalAlpha = 1
  }
}
