import type { Art } from '../../../stage/art'
import type { Ctx, Spot } from '../../../stage/canvas'

const FLOWS = 5
const TRAIL = 9

// The wave stands still. Only the light in it still moves.
export class HeldWave {
  private readonly flows: readonly (readonly Spot[])[]
  private readonly crest: readonly Spot[]
  private readonly drops: readonly Spot[]

  constructor(private readonly art: Art, private readonly light: string, private readonly spray: string) {
    const all = art.marks('wave', 'flows')
    const each = all.length / FLOWS
    this.flows = Array.from({ length: FLOWS }, (_, i) => all.slice(i * each, (i + 1) * each))
    this.crest = art.marks('wave', 'crest')
    this.drops = art.marks('wave', 'drops')
  }

  draw(ctx: Ctx, x: number, y: number, time: number) {
    this.art.draw(ctx, 'wave', x, y)
    ctx.fillStyle = this.light
    this.flows.forEach((flow, i) => {
      const head = Math.floor((time * 9 + i * 31) % (flow.length * 2.4))
      for (let back = 0; back < TRAIL; back++) {
        const at = flow[head - back]
        if (!at) continue
        ctx.globalAlpha = 0.75 * (1 - back / TRAIL)
        ctx.fillRect(x + at[0], y + at[1], back < 3 ? 2 : 1, 1)
      }
    })
    ctx.fillStyle = this.spray
    this.crest.forEach(([cx, cy], i) => {
      const power = Math.sin(time * 1.3 + i * 2.4)
      if (power < 0.72) return
      ctx.globalAlpha = (power - 0.6) * 2
      ctx.fillRect(x + cx, y + cy - 1, 2, 1)
    })
    // Drops hang in the air, hardly stirring
    this.drops.forEach(([dx, dy], i) => {
      const power = Math.sin(time * 0.9 + i * 1.7)
      if (power < 0.3) return
      ctx.globalAlpha = power
      ctx.fillRect(x + dx, y + dy + Math.round(Math.sin(time * 0.5 + i)), 1, 1)
    })
    ctx.globalAlpha = 1
  }
}
