import { bayer, clamp, makeSheet, pack, paintPixels, type Ctx, type Sheet } from '../../../stage/canvas'
import type { View } from '../../../stage/view'

const SOFT = 30
// Dots between two sizes that are kept
const STEP = 6
const DARK = [9, 7, 24] as const

// The dark closes in around one place
export class Iris {
  private readonly sheets = new Map<number, Sheet>()

  private sheetOf(radius: number): Sheet {
    const known = this.sheets.get(radius)
    if (known) return known
    const reach = radius + SOFT
    const sheet = makeSheet(reach * 2, reach * 2)
    paintPixels(sheet, (x, y) => (clamp((Math.hypot(x - reach + 0.5, y - reach + 0.5) - radius) / SOFT) > bayer(x, y) ? pack(DARK) : 0))
    this.sheets.set(radius, sheet)
    return sheet
  }

  draw(ctx: Ctx, { width, height }: Pick<View, 'width' | 'height'>, [x, y]: readonly [number, number], radius: number, power: number) {
    if (power <= 0.02) return
    const { canvas } = this.sheetOf(Math.max(0, Math.round(radius / STEP) * STEP))
    const reach = canvas.width / 2
    const [left, top, right, low] = [Math.round(x) - reach, Math.round(y) - reach, Math.round(x) + reach, Math.round(y) + reach]
    ctx.globalAlpha = power
    ctx.drawImage(canvas, left, top)
    ctx.fillStyle = `rgb(${DARK.join(' ')})`
    ctx.fillRect(0, 0, width, Math.max(0, top))
    ctx.fillRect(0, low, width, Math.max(0, height - low))
    const [from, rows] = [Math.max(0, top), Math.min(height, low) - Math.max(0, top)]
    ctx.fillRect(0, from, Math.max(0, left), rows)
    ctx.fillRect(right, from, Math.max(0, width - right), rows)
    ctx.globalAlpha = 1
  }
}
