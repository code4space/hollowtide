import { bayer, css, makeSheet, type Ctx, type Rgb } from './canvas'
import type { Lamp } from './places'
import { toView, type View } from './view'

const STEPS = 5
const halos = new Map<string, HTMLCanvasElement>()

function haloOf(radius: number, color: Rgb, flat: number) {
  const key = `${radius} ${color.join()} ${flat}`
  const known = halos.get(key)
  if (known) return known
  const high = Math.max(1, Math.round(radius * flat))
  const { canvas, ctx } = makeSheet(radius * 2 + 1, high * 2 + 1)
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    const reach = Math.max(0, 1 - Math.hypot((x - radius) / radius, (y - high) / high)) ** 1.7
    const step = Math.floor(reach * STEPS + bayer(x, y) * 0.9) / STEPS
    if (step <= 0) continue
    ctx.fillStyle = css(color.map((c) => Math.round(c * step)) as unknown as Rgb)
    ctx.fillRect(x, y, 1, 1)
  }
  halos.set(key, canvas)
  return canvas
}

export function drawHalo(ctx: Ctx, x: number, y: number, radius: number, color: Rgb, power: number, flat = 1) {
  if (power <= 0.02) return
  const sheet = haloOf(radius, color, flat)
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = Math.min(1, power)
  ctx.drawImage(sheet, Math.round(x) - radius, Math.round(y) - (sheet.height - 1) / 2)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

const flicker = (time: number, beat: number) => 0.9 + Math.sin(time * 6.1 + beat * 2.3) * 0.06 + Math.sin(time * 3.7 + beat * 5) * 0.05

export function drawLamps(ctx: Ctx, view: View, lamps: readonly Lamp[], plane: Lamp['plane'], time: number) {
  for (const { plane: own, x, y, radius, color, power, beat, flat } of lamps) {
    if (own === plane) drawHalo(ctx, ...toView(view, plane, x, y), radius, color, power * flicker(time, beat), flat)
  }
}
