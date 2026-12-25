import type { Camera } from './camera'
import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from './canvas'
import type { RGB } from './data'
import { HORIZON } from './layouts'
import { css, type Light } from './light'
import { seeded } from '../../../life/random'

interface Glint { x: number; y: number; wide: number; beat: number; pace: number }

// Water from the horizon down: the sky upside down, broken by ripples
const [CALM, STRETCH] = [12, 4]

export class Water {
  private tint: Sheet = makeSheet(1, 1)
  private glints: Glint[] = []
  private depth = 1
  private top = 0
  private spark = '#fff'

  frame(camera: Camera, light: Light, bottom: number) {
    this.depth = Math.min(camera.height, bottom - camera.top) - (HORIZON - camera.top)
    this.top = HORIZON - camera.top
    this.spark = css(light.ink.one[0] as RGB)
    this.tint = makeSheet(camera.width, this.depth)
    const { sea } = light.ink
    paintPixels(this.tint, (x, y) => {
      const near = y / this.depth
      const [r, g, b] = sea[Math.min(sea.length - 1, Math.max(0, Math.floor(near * sea.length + (bayer(x, y) - 0.5) * 0.9)))]!
      return pack(r, g, b, Math.round((0.34 + near * 0.3) * 255))
    })
    const random = seeded(3)
    this.glints = Array.from({ length: Math.round(camera.width / 5) }, () => {
      const near = random() ** 1.3
      return { x: random() * camera.width, y: Math.floor(near * this.depth), wide: 2 + Math.round((2 + near * 9) * random()), beat: random() * 6.3, pace: 0.5 + random() * 1.3 }
    })
  }

  // `mirror` holds what stands above the horizon, bottom row last
  draw(ctx: Ctx, mirror: HTMLCanvasElement, time: number) {
    const { width, height } = mirror
    // Near rows are taller, a little stretch hides the edges
    for (let row = 0; row < this.depth; row += row < CALM ? 1 : 2) {
      const near = row / this.depth
      const bend = Math.round(Math.sin(row * 0.95 - time * 1.5) * (0.4 + near * 2.2) + Math.sin(row * 0.31 + time * 0.7) * near * 1.6)
      const from = Math.max(0, height - 1 - Math.round(row * 1.9))
      ctx.drawImage(mirror, 0, from, width, 1, bend - STRETCH, this.top + row, width + STRETCH * 2, row < CALM ? 1 : 2)
    }
    ctx.drawImage(this.tint.canvas, 0, this.top)
    ctx.fillStyle = this.spark
    for (const { x, y, wide, beat, pace } of this.glints) {
      const shine = Math.sin(time * pace + beat)
      if (shine < 0.35) continue
      ctx.globalAlpha = shine > 0.8 ? 0.8 : 0.42
      const long = Math.max(1, Math.round(wide * shine))
      ctx.fillRect(Math.round(x - long / 2), this.top + y, long, 1)
    }
    ctx.globalAlpha = 1
  }
}
