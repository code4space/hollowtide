import type { Atlas } from './atlas'
import { bayer, makeSheet, packPalette, type Ctx, type Sheet } from './canvas'
import type { RGB } from './data'
import { css, type Light } from './light'
import { seeded } from '../../../life/random'

interface Fleck { x: number; y: number; vx: number; vy: number; age: number; life: number; tone: number; heavy: boolean }

const REFRESH = 0.16
const FLECKS = 90

// The Held Wave stands still. Light wanders in it, the crest smokes.
export class HeldWave {
  private readonly shine: Sheet
  private readonly image: ImageData
  private readonly pixels: Uint32Array
  private readonly random = seeded(40)
  private readonly crest: readonly (readonly [number, number])[]
  private inks = new Uint32Array()
  private foam: string[] = []
  private flecks: Fleck[] = []
  private painted = -1

  constructor(private readonly atlas: Atlas) {
    const [, , width, height] = atlas.info('wave-light').at
    this.shine = makeSheet(width, height)
    this.image = this.shine.ctx.createImageData(width, height)
    this.pixels = new Uint32Array(this.image.data.buffer)
    this.crest = atlas.marks('wave', 'crest')
  }

  relight(light: Light) {
    this.inks = packPalette(light.palette('far'))
    this.foam = light.ink.foam.map((color: RGB) => css(color))
    this.painted = -1
  }

  private wander(time: number) {
    if (this.painted >= 0 && time - this.painted < REFRESH) return
    this.painted = time
    const { data, width: across } = this.atlas.data.sheets.far!
    const [sx, sy, width, height] = this.atlas.info('wave-light').at
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
      const along = (x * 0.62 + y * 1.05 + Math.sin(y / 15 + time * 0.2) * 7) / 170 - time * 0.035
      const near = 1 - Math.abs((along - Math.floor(along)) - 0.5) * 7
      this.pixels[i] = near > bayer(x, y) ? this.inks[data[(sy + y) * across + sx + x]!]! : 0
    }
    this.shine.ctx.putImageData(this.image, 0, 0)
  }

  step(dt: number) {
    const { random } = this
    if (this.flecks.length < FLECKS && random() < dt * 34) {
      const [x, y] = this.crest[Math.floor(random() ** 0.8 * this.crest.length)]!
      this.flecks.push({ x: x + random() * 5, y: y - 1 - random() * 2, vx: 1.6 + random() * 4.5, vy: -1.2 - random() * 2.2, age: 0, life: 2.4 + random() * 4, tone: random() > 0.4 ? 3 : 2, heavy: false })
    }
    if (random() < dt * 0.9) {
      const [x, y] = this.crest.at(-1 - Math.floor(random() * 5))!
      this.flecks.push({ x, y: y + 4, vx: -0.6 - random(), vy: 1, age: 0, life: 5, tone: 3, heavy: true })
    }
    for (const fleck of this.flecks) {
      fleck.age += dt
      fleck.x += fleck.vx * dt
      fleck.y += fleck.vy * dt
      fleck.vy += (fleck.heavy ? 9 : 0.5) * dt
    }
    this.flecks = this.flecks.filter(({ age, life, y }) => age < life && y < 0)
  }

  // x, y is the foot of the wave on the horizon
  draw(ctx: Ctx, x: number, y: number, time: number) {
    this.wander(time)
    this.atlas.draw(ctx, 'wave', x, y)
    const { foot, at: [, , , height] } = this.atlas.info('wave-light')
    ctx.drawImage(this.shine.canvas, x - foot[0], y - foot[1], this.shine.canvas.width, height)
    for (const { x: fx, y: fy, age, life, tone, heavy } of this.flecks) {
      const rest = 1 - age / life
      ctx.globalAlpha = heavy ? 0.9 : rest > 0.66 ? 0.85 : rest > 0.33 ? 0.55 : 0.28
      ctx.fillStyle = this.foam[tone]!
      ctx.fillRect(Math.round(x + fx), Math.round(y + fy), heavy ? 1 : rest > 0.7 ? 2 : 1, heavy ? 2 : 1)
    }
    ctx.globalAlpha = 1
    this.atlas.draw(ctx, 'surf', x + 14, y + 1)
  }
}
