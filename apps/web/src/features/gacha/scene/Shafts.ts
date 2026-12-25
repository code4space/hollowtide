import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from '../../../stage/canvas'

const [WIDTH, HEIGHT] = [250, 230]
// Left edge at the top and width of each beam
const BEAMS = [[14, 26, 1], [58, 14, 0.7], [88, 34, 0.9]] as const
const SLANT = 0.52

// Late light through the leaves, breathing
export class Shafts {
  private readonly beams: Sheet[] = BEAMS.map(([left, wide, power]) => {
    const sheet = makeSheet(WIDTH, HEIGHT)
    paintPixels(sheet, (x, y) => {
      const across = (x - left - y * SLANT) / (wide + y * 0.13)
      if (across < 0 || across > 1) return 0
      const edge = Math.min(across, 1 - across) * 4
      const fade = Math.min(1, y / 40) * Math.max(0, 1 - y / HEIGHT)
      const step = Math.floor(Math.min(1, edge) * fade * power * 4 + bayer(x, y) * 0.8) / 4
      return step > 0 ? pack([66 * step, 58 * step, 28 * step]) : 0
    })
    return sheet
  })

  // x, y is where the light lands
  draw(ctx: Ctx, x: number, y: number, time: number, power: number) {
    ctx.globalCompositeOperation = 'lighter'
    this.beams.forEach(({ canvas }, i) => {
      ctx.globalAlpha = Math.max(0, 0.72 + Math.sin(time * 0.31 + i * 2.1) * 0.28) * power
      ctx.drawImage(canvas, Math.round(x - 176), Math.round(y - HEIGHT + 26))
    })
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
}
