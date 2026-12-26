import type { CreatureArt } from '../../../stage/creature'
import { clamp, type Ctx, type RGB, type Sheet } from '../../../stage/canvas'
import { drawShadow } from '../../../stage/glow'
import type { Motes } from '../../../stage/motes'
import type { Limelight, Performer } from '../../../stage/performer'
import type { Air } from '../../../stage/strokes'
import type { View } from '../../../stage/view'
import type { Art } from '../../../stage/art'
import type { Guest } from '../scene/Company'
import type { Booth } from './booth'
import type { JoinScript } from './joinScript'

// One instant of a joining, with everything a picture needs
export interface Instant {
  ctx: Ctx
  view: View
  booth: Booth
  // The ground between its feet
  x: number
  y: number
  // Seconds of the scene, and seconds that never stop
  t: number
  time: number
  // Share of the story, and seconds since it showed itself
  told: number
  after: number
  script: JoinScript
  guest: Guest
  body: CreatureArt
  performer: Performer
  motes: Motes
  glade: Art
  // To read the canvas while painting on it
  glass: Sheet
}
export interface Picture {
  draw: (at: Instant) => void
  // What is thrown once, at one moment of the scene
  happen?: (at: Instant, passed: (moment: number) => boolean, dt: number) => void
}

export const mix = (a: RGB, b: RGB, share: number): RGB => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share]

// Alive, in all its colours
export function paintGuest({ ctx, x, y, performer, body }: Instant, look: Limelight = {}) {
  drawShadow(ctx, x + performer.living.shown.dx + 2, y - 1, Math.max(12, body.half * 0.9 - (look.lift ?? 0) * 0.2), 4, '#05060f', 0.5)
  performer.draw(ctx, x, y, look)
}
export const paintShape = ({ ctx, x, y, body }: Instant, look: Parameters<CreatureArt['draw']>[3] = {}) => body.draw(ctx, x, y, { dark: 1, ...look })

// Upside down below its feet, as far as the floor shines
export function paintReflection({ ctx, x, y, performer, body, after }: Instant, power: number) {
  ctx.save()
  ctx.globalAlpha = power
  ctx.translate(0, y * 2 + 2)
  ctx.scale(1, -1)
  if (after >= 0) body.draw(ctx, x + performer.living.shown.dx, y + performer.living.shown.lift, performer.living.shown)
  ctx.restore()
}

// Everything is light for a blink
export function paintFlash({ ctx, view, after }: Pick<Instant, 'ctx' | 'view' | 'after'>, ink: string, lasts = 0.26) {
  if (after < 0 || after > lasts) return
  ctx.globalAlpha = clamp(1 - after / lasts) * 0.85
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, view.width, view.height)
  ctx.globalAlpha = 1
}

export function fill({ ctx, view: { width, height } }: Pick<Instant, 'ctx' | 'view'>, ink: string, alpha = 1) {
  ctx.globalAlpha = alpha
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, width, height)
  ctx.globalAlpha = 1
}

// The show of its element, as at an arrival. Gathered and light are shares, below 1 until it shows itself
export function airOf({ ctx, view, x, y, body, time, after }: Instant, gather: number, light: number, plenty: number): Air {
  return {
    ctx, width: view.width, height: view.height, x, y, half: body.half, tall: body.tall, plenty: plenty * (view.tall ? 0.7 : 1),
    moment: { t: time, gather, light: clamp(light / 0.7), swap: clamp((light - 0.2) / 0.65), hold: clamp((light - 0.6) / 0.4), lift: 0, since: -1, after },
  }
}
