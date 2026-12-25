import { sheetOf } from '../../../lib/art'
import { habitOf } from '../crew/habits'
import { makeSheet, type Ctx, type Sheet } from './canvas'
import type { Light } from './light'

export const FRAME = 96
const HOVER = 5

interface Suit { day: ImageData; cool: Sheet; warm: Sheet; feet: number }

const isFlame = (r: number, g: number, b: number) => r + g + b > 640 || (Math.max(r, g, b) > 205 && Math.max(r, g, b) - Math.min(r, g, b) > 96)

// Lowest drawn row of the first frame, flyers keep some air
function feetOf({ data, width }: ImageData, floats: boolean) {
  for (let y = FRAME - 1; y > 0; y--) for (let x = 0; x < FRAME; x++) if (data[(y * width + x) * 4 + 3]! > 128) return y + (floats ? HOVER : 0)
  return FRAME
}

export class KinSheets {
  private readonly suits = new Map<string, Suit>()
  private light: Light | null = null

  async load(sprite: string) {
    if (this.suits.has(sprite)) return
    const image = new Image()
    image.src = sheetOf(sprite)
    await image.decode()
    const cool = makeSheet(image.width, image.height)
    cool.ctx.drawImage(image, 0, 0)
    const day = cool.ctx.getImageData(0, 0, image.width, image.height)
    this.suits.set(sprite, { day, feet: feetOf(day, habitOf(sprite).gait === 'glide'), cool, warm: makeSheet(image.width, image.height) })
    if (this.light) this.dress(sprite, this.light)
  }

  has = (sprite: string) => this.suits.has(sprite)

  relight(light: Light) {
    this.light = light
    for (const sprite of this.suits.keys()) this.dress(sprite, light)
  }

  private dress(sprite: string, { light, ambient, lamps }: Light) {
    const { day, cool, warm } = this.suits.get(sprite)!
    const glows = habitOf(sprite).glow !== undefined
    const [cold, lit] = [cool.ctx.createImageData(day.width, day.height), cool.ctx.createImageData(day.width, day.height)]
    for (let i = 0; i < day.data.length; i += 4) {
      if (!day.data[i + 3]) continue
      const [r, g, b] = [day.data[i]!, day.data[i + 1]!, day.data[i + 2]!]
      const own = glows && isFlame(r, g, b) ? lamps : 0
      const rgb = [r, g, b]
      for (let c = 0; c < 3; c++) {
        const shaded = rgb[c]! * light[c]! + ambient[c]!
        cold.data[i + c] = shaded + (rgb[c]! - shaded) * own
        lit.data[i + c] = rgb[c]! * (1.06 - c * 0.17) + (c === 0 ? 26 : c === 1 ? 8 : 0)
      }
      cold.data[i + 3] = lit.data[i + 3] = day.data[i + 3]!
    }
    cool.ctx.putImageData(cold, 0, 0)
    warm.ctx.putImageData(lit, 0, 0)
  }

  // Draws around the feet. Warmth falls on the side of the fire.
  draw(ctx: Ctx, sprite: string, frame: number, back: boolean, warmth: number, warmSide: -1 | 0 | 1) {
    const suit = this.suits.get(sprite)
    if (!suit) return
    const [sx, sy] = [frame * FRAME, back ? FRAME : 0]
    ctx.drawImage(suit.cool.canvas, sx, sy, FRAME, FRAME, -FRAME / 2, -suit.feet, FRAME, FRAME)
    if (warmth <= 0.04) return
    const alpha = ctx.globalAlpha
    const strips = 6
    const wide = FRAME / strips
    for (let i = 0; i < strips; i++) {
      const toFire = warmSide === 0 ? 0.6 : warmSide > 0 ? (i + 0.5) / strips : 1 - (i + 0.5) / strips
      ctx.globalAlpha = alpha * Math.min(0.92, warmth * (0.25 + toFire))
      ctx.drawImage(suit.warm.canvas, sx + i * wide, sy, wide, FRAME, -FRAME / 2 + i * wide, -suit.feet, wide, FRAME)
    }
    ctx.globalAlpha = alpha
  }
}
