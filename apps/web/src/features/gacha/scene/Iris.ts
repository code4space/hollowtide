import { bayer, makeSheet, pack, type Ctx, type Sheet } from '../../../stage/canvas'
import type { View } from '../../../stage/view'

const SOFT = 30
// Dots between two sizes that are kept
const STEP = 6
const DARK = [9, 7, 24] as const

// Light inside, dark outside. Only the band between them is counted dot by dot
function paintRing({ ctx }: Sheet, radius: number) {
  const reach = radius + SOFT
  const image = ctx.createImageData(reach * 2, reach * 2)
  const pixels = new Uint32Array(image.data.buffer).fill(pack(DARK))
  for (let y = 0; y < reach * 2; y++) {
    const down = (y - reach + 0.5) ** 2
    const [outer, inner] = [reach, radius].map((r) => Math.floor(Math.sqrt(Math.max(0, r * r - down))))
    const row = y * reach * 2
    for (let x = reach - outer! - 1; x <= reach + outer!; x++) {
      if (x === reach - inner!) {
        pixels.fill(0, row + x, row + reach + inner!)
        x = reach + inner!
      }
      if (x < 0 || x >= reach * 2) continue
      const far = Math.sqrt((x - reach + 0.5) ** 2 + down)
      if ((far - radius) / SOFT <= bayer(x, y)) pixels[row + x] = 0
    }
  }
  ctx.putImageData(image, 0, 0)
}

// The dark closes in around one place
export class Iris {
  private readonly sheets = new Map<number, Sheet>()

  private sheetOf(radius: number): Sheet {
    const known = this.sheets.get(radius)
    if (known) return known
    const reach = radius + SOFT
    const sheet = makeSheet(reach * 2, reach * 2)
    paintRing(sheet, radius)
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
