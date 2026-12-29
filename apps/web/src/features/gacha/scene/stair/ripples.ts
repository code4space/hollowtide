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
// Each size is this much larger than the one before, so a growing light needs only a few sheets
const [LEAST, GROWS] = [6, 1.16]
const KEPT = 90
const sizeFor = (radius: number) => Math.round(LEAST * GROWS ** Math.max(0, Math.ceil(Math.log(radius / LEAST) / Math.log(GROWS) - 0.01)))
const pools = new Map<string, Sheet>()
function poolOf(rx: number, ry: number, [r, g, b]: RGB) {
  const key = `${rx} ${ry} ${r} ${g} ${b}`
  const known = pools.get(key)
  if (known) return known
  const sheet = makeSheet(rx * 2 + 1, ry * 2 + 1)
  const inks = Array.from({ length: STEPS + 1 }, (_, i) => (i ? pack([(r * i) / STEPS, (g * i) / STEPS, (b * i) / STEPS]) : 0))
  paintPixels(sheet, (x, y) => {
    const far = ((x - rx) / rx) ** 2 + ((y - ry) / ry) ** 2
    return far >= 1 ? 0 : inks[Math.floor((1 - Math.sqrt(far)) ** 1.4 * STEPS + bayer(x, y) * 0.9)]!
  })
  if (pools.size >= KEPT) pools.delete(pools.keys().next().value!)
  pools.set(key, sheet)
  return sheet
}
// Light that lies flat in the water. Grain is the size of its dots, for a picture that is enlarged itself
export function drawPool(ctx: Ctx, x: number, y: number, rx: number, ry: number, tint: RGB, power: number, grain = 1) {
  if (power <= 0.02 || rx < 3) return
  const { canvas } = poolOf(sizeFor(rx / grain), sizeFor(ry / grain), tint)
  const [wide, high] = [canvas.width * grain, canvas.height * grain]
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = clamp(power)
  ctx.drawImage(canvas, Math.round(x - wide / 2), Math.round(y - high / 2), wide, high)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
