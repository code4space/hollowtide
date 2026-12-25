import { makeSheet, packPalette, type Ctx, type Sheet } from './canvas'
import { SCENE_SHEETS, type SceneData, type Spot } from './data'
import type { Light } from './light'

// Firelight on day colours
const WARM = [1.02, 0.8, 0.56] as const
const WARM_LIFT = [30, 10, 0] as const

function recolor(sheet: Sheet, indices: Uint8Array, palette: Uint8Array) {
  const { canvas, ctx } = sheet
  const inks = packPalette(palette)
  const image = ctx.createImageData(canvas.width, canvas.height)
  const pixels = new Uint32Array(image.data.buffer)
  for (let i = 0; i < pixels.length; i++) pixels[i] = inks[indices[i]!]!
  ctx.putImageData(image, 0, 0)
}

// Every drawn thing, dressed for one moment of light
export class Atlas {
  private readonly cool: Record<string, Sheet>
  private readonly warm: Record<string, Sheet>

  constructor(readonly data: SceneData) {
    const sheets = () => Object.fromEntries(SCENE_SHEETS.map((name) => [name, makeSheet(data.sheets[name]!.width, data.sheets[name]!.height)]))
    this.cool = sheets()
    this.warm = sheets()
  }

  relight(light: Light) {
    for (const name of SCENE_SHEETS) {
      const { data, palettes } = this.data.sheets[name]!
      recolor(this.cool[name]!, data, light.palette(name))
      if (light.lamps > 0) recolor(this.warm[name]!, data, palettes[2]!.map((value, i) => Math.min(255, value * WARM[i % 3]! + WARM_LIFT[i % 3]!)))
    }
  }

  info(name: string) {
    const info = this.data.sprites[name]
    if (!info) throw new Error(`No sprite called ${name}`)
    return info
  }

  marks = (name: string, mark: string): readonly Spot[] => this.info(name).marks?.[mark] ?? []

  // The foot of the sprite lands on x, y
  draw(ctx: Ctx, name: string, x: number, y: number, { flip = false, warm = false } = {}) {
    const { sheet, at: [sx, sy, width, height], foot } = this.info(name)
    const { canvas } = (warm ? this.warm : this.cool)[sheet]!
    if (!flip) return ctx.drawImage(canvas, sx, sy, width, height, x - foot[0], y - foot[1], width, height)
    ctx.save()
    ctx.translate(x + foot[0] + 1, y - foot[1])
    ctx.scale(-1, 1)
    ctx.drawImage(canvas, sx, sy, width, height, 0, 0, width, height)
    ctx.restore()
  }

  // Firelight over the cool picture
  drawLit(ctx: Ctx, name: string, x: number, y: number, { flip = false, warmth = 0 } = {}) {
    this.draw(ctx, name, x, y, { flip })
    if (warmth <= 0.04) return
    ctx.globalAlpha = Math.min(0.9, warmth)
    this.draw(ctx, name, x, y, { flip, warm: true })
    ctx.globalAlpha = 1
  }

  // Bends a hanging thing row by row or column by column
  sway(ctx: Ctx, name: string, x: number, y: number, step: number, bend: (part: number) => number, { across = false, flip = false } = {}) {
    const { sheet, at: [sx, sy, width, height], foot } = this.info(name)
    const { canvas } = this.cool[sheet]!
    ctx.save()
    ctx.translate(flip ? x + foot[0] + 1 : x - foot[0], y - foot[1])
    if (flip) ctx.scale(-1, 1)
    for (let at = 0; at < (across ? width : height); at += step) {
      if (across) ctx.drawImage(canvas, sx + at, sy, Math.min(step, width - at), height, at, Math.round(bend(at / width)), Math.min(step, width - at), height)
      else ctx.drawImage(canvas, sx, sy + at, width, Math.min(step, height - at), Math.round(bend(at / height)), at, width, Math.min(step, height - at))
    }
    ctx.restore()
  }
}
