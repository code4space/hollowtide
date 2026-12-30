import { bayer, clamp, makeSheet, pack, paintPixels, type Ctx, type RGB, type Sheet } from '../../../stage/canvas'

const REACH = 190
const FANS = 3
const sheets = new Map<string, readonly Sheet[]>()

// Beams that fall out of the hollow, three fans that breathe in turn
function fansOf(color: RGB): readonly Sheet[] {
  const key = color.join()
  const known = sheets.get(key)
  if (known) return known
  const fans = Array.from({ length: FANS }, (_, fan) => {
    const sheet = makeSheet(REACH * 2, REACH + 40)
    paintPixels(sheet, (px, py) => {
      const [x, y] = [px - REACH, py - REACH]
      const far = Math.hypot(x, y) / REACH
      const angle = Math.atan2(y, x)
      const beam = Math.sin(angle * 9 + fan * 2.1) * 0.6 + Math.sin(angle * 5 - fan * 1.3) * 0.6
      const power = clamp(beam - 0.35) * clamp(1 - far) * clamp(far * 5 - 1.1)
      const step = Math.floor(power * 4 + bayer(px, py) * 0.8) / 4
      return step > 0 ? pack([color[0] * step * 0.5, color[1] * step * 0.5, color[2] * step * 0.5]) : 0
    })
    return sheet
  })
  sheets.set(key, fans)
  return fans
}

export function drawRays(ctx: Ctx, x: number, y: number, color: RGB, power: number, time: number) {
  if (power <= 0.02) return
  ctx.globalCompositeOperation = 'lighter'
  fansOf(color).forEach(({ canvas }, i) => {
    ctx.globalAlpha = power * (0.55 + Math.sin(time * 2.1 + i * 2.1) * 0.45)
    ctx.drawImage(canvas, Math.round(x) - REACH, Math.round(y) - REACH)
  })
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
