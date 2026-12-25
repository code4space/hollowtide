import { sheetOf } from '../lib/art'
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
}

const NIGHT = '#0b1830'
const EDGE = '#3f6484'

function shapeOf(image: HTMLImageElement): Sheet {
  const sheet = makeSheet(image.width, image.height)
  sheet.ctx.drawImage(image, 0, 0)
  sheet.ctx.globalCompositeOperation = 'source-in'
  sheet.ctx.fillStyle = NIGHT
  sheet.ctx.fillRect(0, 0, image.width, image.height)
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

function frameOf(image: HTMLImageElement, frame: number) {
  const { ctx } = makeSheet(FRAME, FRAME)
  ctx.drawImage(image, frame * FRAME, 0, FRAME, FRAME, 0, 0, FRAME, FRAME)
  return ctx.getImageData(0, 0, FRAME, FRAME)
}

function eyesOf(image: HTMLImageElement): Sheet {
  const face = frameOf(image, 0)
  const eyes = eyePixels(face, frameOf(image, 1), frameOf(image, BLINK))
  for (let i = 0; i < FRAME * FRAME; i++) if (!eyes.has(i)) face.data[i * 4 + 3] = 0
  const sheet = makeSheet(FRAME, FRAME)
  sheet.ctx.putImageData(face, 0, 0)
  return sheet
}

const alphaAt = ({ data }: ImageData, x: number, y: number) => (x < 0 || y < 0 || x >= FRAME || y >= FRAME ? 0 : data[(y * FRAME + x) * 4 + 3]!)

function lowestRow(image: ImageData) {
  for (let y = FRAME - 1; y > 0; y--) for (let x = 0; x < FRAME; x++) if (alphaAt(image, x, y) > 100) return y
  return FRAME - 1
}

export class CreatureArt {
  private readonly shape: Sheet
  private readonly eyes: Sheet
  // Row of the sheet that touches the ground
  private readonly feet: number

  private constructor(private readonly image: HTMLImageElement) {
    this.shape = shapeOf(image)
    this.eyes = eyesOf(image)
    const low = lowestRow(frameOf(image, 0))
    this.feet = low + 1 + Math.max(0, STANDS - low)
  }

  static async load(sprite: string) {
    const image = new Image()
    image.src = sheetOf(sprite)
    await image.decode()
    return new CreatureArt(image)
  }

  // x, y is the ground between the feet
  draw(ctx: Ctx, x: number, y: number, { frame = 0, back = false, flip = false, wide = 1, tall = 1, lean = 0, dark = 0 }: Look = {}) {
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    ctx.transform(flip ? -wide : wide, 0, -lean, tall, 0, 0)
    const put = (source: CanvasImageSource) => ctx.drawImage(source, frame * FRAME, back ? FRAME : 0, FRAME, FRAME, -FRAME / 2, -this.feet, FRAME, FRAME)
    if (dark < 1) put(this.image)
    if (dark > 0) {
      ctx.globalAlpha = dark
      put(this.shape.canvas)
      ctx.globalAlpha = 1
      if (!back && frame < BLINK) ctx.drawImage(this.eyes.canvas, -FRAME / 2, -this.feet)
    }
    ctx.restore()
  }

  // Only the eyes, for a hollow in the dark
  drawEyes(ctx: Ctx, x: number, y: number) {
    ctx.drawImage(this.eyes.canvas, Math.round(x) - FRAME / 2, Math.round(y) - this.feet)
  }
}

const known = new Map<string, Promise<CreatureArt>>()

export function loadCreature(sprite: string): Promise<CreatureArt> {
  const loading = known.get(sprite) ?? CreatureArt.load(sprite).catch((error: unknown) => {
    known.delete(sprite)
    throw error
  })
  known.set(sprite, loading)
  return loading
}
