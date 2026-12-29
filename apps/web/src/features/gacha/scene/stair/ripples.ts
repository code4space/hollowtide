import { bayer, clamp, makeSheet, pack, paintPixels, type Ctx, type RGB, type Sheet } from '../../../../stage/canvas'

// How flat a ring lies on the water
export const FLAT = 0.3

// One line around an oval, row by row
export function drawOval(ctx: Ctx, x: number, y: number, rx: number, ry: number, ink: string, alpha: number) {
  if (alpha <= 0.02 || rx < 1) return
  ctx.fillStyle = ink
  ctx.globalAlpha = Math.min(1, alpha)
  const [cx, cy, high] = [Math.round(x), Math.round(y), Math.max(1, Math.round(ry))]
  let before = 0
  for (let row = high; row >= 0; row--) {
    const half = Math.round(rx * Math.sqrt(1 - (row / (high + 0.4)) ** 2))
    const long = Math.max(1, half - before)
    for (const side of row ? [-row, row] : [0]) {
      ctx.fillRect(cx - half, cy + side, long, 1)
      ctx.fillRect(cx + half - long, cy + side, long, 1)
    }
    before = half
  }
  ctx.globalAlpha = 1
}

const STEPS = 6
// Radii come in steps, so only a few sheets are ever made
const COARSE = 6
const pools = new Map<string, Sheet>()
function poolOf(rx: number, ry: number, [r, g, b]: RGB) {
  const key = `${rx} ${ry} ${r} ${g} ${b}`
  const known = pools.get(key)
  if (known) return known
  const sheet = makeSheet(rx * 2 + 1, ry * 2 + 1)
  paintPixels(sheet, (x, y) => {
    const share = Math.max(0, 1 - Math.hypot((x - rx) / rx, (y - ry) / ry)) ** 1.4
    const step = Math.floor(share * STEPS + bayer(x, y) * 0.9) / STEPS
    return pack([r * step, g * step, b * step], step > 0 ? 255 : 0)
  })
  pools.set(key, sheet)
  return sheet
}
// Light that lies flat in the water
export function drawPool(ctx: Ctx, x: number, y: number, rx: number, ry: number, tint: RGB, power: number) {
  if (power <= 0.02 || rx < 3) return
  const [wide, high] = [Math.ceil(rx / COARSE) * COARSE, Math.max(3, Math.ceil(ry / COARSE) * COARSE)]
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = clamp(power)
  ctx.drawImage(poolOf(wide, high, tint).canvas, Math.round(x) - wide, Math.round(y) - high)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
