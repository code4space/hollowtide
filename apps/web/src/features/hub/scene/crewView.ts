import type { Ctx } from './canvas'
import { flicker, warmthAt } from './glow'
import type { KinSheets } from './kinSheets'
import type { Layout } from './layouts'
import { css, type Light } from './light'
import type { Shown } from './motion'
import type { Particles } from './particles'

const FEET_WIDE = 26

export type Posed = Pick<Shown, 'id' | 'x' | 'y' | 'z' | 'look'> & Partial<Pick<Shown, 'leap'>>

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

export function drawKin(ctx: Ctx, kin: Posed, sheets: KinSheets, layout: Layout, light: Light, left: number, top: number, time: number, mirrored = false) {
  const { frame, dx, lift, wide, thin, tall, lean, flip, back } = kin.look
  const [x, y] = [Math.round(kin.x + dx) - left, Math.round(kin.y) - top]
  if (!mirrored) {
    const ground = kin.leap ? 0 : kin.z
    drawShadow(ctx, x + shadowSlant(layout, light, kin.x), y - ground + 1, Math.max(12, FEET_WIDE - lift * 0.7 - (kin.leap ? 6 : 0)), 3, css(light.ink.one[3]!), light.lamps > 0.5 ? 0.5 : 0.36)
  }
  const warmth = warmthAt(layout, light, kin.x, kin.y - kin.z * 0.4) * 1.35 * flicker(time, kin.x)
  const fireSide = kin.x < layout.fire.x ? 1 : -1
  ctx.save()
  ctx.translate(x, mirrored ? y + 2 : y - Math.round(kin.z + lift))
  ctx.transform((flip ? -1 : 1) * wide * thin, 0, -lean * (mirrored ? -1 : 1), mirrored ? -tall : tall, 0, 0)
  sheets.draw(ctx, kin, frame, back, warmth, (flip ? -fireSide : fireSide) as 1 | -1)
  ctx.restore()
}

const HEAD = 82
const LANDED = 1.5

// Signs and drops of water where it is
export function emit(now: Shown, before: Shown | undefined, bits: Particles) {
  const [x, y] = [now.x + now.look.dx, now.y - now.z]
  const landed = before && before.look.lift > LANDED && now.look.lift <= LANDED
  if (landed && (now.act === 'splash' || (now.act === 'quirk' && now.habit.quirk.show === 'splash'))) bits.splash(x, y + 7, 7)
  if (now.act === 'petted' && now.gives && now.age < 1.5 && Math.floor(now.age / 0.42) !== Math.floor((before?.age ?? now.age) / 0.42)) bits.mark(now.gives, x, y - HEAD)
}
