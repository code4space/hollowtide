import { chance, css, makeSheet, type Ctx, type Rgb } from '../../diorama/canvas'
import type { Glow } from '../../../stage/looks/look'
import { hoop } from '../../../stage/strokes'
import type { RiteFrame } from './frame'

const DEEP: Rgb = [9, 14, 42]
const SHINE: Rgb = [168, 214, 238]
// The far bank lies a little behind the feet
const BANK = 9
// A reflection is painted with what the water leaves of the light
export const WATER_GLOW: Glow = { core: [22, 34, 82], edge: [52, 92, 148], rim: [176, 226, 246] }

// Still water in front of a painted place
export class Water {
  private readonly turned: HTMLCanvasElement
  readonly bank: number

  constructor(private readonly frame: RiteFrame, place: HTMLCanvasElement) {
    this.bank = frame.y - BANK
    const { canvas, ctx } = makeSheet(frame.width, frame.height - this.bank)
    ctx.translate(0, this.bank)
    ctx.scale(1, -1)
    ctx.drawImage(place, 0, 0)
    this.turned = canvas
  }

  draw(ctx: Ctx, time: number, strength = 1) {
    const { width } = this.frame
    ctx.globalAlpha = strength
    ctx.fillStyle = css(DEEP)
    ctx.fillRect(0, this.bank, width, this.turned.height)
    for (let row = 0; row < this.turned.height; row++) {
      const near = row / this.turned.height
      const sway = Math.round(Math.sin(row * 0.55 - time * 1.6) * (0.6 + near * 3))
      ctx.globalAlpha = strength * Math.max(0.12, 0.62 - near * 0.5)
      ctx.drawImage(this.turned, 0, row, width, 1, sway, this.bank + row, width, 1)
    }
    ctx.globalAlpha = 1
    this.drawShine(ctx, time, strength)
  }

  private drawShine(ctx: Ctx, time: number, strength: number) {
    const { width } = this.frame
    ctx.fillStyle = css(SHINE, 0.35 * strength)
    ctx.fillRect(0, this.bank, width, 1)
    for (let line = 0; line < 14; line++) {
      const run = time * (0.2 + chance(line, 3) * 0.25) + chance(line, 4)
      const life = run - Math.floor(run)
      const seed = line * 53 + Math.floor(run)
      const long = 4 + chance(seed, 5) * 22
      ctx.fillStyle = css(SHINE, Math.sin(life * Math.PI) * 0.4 * strength)
      ctx.fillRect(Math.round(chance(seed, 6) * width - long / 2), this.bank + 3 + Math.floor(chance(seed, 7) ** 1.6 * (this.turned.height - 6)), Math.round(long), 1)
    }
  }
}

// Where somebody stands on it or steps out of it
export function drawRipples(ctx: Ctx, x: number, y: number, time: number, strength: number, reach = 46) {
  for (let ring = 0; ring < 3; ring++) {
    const share = (time * 0.55 + ring / 3) % 1
    hoop({ ctx }, x, y + 1, 8 + share * reach, css(SHINE), { flat: 0.26, alpha: (1 - share) * strength })
  }
}
