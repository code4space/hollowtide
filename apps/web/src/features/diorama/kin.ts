import type { Shown } from '../../life/body'
import { placeBody } from '../../life/portrayal'
import { borrow, type Dress } from '../../life/sheets'
import { css, type Ctx, type Rgb } from './canvas'
import { PLACES, type DioramaPlace, type PlaceLook } from './places'

const FRAME = 96
// Whoever ends above this row is in the air
const STANDS = 86
const SOLID = 100
const INK: Rgb = [20, 18, 46]
// Dressed for one home, kept for the way back
const KEPT = 6

function dress(data: Uint8ClampedArray, width: number, { light, ambient, rim, sun }: PlaceLook, unknown: boolean) {
  const solid = Uint8Array.from({ length: data.length / 4 }, (_, i) => (data[i * 4 + 3]! > SOLID ? 1 : 0))
  for (let i = 0; i < solid.length; i++) {
    if (!solid[i]) continue
    const lit = !solid[i - width] || !solid[i + sun]
    for (let c = 0; c < 3; c++) {
      const own = unknown ? INK[c]! : data[i * 4 + c]! * light[c]! + ambient[c]!
      data[i * 4 + c] = lit ? own + (rim[c]! - own) * (unknown ? 0.34 : 0.46) : own
    }
  }
}

function lowestRow(data: Uint8ClampedArray, width: number) {
  for (let y = FRAME - 1; y > 0; y--) for (let x = 0; x < FRAME; x++) if (data[(y * width + x) * 4 + 3]! > SOLID) return y
  return FRAME - 1
}

function spreadOf(data: Uint8ClampedArray, width: number, low: number) {
  let [left, right] = [FRAME, 0]
  for (let y = Math.max(0, low - 14); y <= low; y++) for (let x = 0; x < FRAME; x++) {
    if (data[(y * width + x) * 4 + 3]! <= SOLID) continue
    left = Math.min(left, x)
    right = Math.max(right, x)
  }
  return { middle: (left + right) / 2, half: Math.min(38, Math.max(13, (right - left) / 2 + 3)) }
}

export class Kin {
  private constructor(
    private readonly sheet: HTMLCanvasElement,
    private readonly feet: number,
    private readonly hover: number,
    private readonly under: { middle: number; half: number },
    private readonly look: PlaceLook,
  ) {}

  static async load(sprite: string, place: DioramaPlace, unknown: boolean, clothes: Dress) {
    const { sheets, giveBack } = borrow(sprite, clothes)
    await sheets.loaded
    giveBack()
    if (!sheets.ready) throw new Error(`No picture of ${sprite}`)
    const canvas = sheets.strip()
    const ctx = canvas.getContext('2d')!
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const low = lowestRow(pixels.data, canvas.width)
    const under = spreadOf(pixels.data, canvas.width, low)
    dress(pixels.data, canvas.width, PLACES[place], unknown)
    ctx.putImageData(pixels, 0, 0)
    const hover = Math.max(0, STANDS - low)
    return new Kin(canvas, low + 1 + hover, hover, under, PLACES[place])
  }

  // Darkest where the feet are
  private drawShadow(ctx: Ctx, x: number, y: number, lift: number) {
    const far = Math.min(0.5, (lift + this.hover) / 60)
    const middle = x + this.under.middle - FRAME / 2
    for (const [size, alpha] of [[1.18, 0.26], [0.86, 0.34]] as const) {
      const [rx, ry] = [this.under.half * size * (1 - far * 0.5), Math.max(2, this.under.half * size * 0.17)]
      ctx.fillStyle = css(this.look.shade, alpha * (1 - far))
      for (let row = -Math.floor(ry); row <= ry; row++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (row / (ry + 0.5)) ** 2)))
        ctx.fillRect(Math.round(middle) - half, y + row, half * 2, 1)
      }
    }
  }

  private put(ctx: Ctx, x: number, y: number, shown: Shown, up: 1 | -1) {
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    ctx.scale(1, up)
    placeBody(ctx, shown, 0, 0)
    ctx.drawImage(this.sheet, shown.frame * FRAME, shown.back ? FRAME : 0, FRAME, FRAME, -FRAME / 2, -this.feet, FRAME, FRAME)
    ctx.restore()
  }

  // x, y is the ground between the feet
  draw(ctx: Ctx, x: number, y: number, shown: Shown) {
    if (this.look.mirror) {
      ctx.globalAlpha = this.look.mirror
      this.put(ctx, x, y + 1, shown, -1)
      ctx.globalAlpha = 1
    }
    this.drawShadow(ctx, x + shown.dx, y, shown.lift)
    this.put(ctx, x, y, shown, 1)
  }
}

const known = new Map<string, Promise<Kin>>()
export function loadKin(sprite: string, place: DioramaPlace, unknown = false, clothes: Dress = {}) {
  const key = `${sprite} ${place} ${unknown} ${clothes.skin} ${clothes.accessory}`
  const loading = known.get(key) ?? Kin.load(sprite, place, unknown, clothes)
  known.delete(key)
  known.set(key, loading)
  if (known.size > KEPT) known.delete(known.keys().next().value!)
  loading.catch(() => known.delete(key))
  return loading
}
