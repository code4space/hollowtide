import type { Art } from '../../../stage/art'
import type { Ctx, Random } from '../../../stage/canvas'
import type { View } from '../../../stage/view'

interface Star { x: number; y: number; beat: number; rank: number }
interface Cloud { name: string; x: number; up: number; speed: number }

const INKS = ['#7d78b4', '#cfc8ea', '#fff6de']
const WIDE = 1100
const FLAP = ['gull-a', 'gull-b', 'gull-c', 'gull-b']

// Stars, slow clouds and a few gulls
export class Heavens {
  private stars: Star[] = []

  constructor(private readonly art: Art, private readonly random: Random, private readonly clouds: readonly Cloud[], private readonly density: number) {}

  look({ width }: View, horizon: number) {
    this.stars = Array.from({ length: Math.round((width * horizon * this.density) / 900) }, () => ({
      x: Math.floor(this.random() * width), y: Math.floor(this.random() ** 1.6 * horizon * 0.72), beat: this.random() * 20, rank: this.random(),
    }))
  }

  draw(ctx: Ctx, center: number, horizon: number, time: number) {
    for (const { x, y, beat, rank } of this.stars) {
      const power = Math.sin(time * (0.6 + rank) + beat)
      ctx.fillStyle = INKS[rank > 0.75 ? 2 : rank > 0.4 ? 1 : 0]!
      ctx.globalAlpha = power > -0.3 ? 1 : 0.4
      ctx.fillRect(x, y, 1, 1)
      if (rank > 0.96 && power > 0.5) {
        ctx.globalAlpha = 0.5
        ctx.fillRect(x - 1, y, 3, 1)
        ctx.fillRect(x, y - 1, 1, 3)
      }
    }
    ctx.globalAlpha = 1
    for (const { name, x, up, speed } of this.clouds) this.art.draw(ctx, name, center + ((x + time * speed + WIDE * 1.5) % WIDE) - WIDE / 2, horizon - up)
  }

  drawGulls(ctx: Ctx, x: number, y: number, time: number) {
    for (let i = 0; i < 3; i++) {
      const turn = time * (0.16 + i * 0.03) + i * 2.1
      const glides = Math.sin(turn * 3 + i) > 0.1
      const frame = glides ? 'gull-b' : FLAP[Math.floor(time * 7 + i) % 4]!
      this.art.draw(ctx, frame, x + Math.cos(turn) * (46 + i * 24), y + Math.sin(turn * 1.6) * 11 + i * 9)
    }
  }
}
