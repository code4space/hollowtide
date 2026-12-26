import type { Ctx } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'

const COUNT = 11
// Dots between two steps, where the way is short
const STRIDE = 14
const APART = 0.075
const FADES = 1.5
const LASTS = COUNT * APART + FADES
const GLIMMER = [34, 92, 84] as const
// How bright the trail of somebody who left stays
const KEPT = 0.62
// Four toes and a pad: left, top, width, height
const PAW = [[2, 0, 2, 2], [5, 0, 2, 2], [0, 2, 2, 2], [7, 2, 2, 2], [3, 3, 3, 1], [2, 4, 5, 2], [3, 6, 3, 1]] as const
const MIDDLE = 4
const EDGE = '#0b3b37'

// Steps that light up in the grass, one after the other
export class Prints {
  private age = LASTS
  private from: readonly [number, number] = [0, 0]
  private to: readonly [number, number] = [0, 0]
  private count = COUNT
  // Light that does not fade before somebody lets it go
  private kept = 0
  private stays = false

  run(from: readonly [number, number], to: readonly [number, number], stays = false) {
    const count = Math.min(COUNT, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / STRIDE) + 1)
    Object.assign(this, { from, to, stays, count, kept: stays ? KEPT : 0, age: 0 })
  }
  release() {
    this.stays = false
  }
  clear() {
    Object.assign(this, { stays: false, kept: 0, age: LASTS })
  }
  step(dt: number) {
    this.age += dt
    if (!this.stays) this.kept = Math.max(0, this.kept - (dt * KEPT) / FADES)
  }

  draw(ctx: Ctx, x: number, y: number) {
    if (this.age >= LASTS && !this.kept) return
    for (let i = 0; i < this.count; i++) {
      const since = this.age - i * APART
      if (since < 0 || (since > FADES && !this.kept)) continue
      const share = i / Math.max(1, this.count - 1)
      const [px, py] = [Math.round(x + this.from[0] + (this.to[0] - this.from[0]) * share), Math.round(y + this.from[1] + (this.to[1] - this.from[1]) * share + (i % 2 ? 4 : -3))]
      const light = Math.max(1 - since / FADES, this.kept * (1 + Math.sin(this.age * 1.8 - i * 0.7) * 0.25))
      drawGlow(ctx, px, py, 15, GLIMMER, light)
      ctx.globalAlpha = light
      for (const [ink, down] of [[EDGE, 1], [since < 0.12 ? '#ffffff' : '#a9f5df', 0]] as const) {
        ctx.fillStyle = ink
        for (const [dx, dy, wide, high] of PAW) ctx.fillRect(px + dx - MIDDLE, py + dy - MIDDLE + down, wide, high)
      }
    }
    ctx.globalAlpha = 1
  }
}
