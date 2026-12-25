import { CELL } from '../../../life/frames'
import { borrow, type Sheets } from '../../../life/sheets'
import { habitOf } from '../crew/habits'
import type { Kin } from '../crew/kin'
import { soulOf } from '../crew/souls'
import { makeSheet, type Ctx, type Sheet } from './canvas'
import type { Light } from './light'

type Dressed = Pick<Kin, 'id' | 'sprite'>
interface Suit { sprite: string; look: string; day: ImageData; cool: Sheet; warm: Sheet; feet: number; height: number }

const STRIPS = 6
// Whole channels at once, 256 values each
type Tint = readonly [Uint8ClampedArray, Uint8ClampedArray, Uint8ClampedArray]
const tint = (of: (value: number, channel: number) => number): Tint => [0, 1, 2].map((c) => Uint8ClampedArray.from({ length: 256 }, (_, v) => of(v, c))) as unknown as Tint
const WARM = tint((value, c) => value * (1.06 - c * 0.17) + (c === 0 ? 26 : c === 1 ? 8 : 0))

const isFlame = (r: number, g: number, b: number) => r + g + b > 640 || (Math.max(r, g, b) > 205 && Math.max(r, g, b) - Math.min(r, g, b) > 96)
const lookOf = (id: string) => { const { look } = soulOf(id); return { skin: look?.skin ?? false, accessory: look?.accessory ?? false } }
const nameOf = ({ skin, accessory }: ReturnType<typeof lookOf>) => `${skin} ${accessory}`

// The clothes of the crew, dyed by the light of the hour
export class KinSheets {
  private readonly suits = new Map<string, Suit>()
  private light: Light | null = null

  async load({ id, sprite }: Dressed) {
    const dress = lookOf(id)
    const known = this.suits.get(id)
    if (known?.sprite === sprite && known.look === nameOf(dress)) return
    const { sheets, giveBack } = borrow(sprite, dress)
    await sheets.loaded
    giveBack()
    if (sheets.ready) this.hang(id, sheets, nameOf(dress))
  }

  private hang(id: string, sheets: Sheets, look: string) {
    const canvas = sheets.strip()
    const { width, height } = canvas
    const cool = { canvas, ctx: canvas.getContext('2d')! }
    const day = cool.ctx.getImageData(0, 0, width, height)
    this.suits.set(id, { sprite: sheets.form, look, day, cool, warm: makeSheet(width, height), feet: sheets.feet, height: sheets.height })
    this.warmUp(id)
    if (this.light) this.dress(id, this.light)
  }

  heightOf = ({ id }: Dressed) => this.suits.get(id)?.height

  // Those who left take their clothes along
  keep(ids: readonly string[]) {
    for (const id of this.suits.keys()) if (!ids.includes(id)) this.suits.delete(id)
  }

  relight(light: Light) {
    this.light = light
    for (const id of this.suits.keys()) this.dress(id, light)
  }

  // By the fire it looks the same at every hour
  private warmUp(id: string) {
    const { day, warm } = this.suits.get(id)!
    warm.ctx.putImageData(dyed(day, WARM), 0, 0)
  }

  private dress(id: string, { light, ambient, lamps }: Light) {
    const { sprite, day, cool } = this.suits.get(id)!
    const shade = tint((value, c) => value * light[c]! + ambient[c]!)
    cool.ctx.putImageData(dyed(day, shade, habitOf(sprite).glow ? lamps : 0), 0, 0)
  }

  // Draws around the feet. Warmth falls on the side of the fire.
  draw(ctx: Ctx, { id }: Dressed, frame: number, back: boolean, warmth: number, warmSide: -1 | 0 | 1) {
    const suit = this.suits.get(id)
    if (!suit) return
    const [sx, sy] = [frame * CELL, back ? CELL : 0]
    ctx.drawImage(suit.cool.canvas, sx, sy, CELL, CELL, -CELL / 2, -suit.feet, CELL, CELL)
    if (warmth <= 0.04) return
    const alpha = ctx.globalAlpha
    const wide = CELL / STRIPS
    for (let i = 0; i < STRIPS; i++) {
      const toFire = warmSide === 0 ? 0.6 : warmSide > 0 ? (i + 0.5) / STRIPS : 1 - (i + 0.5) / STRIPS
      ctx.globalAlpha = alpha * Math.min(0.92, warmth * (0.25 + toFire))
      ctx.drawImage(suit.warm.canvas, sx + i * wide, sy, wide, CELL, -CELL / 2 + i * wide, -suit.feet, wide, CELL)
    }
    ctx.globalAlpha = alpha
  }
}

// Flames keep some of their own colour
function dyed({ data, width, height }: ImageData, [red, green, blue]: Tint, flames = 0): ImageData {
  const result = new ImageData(width, height)
  const out = result.data
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
    const own = flames && isFlame(r, g, b) ? flames : 0
    out[i] = red[r]! + (r - red[r]!) * own
    out[i + 1] = green[g]! + (g - green[g]!) * own
    out[i + 2] = blue[b]! + (b - blue[b]!) * own
    out[i + 3] = data[i + 3]!
  }
  return result
}
