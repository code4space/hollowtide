import type { Ctx } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'

const TINT = [112, 96, 50] as const
const EVERY = 2.6
const FLASH = 0.7

// Something small catches the light, and waits to be picked up
export function drawGlint(ctx: Ctx, x: number, y: number, time: number) {
  const age = (time % EVERY) / FLASH
  const shine = age < 1 ? Math.sin(age * Math.PI) : 0
  const [px, py] = [Math.round(x), Math.round(y)]
  drawGlow(ctx, px, py, 11, TINT, 0.5 + shine * 0.5)
  ctx.fillStyle = '#ffe9a0'
  ctx.fillRect(px - 1, py - 1, 2, 2)
  const long = Math.round(shine * 5)
  ctx.fillStyle = '#ffffff'
  if (!long) return
  ctx.fillRect(px - long, py, long * 2, 1)
  ctx.fillRect(px, py - long, 1, long * 2)
}
