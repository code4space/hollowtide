import type { Art } from '../../../stage/art'
import { makeSheet, type Ctx, type Random, type Sheet } from '../../../stage/canvas'
import type { View } from '../../../stage/view'

interface Glint { x: number; near: number; long: number; pace: number; beat: number }

const DEEPEST = 170

// Still sea under a low light, with whatever stands behind it
export class Water {
  private glints: Glint[] = []
  private image: Sheet | null = null
  private left = 0

  constructor(private readonly art: Art, private readonly random: Random, private readonly ink: string) {}

  look({ width, height }: View, horizon: number, sunAt: number) {
    const deep = height - horizon
    this.glints = Array.from({ length: Math.round((width * deep) / 420) }, () => {
      const near = this.random() ** 1.5
      // Most of them gather under the light
      const spread = (this.random() - 0.5) * (this.random() < 0.6 ? 70 + near * 160 : width * 1.4)
      return { x: sunAt + spread, near, long: 3 + near * 15 + this.random() * 5, pace: 0.5 + this.random(), beat: this.random() * 9 }
    })
  }

  // The scene above the water line, drawn once
  reflect(width: number, left: number, paint: (ctx: Ctx) => void) {
    this.image = makeSheet(width, DEEPEST)
    this.left = left
    this.image.ctx.translate(-left, DEEPEST)
    paint(this.image.ctx)
  }

  draw(ctx: Ctx, { width, height }: View, horizon: number, time: number, slide: number) {
    this.fill(ctx, width, height, horizon)
    if (this.image) this.drawImage(ctx, this.image, height - horizon, horizon, time, slide)
    ctx.fillStyle = this.ink
    for (const { x, near, long, pace, beat } of this.glints) {
      const power = Math.sin(time * pace + beat)
      if (power < 0.1) continue
      ctx.globalAlpha = power > 0.7 ? 0.85 : power > 0.4 ? 0.5 : 0.24
      const wide = Math.round(long * (0.4 + power * 0.6))
      ctx.fillRect(Math.round(x + Math.sin(time * 0.3 + beat) * (2 + near * 6)) - (wide >> 1), Math.round(horizon + 1 + near * (height - horizon)), wide, 1)
    }
    ctx.globalAlpha = 1
  }

  private fill(ctx: Ctx, width: number, height: number, horizon: number) {
    const { sheet, at: [sx, sy, wide, high] } = this.art.info('water')
    for (let x = 0; x < width; x += wide) this.art.draw(ctx, 'water', x, horizon)
    // Very tall windows show more sea than was drawn
    if (horizon + high < height) ctx.drawImage(this.art.sheet(sheet), sx, sy + high - 1, wide, 1, 0, horizon + high, width, height - horizon - high)
  }

  private drawImage(ctx: Ctx, { canvas }: Sheet, deep: number, horizon: number, time: number, slide: number) {
    const rows = Math.min(deep, DEEPEST)
    for (let row = 0; row < rows; row++) {
      const near = row / rows
      const shift = Math.sin(row / (1.6 + near * 4) + time * 1.2) * (0.5 + near * 5)
      ctx.globalAlpha = 0.62 * (1 - near) ** 1.1
      ctx.drawImage(canvas, 0, DEEPEST - 1 - row, canvas.width, 1, Math.round(this.left + slide + shift), horizon + row, canvas.width, 1)
    }
    ctx.globalAlpha = 1
  }
}
