import type { Kin } from '../crew/kin'
import type { Ctx } from './canvas'
import { flicker, warmthAt } from './glow'
import type { KinSheets } from './kinSheets'
import type { Layout } from './layouts'
import { css, type Light } from './light'
import type { Shown } from './motion'
import type { Particles } from './particles'

const FEET_WIDE = 26

export function drawShadow(ctx: Ctx, x: number, y: number, wide: number, deep: number, color: string, alpha = 0.42) {
  ctx.fillStyle = color
  for (let row = -deep; row <= deep; row++) {
    const half = Math.round(wide * Math.sqrt(1 - (row / (deep + 0.5)) ** 2))
    ctx.globalAlpha = Math.abs(row) === deep ? alpha * 0.5 : alpha
    ctx.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1)
  }
  ctx.globalAlpha = 1
}

// Away from the fire after dark, short at noon
export function shadowSlant({ fire }: Layout, light: Light, x: number) {
  const sun = light.hour < 12 ? 6 - light.hour / 2 : -(light.hour - 12) / 2
  const away = Math.max(-9, Math.min(9, (x - fire.x) / 9))
  return Math.round(sun * (1 - light.lamps) + away * light.lamps)
}

export function drawKin(ctx: Ctx, kin: Shown, sheets: KinSheets, layout: Layout, light: Light, left: number, top: number, time: number, mirrored = false) {
  const { frame, dx, lift, wide, tall, lean, flip, back } = kin.look
  const [x, y] = [Math.round(kin.x + dx) - left, Math.round(kin.y) - top]
  if (!mirrored) {
    const ground = kin.leap ? 0 : kin.z
    drawShadow(ctx, x + shadowSlant(layout, light, kin.x), y - ground + 1, Math.max(12, FEET_WIDE - lift * 0.7 - (kin.leap ? 6 : 0)), 3, css(light.ink.one[3]!), light.lamps > 0.5 ? 0.5 : 0.36)
  }
  const warmth = warmthAt(layout, light, kin.x, kin.y - kin.z * 0.4) * 1.35 * flicker(time, kin.x)
  const fireSide = kin.x < layout.fire.x ? 1 : -1
  ctx.save()
  ctx.translate(x, mirrored ? y + 2 : y - Math.round(kin.z + lift))
  ctx.transform((flip ? -1 : 1) * wide, 0, -lean * (mirrored ? -1 : 1), mirrored ? -tall : tall, 0, 0)
  sheets.draw(ctx, kin.sprite, frame, back, warmth, (flip ? -fireSide : fireSide) as 1 | -1)
  ctx.restore()
}

const EVERY: Partial<Record<Kin['act'], number>> = { sleep: 1.5, splash: 0.6, tumble: 0.72 }

// Small signs of what it does
export function emit(kin: Kin, dt: number, bits: Particles) {
  const crossed = (length: number, at = 0) => Math.floor((kin.age - at) / length) !== Math.floor((kin.age - dt - at) / length)
  const [x, y] = [kin.x, kin.y - kin.z]
  const pace = EVERY[kin.act]
  if (kin.act === 'sleep' && crossed(pace!)) bits.mark('sleep', x + kin.side * 16, y - 60)
  if (kin.act === 'splash' && crossed(pace!, 0.47)) bits.splash(x, y + 8, 7)
  if (kin.act === 'tumble' && crossed(pace!, 0.4)) bits.mark('puff', x + kin.side * 24, y - 30)
  if (kin.act === 'petted' && kin.gives && kin.age < 1.5 && crossed(0.42)) bits.mark(kin.gives, x, y - 82)
  if (kin.act === 'greet' && kin.age > 0 && kin.age < 1.4 && crossed(1.2, 0.3)) bits.mark('heart', x, y - 82)
  if (kin.act !== 'quirk') return
  const { show } = kin.habit.quirk
  if (show === 'doze' && crossed(1.5)) bits.mark('sleep', x + kin.side * 16, y - 60)
  if (show === 'whistle' && kin.age % 3 < 1.86 && crossed(0.22)) bits.puffOf(x + kin.side * 26, y - 58, 1)
  if ((show === 'whistle' || show === 'sing') && crossed(0.9)) bits.mark('note', x + kin.side * 18, y - 74)
  if (show === 'polish' && crossed(1.1)) bits.mark('gleam', x, y - 40)
  if (show === 'splash' && crossed(0.6, 0.47)) bits.splash(x, y + 6, 6)
  if (show === 'puff' && crossed(2.4, 1.5)) for (let i = 0; i < 3; i++) bits.mark('puff', x + kin.side * 30, y - 44)
  if (show === 'box' && crossed(1.5, 1)) bits.mark('spark', x + kin.side * 34, y - 44)
  if (show === 'shake' && crossed(0.5)) bits.mark('leaf', x, y - 60)
}
