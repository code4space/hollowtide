import type { Art } from '../../../stage/art'
import { clamp, type Ctx, type RGB, type Spot } from '../../../stage/canvas'
import { drawGlow, drawRing } from '../../../stage/glow'
import { css, dimmed, lifted } from './tierLight'

const IDLE: RGB = [120, 214, 190]
const TAIL = 16
const HEADS = 5

export type Carving =
  // A small light walks along it, or many while somebody is called
  | { kind: 'idle'; called: number }
  // All in one colour. Omen counts from when the tier is told
  | { kind: 'lit'; color: RGB; fresh: number; omen: number; rings: number }
  | { kind: 'out' }

// The old carving over the hollow. It never shows half an answer
export class Spiral {
  private readonly path: readonly Spot[]

  constructor(art: Art) {
    this.path = art.marks('tree', 'spiral')
  }

  draw(ctx: Ctx, x: number, y: number, time: number, carving: Carving) {
    if (carving.kind === 'idle') this.drawWalk(ctx, x, y, time, carving.called)
    if (carving.kind === 'lit') this.drawLit(ctx, x, y, time, carving)
  }

  private drawLit(ctx: Ctx, x: number, y: number, time: number, { color, fresh, omen, rings }: Extract<Carving, { kind: 'lit' }>) {
    const { path } = this
    const [cx, cy] = path[0]!
    const flash = clamp(1 - fresh / 0.16)
    const shine = Math.floor(time * 8) % 9
    drawGlow(ctx, x + cx, y + cy, 34, dimmed(color, 0.5), 0.64 + Math.sin(time * 2.2) * 0.16)
    drawGlow(ctx, x + cx, y + cy, 46, dimmed(color, 0.7), flash)
    path.forEach(([px, py], i) => {
      ctx.fillStyle = css(lifted(color, Math.max(flash * 0.9, i % 9 === shine ? 0.85 : 0.3)))
      ctx.fillRect(x + px, y + py, 1, 1)
    })
    for (let i = 0; i < rings; i++) {
      const share = (omen - i * 0.16) / 0.9
      if (share > 0 && share < 1) drawRing(ctx, x + cx, y + cy, 18 + share * 150, 18 + share * 130, css(lifted(color, 0.35)), (1 - share) * 0.9)
    }
  }

  private drawWalk(ctx: Ctx, x: number, y: number, time: number, called: number) {
    const { path } = this
    const heads = called > 0 ? HEADS : 1
    const lap = called > 0 ? path.length : path.length * 3
    const pace = called > 0 ? 40 + Math.min(called, 1) * 70 : 13
    for (let light = 0; light < heads; light++) {
      const walked = Math.floor(time * pace + (light * path.length) / heads) % lap
      // Called, the light runs inwards
      const head = called > 0 ? path.length - 1 - walked : walked
      for (let i = 0; i < TAIL; i++) {
        const spot = path[called > 0 ? head + i : head - i]
        if (!spot) continue
        ctx.globalAlpha = 1 - i / TAIL
        ctx.fillStyle = css(IDLE)
        ctx.fillRect(x + spot[0], y + spot[1], 1, 1)
      }
    }
    ctx.globalAlpha = 1
  }
}
