import type { Ctx } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'

const COUNT = 11
// Dots between two steps, where the way is short
const STRIDE = 12
const APART = 0.075
const FADES = 1.5
const LASTS = COUNT * APART + FADES
const GLIMMER = [34, 92, 84] as const
// How bright the trail of somebody who left stays
const KEPT = 0.62
// A pad and three toes
const PAW = [[1, 0], [3, 0], [0, 2], [1, 3], [2, 3], [3, 3], [4, 2], [1, 4], [2, 4], [3, 4]] as const

// Steps that light up in the grass, one after the other
export class Prints {
  private age = LASTS
  private from: readonly [number, number] = [0, 0]
  private to: readonly [number, number] = [0, 0]

  private stays = false
  private count = COUNT

  run(from: readonly [number, number], to: readonly [number, number], stays = false) {
    const count = Math.min(COUNT, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / STRIDE) + 1)
    Object.assign(this, { from, to, stays, count, age: 0 })
  }
  // Fades like any other
  release() {
    if (this.stays) Object.assign(this, { stays: false, age: Math.max(this.age, LASTS - FADES * KEPT) })
  }
  clear() {
    this.stays = false
    this.age = LASTS
  }
  step(dt: number) {
    this.age += dt
  }

  draw(ctx: Ctx, x: number, y: number) {
    if (this.age >= LASTS && !this.stays) return
    for (let i = 0; i < this.count; i++) {
      const since = this.age - i * APART
      if (since < 0 || (since > FADES && !this.stays)) continue
      const share = i / Math.max(1, this.count - 1)
      const [px, py] = [Math.round(x + this.from[0] + (this.to[0] - this.from[0]) * share), Math.round(y + this.from[1] + (this.to[1] - this.from[1]) * share + (i % 2 ? 4 : -3))]
      const light = Math.max(1 - since / FADES, this.stays ? KEPT + Math.sin(this.age * 1.8 - i * 0.7) * 0.16 : 0)
      drawGlow(ctx, px + 2, py + 2, 11, GLIMMER, light)
      ctx.globalAlpha = light
      ctx.fillStyle = since < 0.12 ? '#ffffff' : '#a9f5df'
      for (const [dx, dy] of PAW) ctx.fillRect(px + dx, py + dy, 1, 1)
    }
    ctx.globalAlpha = 1
  }
}
