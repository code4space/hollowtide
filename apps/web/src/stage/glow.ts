import { bayer, makeSheet, pack, paintPixels, type Ctx, type RGB, type Sheet } from './canvas'

const STEPS = 5
const halos = new Map<string, Sheet>()

function halo(radius: number, [r, g, b]: RGB) {
  const key = `${radius} ${r} ${g} ${b}`
  const known = halos.get(key)
  if (known) return known
  const sheet = makeSheet(radius * 2 + 1, radius * 2 + 1)
  paintPixels(sheet, (x, y) => {
    const share = Math.max(0, 1 - Math.hypot(x - radius, y - radius) / radius) ** 1.7
    const step = Math.floor(share * STEPS + bayer(x, y) * 0.9) / STEPS
    return pack([r * step, g * step, b * step], step > 0 ? 255 : 0)
  })
  halos.set(key, sheet)
  return sheet
}

// Added light in clean rings
export function drawGlow(ctx: Ctx, x: number, y: number, radius: number, tint: RGB, power: number) {
  if (power <= 0.02) return
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = Math.min(1, power)
  ctx.drawImage(halo(radius, tint).canvas, Math.round(x) - radius, Math.round(y) - radius)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

export function drawShadow(ctx: Ctx, x: number, y: number, wide: number, deep: number, color: string, alpha = 0.42) {
  ctx.fillStyle = color
  for (let row = -deep; row <= deep; row++) {
    const half = Math.round(wide * Math.sqrt(1 - (row / (deep + 0.5)) ** 2))
    ctx.globalAlpha = Math.abs(row) === deep ? alpha * 0.5 : alpha
    ctx.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1)
  }
  ctx.globalAlpha = 1
}

// A flat ring on ground or water, drawn dot by dot
export function drawRing(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, alpha: number, gaps = 0) {
  if (alpha <= 0) return
  ctx.fillStyle = color
  ctx.globalAlpha = Math.min(1, alpha)
  const steps = Math.max(12, Math.ceil(rx * 5))
  let last = ''
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2
    if (gaps && Math.sin(angle * gaps) > 0.55) continue
    const [px, py] = [Math.round(x + Math.cos(angle) * rx), Math.round(y + Math.sin(angle) * ry)]
    const key = `${px} ${py}`
    if (key !== last) ctx.fillRect(px, py, 1, 1)
    last = key
  }
  ctx.globalAlpha = 1
}
