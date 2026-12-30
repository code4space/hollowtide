import { clamp, makeSheet, type Ctx, type Sheet } from '../../../stage/canvas'
import { FRAME, type CreatureArt } from '../../../stage/creature'

export interface Mirrored {
  // The line of the water below its feet
  x: number
  y: number
  // 1 is as large as whoever stands there
  size: number
  power: number
  // Dots below the line, the whole of it has to be seen
  room: number
  // From a dark shape to its own colours
  clear: number
  // Dots it sways at its far end
  sway: number
  time: number
}

// Ears and crests above what counts as its height
const BESIDES = 6

function pictureOf(art: CreatureArt, dark: number): Sheet {
  const sheet = makeSheet(FRAME, FRAME)
  art.draw(sheet.ctx, FRAME / 2, FRAME, { frame: 0, dark })
  return sheet
}

// Somebody on its head in the water, row by row
export class Reflection {
  private made: { art: CreatureArt; dark: Sheet; clear: Sheet } | null = null

  draw(ctx: Ctx, art: CreatureArt, { x, y, size, room, power, clear, sway, time }: Mirrored) {
    if (power <= 0.02) return
    if (this.made?.art !== art) this.made = { art, dark: pictureOf(art, 1), clear: pictureOf(art, 0) }
    const { made: { dark, clear: bright } } = this
    const body = Math.min(FRAME, art.tall + BESIDES)
    const [wide, rows] = [Math.round(FRAME * size), Math.round(Math.min(body * size, room))]
    const left = Math.round(x - wide / 2)
    for (let row = 0; row < rows; row++) {
      const from = FRAME - 1 - Math.floor((row / rows) * body)
      const shift = Math.round(Math.sin(row * 0.34 - time * 2.3) * sway * (0.25 + row / rows))
      // The deeper it hangs the fainter it is
      const share = power * clamp(1.05 - (row / rows) * 0.55)
      if (clear < 1) {
        ctx.globalAlpha = share * (1 - clear)
        ctx.drawImage(dark.canvas, 0, from, FRAME, 1, left + shift, y + row, wide, 1)
      }
      if (clear <= 0) continue
      ctx.globalAlpha = share * clear
      ctx.drawImage(bright.canvas, 0, from, FRAME, 1, left + shift, y + row, wide, 1)
    }
    ctx.globalAlpha = 1
  }
}
