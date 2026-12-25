import type { Camera } from './camera'
import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from './canvas'
import type { Lamp, Layout } from './layouts'
import type { Light } from './light'

const STEPS = 5
const near = (lamp: Lamp, x: number, y: number) => Math.max(0, 1 - Math.hypot(x - lamp.x, (y - lamp.y - (lamp.kind === 'lamp' ? 60 : 0)) * 1.9) / lamp.reach)

export function warmthAt({ lamps }: Layout, light: Light, x: number, y: number) {
  if (light.lamps <= 0) return 0
  return Math.min(1, lamps.reduce((sum, lamp) => sum + near(lamp, x, y) * lamp.power, 0) * 1.25) * light.lamps
}

const halos = new Map<string, Sheet>()
function halo(radius: number, [r, g, b]: readonly [number, number, number]) {
  const key = `${radius} ${r} ${g} ${b}`
  const known = halos.get(key)
  if (known) return known
  const sheet = makeSheet(radius * 2 + 1, radius * 2 + 1)
  paintPixels(sheet, (x, y) => {
    const share = Math.max(0, 1 - Math.hypot(x - radius, y - radius) / radius) ** 1.7
    const step = Math.floor(share * STEPS + bayer(x, y) * 0.9) / STEPS
    return pack(r * step, g * step, b * step, step > 0 ? 255 : 0)
  })
  halos.set(key, sheet)
  return sheet
}

export const FIRELIGHT = [120, 62, 22] as const
export const MOONLIGHT = [30, 74, 92] as const

export function drawGlow(ctx: Ctx, x: number, y: number, radius: number, tint: readonly [number, number, number], power: number) {
  if (power <= 0.02) return
  const { canvas } = halo(radius, tint)
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = Math.min(1, power)
  ctx.drawImage(canvas, Math.round(x) - radius, Math.round(y) - radius)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

export const flicker = (time: number, beat = 0) => 0.88 + Math.sin(time * 9 + beat) * 0.05 + Math.sin(time * 5.3 + beat * 2) * 0.07

// The floor again in firelight, cut to where the light falls
export class LitFloor {
  private sheet: Sheet = makeSheet(1, 1)

  frame(camera: Camera, light: Light, paint: (ctx: Ctx, warm: boolean) => void, from: number) {
    this.sheet = makeSheet(camera.width, camera.height)
    if (light.lamps <= 0) return
    paint(this.sheet.ctx, true)
    const mask = makeSheet(camera.width, camera.height)
    paintPixels(mask, (x, y) => {
      if (y < from) return 0
      const lit = warmthAt(camera.layout, light, x + camera.left, y + camera.top)
      return pack(255, 255, 255, Math.round((Math.floor(lit * STEPS + bayer(x, y) * 0.95) / STEPS) * 235))
    })
    this.sheet.ctx.globalCompositeOperation = 'destination-in'
    this.sheet.ctx.drawImage(mask.canvas, 0, 0)
  }

  draw(ctx: Ctx, time: number) {
    ctx.globalAlpha = Math.min(1, flicker(time))
    ctx.drawImage(this.sheet.canvas, 0, 0)
    ctx.globalAlpha = 1
  }
}
