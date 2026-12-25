import type { Ctx } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'

const COUNT = 11
const APART = 0.075
const FADES = 1.5
const LASTS = COUNT * APART + FADES
const GLIMMER = [34, 92, 84] as const
// A pad and three toes
const PAW = [[1, 0], [3, 0], [0, 2], [1, 3], [2, 3], [3, 3], [4, 2], [1, 4], [2, 4], [3, 4]] as const

// Steps that light up in the grass, one after the other
export class Prints {
  private age = LASTS
  private from: readonly [number, number] = [0, 0]
  private to: readonly [number, number] = [0, 0]

  run(from: readonly [number, number], to: readonly [number, number]) {
    Object.assign(this, { from, to, age: 0 })
  }
  clear() {
    this.age = LASTS
  }
  step(dt: number) {
    this.age += dt
  }

  draw(ctx: Ctx, x: number, y: number) {
    if (this.age >= LASTS) return
    for (let i = 0; i < COUNT; i++) {
      const since = this.age - i * APART
      if (since < 0 || since > FADES) continue
      const share = i / (COUNT - 1)
      const [px, py] = [Math.round(x + this.from[0] + (this.to[0] - this.from[0]) * share), Math.round(y + this.from[1] + (this.to[1] - this.from[1]) * share + (i % 2 ? 4 : -3))]
      const light = 1 - since / FADES
      drawGlow(ctx, px + 2, py + 2, 11, GLIMMER, light)
      ctx.globalAlpha = light
      ctx.fillStyle = since < 0.12 ? '#ffffff' : '#a9f5df'
      for (const [dx, dy] of PAW) ctx.fillRect(px + dx, py + dy, 1, 1)
    }
    ctx.globalAlpha = 1
  }
}
