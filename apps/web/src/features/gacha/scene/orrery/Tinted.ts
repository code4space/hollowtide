import type { Art, Place } from '../../../../stage/art'
import { rgbOf, type Ctx, type RGB } from '../../../../stage/canvas'
import { Dyed } from '../stair/Dyed'
import { css } from '../tierLight'

const { round } = Math
// Steps of a colour. A light that changes slowly is dyed a few times, not every frame
const STEP = 8
const PLAIN: RGB = [255, 255, 255]

// The pieces of the place in the light of the hour, dyed anew only when that changes
export class Tinted {
  private readonly sheets = new Map<string, Dyed>()
  private dye: RGB = PLAIN
  private ink: string | null = null

  constructor(private readonly art: Art) {}

  // As it comes from the mood, null is plain daylight
  wear(veil: string | null) {
    this.dye = veil ? (veil.match(/\d+/g)!.map((c) => Math.min(255, round(Number(c) / STEP) * STEP)) as unknown as RGB) : PLAIN
    this.ink = veil && css(this.dye)
  }
  // For whatever is not a piece
  inkOf(color: string): string { return css(rgbOf(color).map((c, i) => round((c * this.dye[i]!) / 255)) as unknown as RGB) }
  get key() { return this.ink ?? '' }

  info = (name: string) => this.art.info(name)
  sheet(name: string): CanvasImageSource {
    const known = this.sheets.get(name) ?? new Dyed(this.art, name)
    this.sheets.set(name, known)
    return known.in(this.ink)
  }
  // The foot of the piece lands on x, y
  draw(ctx: Ctx, name: string, x: number, y: number, { flip = false }: Place = {}) {
    const { sheet, at: [sx, sy, width, height], foot } = this.info(name)
    const [left, top] = [round(x), round(y) - foot[1]]
    if (!flip) return ctx.drawImage(this.sheet(sheet), sx, sy, width, height, left - foot[0], top, width, height)
    ctx.save()
    ctx.translate(left + foot[0], top)
    ctx.scale(-1, 1)
    ctx.drawImage(this.sheet(sheet), sx, sy, width, height, 0, 0, width, height)
    ctx.restore()
  }
}
