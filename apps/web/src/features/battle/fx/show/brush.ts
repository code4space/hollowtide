import type { Point } from '../elements'
import { pieceOf } from './props'

export interface Look {
  x: number
  y: number
  // Whole numbers stay sharpest
  size?: number
  // In turns, 0.25 is a quarter
  turn?: number
  frame?: number
  alpha?: number
  flip?: boolean
  // Stands on y instead of floating around it
  foot?: boolean
  // Stretches, 1 is as drawn
  wide?: number
  tall?: number
}

const TURN = Math.PI * 2

// Draws whole pixels only, on a canvas with one unit for each creature pixel
export class Brush {
  constructor(readonly ctx: CanvasRenderingContext2D, readonly width: number, readonly height: number, private readonly fading = 1) {}

  private use(color: string, alpha: number) {
    this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha * this.fading))
    this.ctx.fillStyle = color
  }

  rect(x: number, y: number, w: number, h: number, color: string, alpha = 1) {
    this.use(color, alpha)
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  // The whole stage in one colour
  wash(color: string, alpha: number) {
    this.rect(0, 0, this.width, this.height, color, alpha)
  }

  disc(x: number, y: number, radius: number, color: string, alpha = 1, squash = 1) {
    this.use(color, alpha)
    const tall = radius * squash
    for (let row = -Math.floor(tall); row <= tall; row++) {
      const half = Math.round(Math.sqrt(Math.max(0, 1 - (row / tall) ** 2)) * radius)
      if (half > 0) this.ctx.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1)
    }
  }

  hoop(x: number, y: number, radius: number, color: string, thick = 2, alpha = 1, squash = 1) {
    this.use(color, alpha)
    const [outer, inner] = [radius, Math.max(0, radius - thick)]
    const [tall, hollow] = [outer * squash, inner * squash]
    for (let row = -Math.floor(tall); row <= tall; row++) {
      const half = Math.round(Math.sqrt(Math.max(0, 1 - (row / tall) ** 2)) * outer)
      const gap = Math.abs(row) < hollow ? Math.round(Math.sqrt(1 - (row / hollow) ** 2) * inner) : 0
      if (half <= gap) continue
      this.ctx.fillRect(Math.round(x) - half, Math.round(y) + row, half - gap, 1)
      this.ctx.fillRect(Math.round(x) + gap, Math.round(y) + row, half - gap, 1)
    }
  }

  // Any outline without holes, filled row by row
  poly(points: readonly Point[], color: string, alpha = 1) {
    this.use(color, alpha)
    const top = Math.max(0, Math.ceil(Math.min(...points.map(({ y }) => y))))
    const low = Math.min(this.height, Math.floor(Math.max(...points.map(({ y }) => y))))
    for (let row = top; row <= low; row++) {
      const cuts: number[] = []
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length]!
        if (a.y > row !== b.y > row) cuts.push(a.x + ((row - a.y) / (b.y - a.y)) * (b.x - a.x))
      })
      cuts.sort((a, b) => a - b)
      for (let i = 0; i + 1 < cuts.length; i += 2) this.ctx.fillRect(Math.round(cuts[i]!), row, Math.max(1, Math.round(cuts[i + 1]! - cuts[i]!)), 1)
    }
  }

  // Light that widens on its way
  ray(from: Point, to: Point, start: number, end: number, color: string, alpha = 0.5) {
    const angle = Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    this.poly([
      { x: from.x + cos * start, y: from.y + sin * start }, { x: to.x + cos * end, y: to.y + sin * end },
      { x: to.x - cos * end, y: to.y - sin * end }, { x: from.x - cos * start, y: from.y - sin * start },
    ], color, alpha)
  }

  // A line through points, thinner towards its end
  stroke(points: readonly Point[], color: string, start: number, end = start, alpha = 1) {
    this.use(color, alpha)
    const legs = points.length - 1
    for (let leg = 0; leg < legs; leg++) {
      const [a, b] = [points[leg]!, points[leg + 1]!]
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))))
      for (let i = 0; i < steps; i++) {
        const share = i / steps
        const size = Math.max(1, Math.round(start + (end - start) * ((leg + share) / legs)))
        this.ctx.fillRect(Math.round(a.x + (b.x - a.x) * share - size / 2), Math.round(a.y + (b.y - a.y) * share - size / 2), size, size)
      }
    }
  }

  // Soft light in three steps
  glow(x: number, y: number, radius: number, color: string, alpha = 0.3) {
    const before = this.ctx.globalCompositeOperation
    this.ctx.globalCompositeOperation = 'lighter'
    for (const share of [1, 0.7, 0.42]) this.disc(x, y, radius * share, color, alpha / 2)
    this.ctx.globalCompositeOperation = before
  }

  private place({ x, y, size = 1, turn = 0, alpha = 1, flip = false, wide = 1, tall = 1 }: Look, draw: () => void) {
    this.ctx.save()
    this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha * this.fading))
    this.ctx.imageSmoothingEnabled = false
    this.ctx.translate(Math.round(x), Math.round(y))
    if (turn) this.ctx.rotate(turn * TURN)
    this.ctx.scale(size * wide * (flip ? -1 : 1), size * tall)
    draw()
    this.ctx.restore()
  }

  // One of the drawn things
  thing(name: string, look: Look) {
    const piece = pieceOf(name)
    if (!piece) return
    const { image, x, y, w, h, frames } = piece
    const frame = Math.max(0, Math.min(frames - 1, Math.floor(look.frame ?? 0)))
    this.place(look, () => this.ctx.drawImage(image, x + frame * w, y, w, h, -Math.round(w / 2), look.foot ? -h : -Math.round(h / 2), w, h))
  }

  // Only what lies behind a round glass
  within({ x, y }: Point, radius: number, draw: () => void) {
    this.ctx.save()
    this.ctx.beginPath()
    this.ctx.arc(x, y, Math.max(0, radius), 0, TURN)
    this.ctx.clip()
    draw()
    this.ctx.restore()
  }

  // Any picture, its middle or its feet on the spot
  picture(source: CanvasImageSource, [x, y, w, h]: readonly [number, number, number, number], feet: number, look: Look) {
    this.place(look, () => this.ctx.drawImage(source, x, y, w, h, -Math.round(w / 2), look.foot ? -feet : -Math.round(feet / 2), w, h))
  }
}
