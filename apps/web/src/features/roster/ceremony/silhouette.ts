import { sheetOf } from '../../../lib/art'
import { bayer, loadPicture, makeSheet, type Ctx, type Rgb, type Sheet } from '../../diorama/canvas'

export const FRAME = 96
const SOLID = 100
// Whoever ends above this row floats
const STANDS = 86

export interface Form {
  solid: Uint8Array
  // Row that touches the ground
  feet: number
  // Rough size of the body, for everything that closes around it
  width: number
  height: number
  middle: number
}

export async function loadForm(sprite: string): Promise<Form> {
  const image = await loadPicture(sheetOf(sprite))
  const { ctx } = makeSheet(FRAME, FRAME)
  ctx.drawImage(image, 0, 0, FRAME, FRAME, 0, 0, FRAME, FRAME)
  const { data } = ctx.getImageData(0, 0, FRAME, FRAME)
  const solid = Uint8Array.from({ length: FRAME * FRAME }, (_, i) => (data[i * 4 + 3]! > SOLID ? 1 : 0))
  let [left, right, top, low]: [number, number, number, number] = [FRAME, 0, FRAME, 0]
  solid.forEach((on, i) => {
    if (!on) return
    const [x, y] = [i % FRAME, Math.floor(i / FRAME)]
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    low = Math.max(low, y)
  })
  return { solid, feet: low + 1 + Math.max(0, STANDS - low), width: right - left, height: low - top, middle: (left + right) / 2 - FRAME / 2 }
}

export interface Glow { core: Rgb; edge: Rgb; rim: Rgb }

// The body as light, one shape dissolving into the other
export class LightBody {
  private readonly sheet: Sheet = makeSheet(FRAME, FRAME)
  private readonly image = this.sheet.ctx.createImageData(FRAME, FRAME)
  private last = ''

  constructor(private readonly from: Form, private readonly to: Form, private readonly glow: Glow) {}

  private has(x: number, y: number, form: number) {
    const wanted = bayer(x, y) < form ? this.to : this.from
    // Both stand on the same ground
    const row = y + wanted.feet - this.to.feet
    return x >= 0 && x < FRAME && row >= 0 && row < FRAME && wanted.solid[row * FRAME + x] === 1
  }

  // `cover` climbs from the feet to the head, or leaves the same way
  private paint(form: number, cover: number, leaving: boolean, beat: number) {
    const { core, edge, rim } = this.glow
    const { data } = this.image
    const { feet } = this.to
    const line = feet - cover * (FRAME + 10)
    for (let y = 0, i = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++, i += 4) {
      const ragged = y + (bayer(x, y) - 0.5) * 12
      const lit = leaving ? ragged < feet - (1 - cover) * (FRAME + 10) : ragged > line
      if (!lit || !this.has(x, y, form)) {
        data[i + 3] = 0
        continue
      }
      const open = !this.has(x - 1, y, form) || !this.has(x, y - 1, form)
      const near = !this.has(x + 1, y, form) || !this.has(x, y + 1, form)
      const wave = Math.sin(y / 7 - beat * 1.6 + Math.sin(x / 9) * 1.2) * 0.5 + 0.5
      const ink = open ? rim : near || wave + bayer(x, y) * 0.5 > 1.16 ? edge : core
      data[i] = ink[0]
      data[i + 1] = ink[1]
      data[i + 2] = ink[2]
      data[i + 3] = 255
    }
    this.sheet.ctx.putImageData(this.image, 0, 0)
  }

  draw(ctx: Ctx, x: number, y: number, look: { form: number; cover: number; leaving: boolean; time: number; wide: number; tall: number }) {
    if (look.cover <= 0) return
    const beat = Math.floor(look.time * 10) / 4
    const key = `${look.form.toFixed(2)} ${look.cover.toFixed(2)} ${look.leaving} ${beat}`
    if (key !== this.last) this.paint(look.form, look.cover, look.leaving, beat)
    this.last = key
    const [width, height] = [Math.round(FRAME * look.wide), Math.round(FRAME * look.tall)]
    ctx.drawImage(this.sheet.canvas, 0, 0, FRAME, FRAME, Math.round(x - width / 2), Math.round(y) - Math.round(this.to.feet * look.tall), width, height)
  }
}
