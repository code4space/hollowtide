import { makeSheet, pack, type Ctx, type Sheet } from '../../hub/scene/canvas'
import type { Light } from '../../hub/scene/light'
import { carve, dyed, paintWheel, stepOf, type Care, type Carving } from './carving'
import type { Wheel } from './land'

// The great wheel, carved once and turned for every frame
export class MillWheel {
  turn = 0
  private sheet: Sheet = makeSheet(1, 1)
  private image: ImageData | null = null
  private pixels = new Uint32Array()
  private carving: Carving | null = null
  private inks: Uint32Array[] = []
  private wheel: Wheel | null = null
  private care: Care = 0
  private painted = NaN

  frame(wheel: Wheel, care: Care) {
    if (this.wheel === wheel && this.care === care) return
    const carving = carve(wheel.radius, care)
    Object.assign(this, { wheel, care, carving, painted: NaN })
    this.sheet = makeSheet(carving.width, carving.height)
    this.image = this.sheet.ctx.createImageData(carving.width, carving.height)
    this.pixels = new Uint32Array(this.image.data.buffer)
  }

  relight({ light, ambient, lamps }: Light) {
    const dye = (value: number, c: 0 | 1 | 2) => Math.min(255, Math.round(value * (light[c] + (lamps > 0 ? [0.16, 0.08, 0][c]! * lamps : 0)) + ambient[c]))
    this.inks = dyed(([r, g, b]) => pack(dye(r, 0), dye(g, 1), dye(b, 2)))
    this.painted = NaN
  }

  private paint() {
    const step = stepOf(this.turn)
    if (!this.carving || !this.image || step === this.painted) return
    this.painted = step
    paintWheel(this.carving, step, this.inks, this.pixels)
    this.sheet.ctx.putImageData(this.image, 0, 0)
  }

  draw(ctx: Ctx, left: number, top: number) {
    if (!this.wheel || !this.carving || !this.inks.length) return
    this.paint()
    ctx.drawImage(this.sheet.canvas, this.wheel.x - this.wheel.radius - 2 - left, this.wheel.y - this.carving.high - top)
  }
}
