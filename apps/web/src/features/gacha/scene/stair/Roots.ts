import type { Art } from '../../../../stage/art'
import type { Ctx, Random, Spot } from '../../../../stage/canvas'
import { Dyed } from './Dyed'
import type { Hanging, Near } from './layout'

interface Root extends Hanging { tip: Spot; angle: number; speed: number; beat: number
  // Seconds until the next drop, and how far one has fallen
  wait: number; fall: number | null
}

const FALLS = 260
const [SOONEST, LATEST] = [2.6, 9]
const { round, sin, min, max } = Math

// The marsh hangs through the vault, and drips
export class Roots {
  private roots: Root[] = []
  // The view ends this far above the ground
  private top = 0
  // Before the eye, at the sides of the view
  private near: readonly Near[] = []
  private readonly pictures: Dyed

  constructor(private readonly art: Art, private readonly random: Random, private readonly onDrop: (at: Spot) => void) {
    this.pictures = new Dyed(art, 'roots')
  }

  look({ roots: hangings, near }: { roots: readonly Hanging[]; near: readonly Near[] }, top: number) {
    this.top = top
    this.near = near
    this.roots = hangings.map((hanging, i) => ({ ...hanging, tip: this.art.marks(hanging.name, 'tip')[0]!, angle: 0, speed: 0, beat: i * 1.7, wait: this.waits(), fall: null }))
  }
  private waits() { return SOONEST + this.random() * (LATEST - SOONEST) }

  push(force: number) {
    this.roots.forEach((root, i) => { root.speed += force * (i % 2 ? 1 : -0.8) })
  }
  touch([x, y]: Spot, moved: number) {
    for (const root of this.roots) if (Math.abs(root.x - x) < 12 && y < this.tipOf(root)[1] + 8) root.speed += max(-14, min(14, moved * 0.8))
  }

  private tipOf({ x, up, tip, angle }: Root): Spot {
    return [x + tip[0] + angle, -this.top - up + tip[1]]
  }

  // Still water gets no drops
  step(dt: number, time: number, still: boolean) {
    for (const root of this.roots) {
      root.speed += (-root.angle * 9 + sin(time * 0.6 + root.beat) * 5 - root.speed * 0.9) * dt
      root.angle += root.speed * dt
      if (root.fall === null) {
        if (!still) root.wait -= dt
        if (root.wait <= 0) root.fall = 0
        continue
      }
      // Hangs in the air for as long as nothing moves
      if (still) continue
      root.fall += dt
      if (this.heightOf(root, root.fall) < root.lands) continue
      this.onDrop([this.tipOf(root)[0], root.lands])
      root.fall = null
      root.wait = this.waits()
    }
  }
  private heightOf(root: Root, fall: number) { return this.tipOf(root)[1] + (FALLS * fall * fall) / 2 }
  settle() {
    for (const root of this.roots) Object.assign(root, { angle: 0, speed: 0, fall: null })
  }

  draw(ctx: Ctx, x: number, y: number, veil: string | null) {
    const image = this.pictures.in(veil)
    for (const root of this.roots) {
      const { at: [sx, sy, width, height], foot } = this.art.info(root.name)
      const [left, top] = [round(x + root.x) - foot[0], round(y - this.top - root.up)]
      let from = 0
      let shift = 0
      for (let row = 1; row <= height; row++) {
        const next = row < height ? round(root.angle * (row / height) ** 1.6) : NaN
        if (next === shift) continue
        ctx.drawImage(image, sx, sy + from, width, row - from, left + shift, top + from, width, row - from)
        from = row
        shift = next
      }
    }
  }
  // Gaze runs from -1 to 1, what is near follows it most
  drawNear(ctx: Ctx, across: number, gaze: number, veil: string | null) {
    const image = this.pictures.in(veil)
    for (const { name, in: inset, up, right } of this.near) {
      const { at: [sx, sy, width, height] } = this.art.info(name)
      ctx.save()
      ctx.translate(right ? across - inset + round((1 - gaze) * 4) : inset - round((1 + gaze) * 4), -up)
      if (right) ctx.scale(-1, 1)
      ctx.drawImage(image, sx, sy, width, height, 0, 0, width, height)
      ctx.restore()
    }
  }
  drawDrops(ctx: Ctx, x: number, y: number) {
    ctx.fillStyle = '#c8f0f0'
    for (const root of this.roots) {
      const [tx, ty] = this.tipOf(root)
      if (root.fall !== null) ctx.fillRect(round(x + tx), round(y + this.heightOf(root, root.fall)), 1, 3)
      // It swells before it lets go
      else if (root.wait < 0.9) ctx.fillRect(round(x + tx), round(y + ty), 1, root.wait < 0.4 ? 2 : 1)
    }
  }
}
