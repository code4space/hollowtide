import { makeSheet, type Ctx, type Sheet } from '../../../stage/canvas'
import type { View } from '../../../stage/view'

export type Area = readonly [x: number, y: number, width: number, height: number]

// Dyes only what was painted, whatever lies behind it stays as it is
export class Veil {
  private near!: Sheet
  // Free for others between two calls
  glass!: Sheet
  private all: Area = [0, 0, 0, 0]

  look({ width, height }: View) {
    this.near = makeSheet(width, height)
    this.glass = makeSheet(width, height)
    this.all = [0, 0, width, height]
  }

  draw(ctx: Ctx, veil: string | null, paint: (ctx: Ctx) => void, area = this.all) {
    if (!veil) return paint(ctx)
    const { near, glass } = this
    for (const sheet of [near, glass]) sheet.ctx.clearRect(...area)
    paint(near.ctx)
    glass.ctx.drawImage(near.canvas, ...area, ...area)
    near.ctx.globalCompositeOperation = 'multiply'
    near.ctx.fillStyle = veil
    near.ctx.fillRect(...area)
    near.ctx.globalCompositeOperation = 'destination-in'
    near.ctx.drawImage(glass.canvas, ...area, ...area)
    near.ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(near.canvas, ...area, ...area)
  }
}
