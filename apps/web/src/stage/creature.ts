import { SHEET_COLUMNS } from '../life/frames'
import { borrow, type Dress } from '../life/sheets'
import { makeSheet, pack, rgbOf, type Ctx, type Sheet } from './canvas'
import { eyePixels } from './eyes'

export const FRAME = 96
// Lowest row of a creature that floats is above this
const STANDS = 86
const BLINK = 6
export const POSES = { windup: 7, strike: 9, cast: 10, hurt: 11, blink: BLINK } as const

export interface Look {
  frame?: number
  back?: boolean
  flip?: boolean
  wide?: number
  tall?: number
  lean?: number
  // 1 is a shape in the dark with open eyes
  dark?: number
  // A body made of light, or of stone
  lit?: { ink: string; share: number }
  // Rows still hidden under the ground
  sink?: number
}

const NIGHT = '#0b1830'
const EDGE = '#3f6484'

function filled(image: HTMLCanvasElement, ink: string): Sheet {
  const sheet = makeSheet(image.width, image.height)
  sheet.ctx.drawImage(image, 0, 0)
  sheet.ctx.globalCompositeOperation = 'source-in'
  sheet.ctx.fillStyle = ink
  sheet.ctx.fillRect(0, 0, image.width, image.height)
  sheet.ctx.globalCompositeOperation = 'source-over'
  return sheet
}

function shapeOf(image: HTMLCanvasElement): Sheet {
  const sheet = filled(image, NIGHT)
  rim(sheet)
  return sheet
}

// Late light catches the upper left of the shape
function rim({ canvas, ctx }: Sheet) {
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const pixels = new Uint32Array(image.data.buffer)
  const [night, edge] = [pack(rgbOf(NIGHT)), pack(rgbOf(EDGE))]
  const solid = pixels.map((pixel) => (pixel >>> 24 > 100 ? 1 : 0))
  for (let i = canvas.width + 1; i < pixels.length; i++) if (solid[i]) pixels[i] = solid[i - canvas.width] && solid[i - canvas.width - 1] ? night : edge
  ctx.putImageData(image, 0, 0)
}

function frameOf(image: HTMLCanvasElement, frame: number) {
  const { ctx } = makeSheet(FRAME, FRAME)
  ctx.drawImage(image, frame * FRAME, 0, FRAME, FRAME, 0, 0, FRAME, FRAME)
  return ctx.getImageData(0, 0, FRAME, FRAME)
}

// Eyes a blink does not give away: left, top, right and low
const LAMPS: Record<string, readonly [number, number, number, number]> = { mangrave: [36, 42, 45, 46], stormanta: [32, 31, 58, 36] }
const BRIGHT = 200

function eyesOf(image: HTMLCanvasElement, sprite: string): Sheet {
  const face = frameOf(image, 0)
  const lamps = LAMPS[sprite]
  const eyes = lamps ? null : eyePixels(face, frameOf(image, 1), frameOf(image, BLINK))
  const isEye = (i: number) => {
    if (!lamps) return eyes!.has(i)
    const [x, y] = [i % FRAME, Math.floor(i / FRAME)]
    return x >= lamps[0] && y >= lamps[1] && x <= lamps[2] && y <= lamps[3] && face.data[i * 4]! > BRIGHT
  }
  for (let i = 0; i < FRAME * FRAME; i++) if (!isEye(i)) face.data[i * 4 + 3] = 0
  const sheet = makeSheet(FRAME, FRAME)
  sheet.ctx.putImageData(face, 0, 0)
  return sheet
}

const alphaAt = ({ data }: ImageData, x: number, y: number) => (x < 0 || y < 0 || x >= FRAME || y >= FRAME ? 0 : data[(y * FRAME + x) * 4 + 3]!)

// First and last row and column with something in them
function boundsOf(image: ImageData) {
  const box = { left: FRAME, right: 0, top: FRAME, low: 0 }
  for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) {
    if (alphaAt(image, x, y) <= 100) continue
    Object.assign(box, { left: Math.min(box.left, x), right: Math.max(box.right, x), top: Math.min(box.top, y), low: y })
  }
  return box
}

export class CreatureArt {
  private dark: { shape: Sheet; eyes: Sheet } | null = null
  private readonly lights = new Map<string, Sheet>()
  // Row of the sheet that touches the ground
  private readonly feet: number
  // Half the width and the height of the body
  readonly half: number
  readonly tall: number

  private constructor(private readonly sprite: string, private readonly image: HTMLCanvasElement, readonly height: number) {
    const { left, right, top, low } = boundsOf(frameOf(image, 0))
    this.feet = low + 1 + Math.max(0, STANDS - low)
    this.half = Math.min(44, Math.max(20, (right - left) / 2))
    this.tall = Math.max(38, low - top)
  }

  private lightOf(ink: string) {
    const light = this.lights.get(ink) ?? filled(this.image, ink)
    this.lights.set(ink, light)
    return light
  }

  static async load(sprite: string, dress?: Dress) {
    const { sheets, giveBack } = borrow(sprite, dress)
    await sheets.loaded
    giveBack()
    if (!sheets.ready) throw new Error(`No picture of ${sprite}`)
    return new CreatureArt(sprite, sheets.strip(), sheets.height)
  }

  // Only made for those who hide
  private get shadow() {
    this.dark ??= { shape: shapeOf(this.image), eyes: eyesOf(this.image, this.sprite) }
    return this.dark
  }

  // x, y is the ground between the feet
  draw(ctx: Ctx, x: number, y: number, { frame = 0, back = false, flip = false, wide = 1, tall = 1, lean = 0, dark = 0, lit, sink = 0 }: Look = {}) {
    const rows = sink > 0 ? Math.max(0, Math.round(this.feet - sink)) : FRAME
    if (!rows) return
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    ctx.transform(flip ? -wide : wide, 0, -lean, tall, 0, 0)
    const top = rows < FRAME ? -rows : -this.feet
    const put = (source: CanvasImageSource) => ctx.drawImage(source, frame * FRAME, back ? FRAME : 0, FRAME, rows, -FRAME / 2, top, FRAME, rows)
    if (dark < 1 && !(lit && lit.share >= 1)) put(this.image)
    if (dark > 0) {
      ctx.globalAlpha = dark
      put(this.shadow.shape.canvas)
      ctx.globalAlpha = 1
      if (!back && !sink && (frame < BLINK || frame >= SHEET_COLUMNS)) ctx.drawImage(this.shadow.eyes.canvas, -FRAME / 2, -this.feet)
    }
    if (lit && lit.share > 0) {
      ctx.globalAlpha = Math.min(1, lit.share)
      put(this.lightOf(lit.ink).canvas)
      ctx.globalAlpha = 1
    }
    ctx.restore()
  }

  // Only the eyes, for a hollow in the dark
  drawEyes(ctx: Ctx, x: number, y: number) {
    ctx.drawImage(this.shadow.eyes.canvas, Math.round(x) - FRAME / 2, Math.round(y) - this.feet)
  }
}

const KEPT = 10
const known = new Map<string, Promise<CreatureArt>>()

export function loadCreature(sprite: string, dress: Dress = {}): Promise<CreatureArt> {
  const key = `${sprite} ${dress.skin} ${dress.accessory}`
  const loading = known.get(key) ?? CreatureArt.load(sprite, dress).catch((error: unknown) => {
    known.delete(key)
    throw error
  })
  known.delete(key)
  known.set(key, loading)
  if (known.size > KEPT) known.delete(known.keys().next().value!)
  return loading
}
