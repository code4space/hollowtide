import type { Ctx, Spot } from '../../../../stage/canvas'
import { drawGlow } from '../../../../stage/glow'
import { chance } from '../../../../stage/strokes'
import { drawOval, FLAT } from './ripples'

const COUNT = 13
const STRIDE = 15
const APART = 0.09
const FADES = 1.6
const LASTS = COUNT * APART + FADES
const KEPT = 0.7
const GLIMMER = [30, 84, 92] as const
const { max, min, round, sin, hypot } = Math

// Air that comes up behind somebody who swims away, or home again
export class Bubbles {
  private age = LASTS
  private from: Spot = [0, 0]
  private to: Spot = [0, 0]
  private count = 0
  private kept = 0
  private stays = false

  run(from: Spot, to: Spot, stays = false) {
    const count = min(COUNT, round(hypot(to[0] - from[0], to[1] - from[1]) / STRIDE) + 2)
    Object.assign(this, { from, to, stays, count, kept: stays ? KEPT : 0, age: 0 })
  }
  release() { this.stays = false }
  clear() { Object.assign(this, { stays: false, kept: 0, age: LASTS }) }
  step(dt: number) {
    this.age += dt
    if (!this.stays) this.kept = max(0, this.kept - (dt * KEPT) / FADES)
  }

  draw(ctx: Ctx, x: number, y: number) {
    if (this.age >= LASTS && !this.kept) return
    for (let i = 0; i < this.count; i++) {
      const since = this.age - i * APART
      if (since < 0 || (since > FADES && !this.kept)) continue
      const share = i / max(1, this.count - 1)
      const [px, py] = [x + this.from[0] + (this.to[0] - this.from[0]) * share, y + this.from[1] + (this.to[1] - this.from[1]) * share + sin(i * 1.9) * 4]
      const light = max(1 - since / FADES, this.kept)
      drawGlow(ctx, px, py, 13, GLIMMER, light)
      // Each one swells, bursts, and the next one follows
      for (let k = 0; k < 3; k++) {
        const own = (this.age * 0.8 + chance(i * 3 + k, 5)) % 1
        const [bx, by] = [round(px + (chance(i * 3 + k, 6) - 0.5) * 13), round(py + (chance(i * 3 + k, 7) - 0.5) * 6 - own * 5)]
        if (own > 0.84) drawOval(ctx, bx, by, 5, 5 * FLAT, '#dff8f4', light)
        else {
          ctx.globalAlpha = light
          ctx.fillStyle = own > 0.5 ? '#bff0f2' : '#6fc0cc'
          const size = own > 0.4 ? 3 : 2
          ctx.fillRect(bx - 1, by - 1, size, size)
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(bx - 1, by - 1, 1, 1)
        }
      }
    }
    ctx.globalAlpha = 1
  }
}
