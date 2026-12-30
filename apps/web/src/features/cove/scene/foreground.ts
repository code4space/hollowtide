import { bayer, type Ctx } from '../../hub/scene/canvas'
import { COVE } from '../land'
import type { Camera } from './camera'

// The last rows of ground, turned over again and again
const BAND = 28
const [ROWS, DARKEST] = [90, 0.72]

// Below the sand there is only more of it, and it gets dark
export function drawForeground(ctx: Ctx, { top, lens: { width, height } }: Camera, shade: string) {
  const edge = COVE.bottom - top
  if (edge >= height) return
  ctx.save()
  for (let y = edge; y < height; y += BAND) {
    ctx.setTransform(1, 0, 0, -1, 0, y * 2)
    ctx.drawImage(ctx.canvas, 0, y - BAND, width, BAND, 0, y - BAND, width, BAND)
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = shade
  for (let y = edge; y < height; y++) {
    ctx.globalAlpha = Math.min(1, (y - edge + bayer(0, y) * 8) / ROWS) * DARKEST
    ctx.fillRect(0, y, width, 1)
  }
  ctx.restore()
}
