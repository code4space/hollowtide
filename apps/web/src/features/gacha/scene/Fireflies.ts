import { clamp, type Ctx, type Random, type RGB } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import type { View } from '../../../stage/view'

interface Fly { x: number; y: number; rx: number; ry: number; pace: number; beat: number; near: boolean }

const TINT: RGB = [120, 92, 30]
const CORE = '#fff3b0'
const DIM = '#d9a64a'

export class Fireflies {
  private flies: Fly[] = []
  // 1 while all of them circle the guest
  private dance = 0
  private hush = 0

  constructor(private readonly random: Random) {}

  look({ width, tall }: View) {
    const count = tall ? 15 : Math.round(width / 22)
    this.flies = Array.from({ length: count }, (_, i) => ({
      x: (this.random() - 0.5) * width * 1.02, y: -96 + this.random() ** 0.8 * 170,
      rx: 9 + this.random() * 22, ry: 5 + this.random() * 11, pace: 0.16 + this.random() * 0.3, beat: this.random() * 60, near: i % 4 === 0,
    }))
  }

  // Drawn is the share of them that comes to the guest
  step(dt: number, drawn: number, hushed: boolean) {
    this.dance = drawn > this.dance ? Math.min(drawn, this.dance + dt * 1.5) : Math.max(drawn, this.dance - dt * 0.6)
    this.hush = clamp(this.hush + (hushed ? dt * 3 : -dt * 1.2))
  }

  draw(ctx: Ctx, x: number, y: number, time: number) {
    this.flies.forEach((fly, i) => {
      const angle = time * fly.pace * 2 + fly.beat
      let [fx, fy] = [fly.x + Math.sin(angle) * fly.rx, fly.y + Math.sin(angle * 1.7) * fly.ry]
      if (this.dance > 0) {
        const turn = time * 1.7 + (i / this.flies.length) * Math.PI * 2
        const pull = this.dance * this.dance * (3 - 2 * this.dance)
        fx += (Math.cos(turn) * 66 - fx) * pull
        fy += (Math.sin(turn) * 17 - 44 + Math.sin(turn * 3) * 9 - fy) * pull
      }
      const power = clamp(Math.sin(time * (0.8 + fly.pace) + fly.beat) * 0.75 + 0.5 + this.dance) * (1 - this.hush * 0.8)
      if (power < 0.08) return
      const [px, py] = [Math.round(x + fx), Math.round(y + fy)]
      drawGlow(ctx, px, py, fly.near ? 13 : 8, TINT, power)
      ctx.fillStyle = power > 0.5 ? CORE : DIM
      const size = fly.near && power > 0.4 ? 2 : 1
      ctx.fillRect(px, py, size, size)
    })
  }
}
