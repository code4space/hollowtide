import type { Art } from '../../../../stage/art'
import { makeSheet, type Sheet } from '../../../../stage/canvas'

// A sheet of pictures in another light, painted anew only when that light changes
export class Dyed {
  private made: Sheet | null = null
  private ink: string | null = null

  constructor(private readonly art: Art, private readonly name: string) {}

  in(ink: string | null): CanvasImageSource {
    const image = this.art.sheet(this.name)
    if (!ink) return image
    this.made ??= makeSheet(image.width, image.height)
    const { canvas, ctx } = this.made
    if (ink === this.ink) return canvas
    this.ink = ink
    ctx.globalCompositeOperation = 'copy'
    ctx.drawImage(image, 0, 0)
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = ink
    ctx.fillRect(0, 0, image.width, image.height)
    // What was empty stays empty
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(image, 0, 0)
    return canvas
  }
}
