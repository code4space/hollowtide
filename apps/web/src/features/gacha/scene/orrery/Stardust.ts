import { clamp, type Ctx, type Spot } from '../../../../stage/canvas'
import { chance } from '../../../../stage/strokes'

const STEP = 13
// Seconds from one speck to the next, and until the last of them has gone
const [EACH, FADES] = [0.09, 1.6]
const { round, hypot, sin, floor } = Math

interface Speck { at: Spot; from: number }

// What a trail is up here: a line of small stars that hang in the air
export class Stardust {
  private specks: Speck[] = []
  private age = 0
  private released = Infinity

  run(from: Spot, to: Spot, rises = 0) {
    const long = hypot(to[0] - from[0], to[1] - from[1])
    const count = floor(long / STEP)
    this.age = 0
    this.released = Infinity
    this.specks = Array.from({ length: count }, (_, i) => {
      const share = i / Math.max(1, count - 1)
      return { at: [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share - share * rises - 10 - chance(i, 2) * 12], from: i * EACH }
    })
  }
  release() { this.released = Math.min(this.released, this.age) }
  clear() { this.specks = [] }
  step(dt: number) {
    this.age += dt
    if (this.age > this.released + FADES) this.specks = []
  }

  draw(ctx: Ctx, x: number, y: number) {
    this.specks.forEach(({ at: [px, py], from }, i) => {
      const age = this.age - from
      if (age < 0) return
      const shine = clamp(age * 4) * clamp(1 - (this.age - this.released) / FADES) * (0.65 + sin(this.age * 3 + i * 2) * 0.35)
      const [cx, cy] = [round(x + px), round(y + py + sin(this.age * 1.2 + i) * 1.5)]
      ctx.globalAlpha = clamp(shine)
      ctx.fillStyle = i % 3 ? '#cfd6ff' : '#ffe9a8'
      ctx.fillRect(cx, cy, 1, 1)
      ctx.globalAlpha = clamp(shine * 0.6)
      const reach = age < 0.3 ? 3 : 1
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (let k = 1; k <= reach; k++) ctx.fillRect(cx + dx * k, cy + dy * k, 1, 1)
    })
    ctx.globalAlpha = 1
  }
}
