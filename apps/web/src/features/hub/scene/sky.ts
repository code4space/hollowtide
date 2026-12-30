import type { Atlas } from './atlas'
import type { Camera } from './camera'
import { bayer, makeSheet, pack, paintPixels, type Ctx, type Sheet } from './canvas'
import type { RGB } from './data'
import { HORIZON } from './layouts'
import { css, type Light } from './light'
import { seeded } from '../../../life/random'

interface Cloud { name: string; x: number; y: number; speed: number }
interface Star { x: number; y: number; beat: number; bright: boolean }

const SOFT = 0.7
const HALO = 34
const pick = (ramp: readonly RGB[], tone: number, x: number, y: number) => {
  const at = Math.min(0.999, Math.max(0, tone)) * (ramp.length - 1)
  const low = Math.floor(at)
  return ramp[(at - low - 0.5) / SOFT + 0.5 > bayer(x, y) ? low + 1 : low]!
}

// Low sun at the ends of the day, a moon at night
export function orbAt(hour: number): { kind: 'sun' | 'moon' | 'none'; lift: number } {
  if (hour >= 5.4 && hour < 8.4) return { kind: 'sun', lift: (hour - 5.8) * 14 }
  if (hour >= 17 && hour < 20) return { kind: 'sun', lift: (19.8 - hour) * 15 }
  if (hour >= 20.6 || hour < 4.8) return { kind: 'moon', lift: 0 }
  return { kind: 'none', lift: 0 }
}

export class Sky {
  private still: Sheet = makeSheet(1, 1)
  private clouds: Cloud[] = []
  private stars: Star[] = []
  private camera!: Camera
  private light!: Light

  frame(camera: Camera, light: Light) {
    const height = Math.max(1, HORIZON - camera.top)
    this.camera = camera
    this.light = light
    if (this.still.canvas.width !== camera.width || this.still.canvas.height !== height) {
      this.still = makeSheet(camera.width, height)
      this.scatter(height)
    }
    const { sky, orb } = light.ink
    const at = orbAt(light.hour)
    const [ox, oy] = this.orbSpot(height, at)
    const near = at.kind === 'sun' ? 1 : 0
    paintPixels(this.still, (x, y) => {
      const pull = near * 0.2 * Math.exp(-(((x - ox) / 150) ** 2)) * (y / height)
      const ring = near ? Math.hypot(x - ox, y - oy) : 99
      const [r, g, b] = ring < 10 ? orb[ring < 7 ? 2 : 1]! : pick(sky, y / height + pull + (ring < 30 ? (30 - ring) / 190 : 0), x, y)
      return pack(r, g, b)
    })
    if (at.kind === 'moon') this.moon(ox, oy)
  }

  private orbSpot(height: number, { kind, lift }: ReturnType<typeof orbAt>): [number, number] {
    const x = this.camera.layout.far.orb - this.camera.left
    return kind === 'moon' ? [x - 6, Math.max(22, height * 0.3)] : [x, height - lift]
  }

  private moon(x: number, y: number) {
    const { ctx } = this.still
    const [glow, face, bright] = this.light.ink.orb as [RGB, RGB, RGB]
    ctx.fillStyle = css(glow, 0.16)
    for (let dy = -HALO; dy <= HALO; dy++) for (let dx = -HALO; dx <= HALO; dx++) {
      const near = 1 - Math.hypot(dx, dy) / HALO
      if (near * near * 1.3 > bayer(x + dx, y + dy)) ctx.fillRect(x + dx, y + dy, 1, 1)
    }
    const under = ctx.getImageData(x + 5, y - 3, 1, 1).data
    disc(ctx, x, y, 9, css(face))
    disc(ctx, x - 1, y, 7, css(bright))
    disc(ctx, x + 5, y - 3, 8, `rgb(${under.slice(0, 3).join()})`)
  }

  private scatter(height: number) {
    const { width } = this.camera
    const random = seeded(7)
    this.stars = Array.from({ length: Math.round((width * height) / 620) }, () => ({ x: Math.floor(random() * width), y: Math.floor(random() ** 1.5 * height * 0.86), beat: random() * 6.3, bright: random() > 0.8 }))
    const high = Math.max(20, height * 0.36)
    this.clouds = [
      { name: 'wisp-a', x: width * 0.62, y: height - 22, speed: 0.25 }, { name: 'wisp-b', x: width * 0.12, y: height - 13, speed: 0.2 }, { name: 'wisp-c', x: width * 0.34, y: height - 34, speed: 0.3 },
      { name: 'cloud-a', x: width * 0.93, y: height - 14, speed: 0.55 }, { name: 'cloud-b', x: width * 0.36, y: height - 26, speed: 0.7 }, { name: 'cloud-c', x: width * 0.7, y: high, speed: 1.5 },
      { name: 'wisp-b', x: width * 0.2, y: high * 0.7, speed: 2 },
      ...(height > 190 ? [{ name: 'cloud-b', x: width * 0.16, y: height * 0.44, speed: 1.1 }, { name: 'wisp-a', x: width * 0.72, y: height * 0.2, speed: 1.7 }] : []),
    ]
  }

  draw(ctx: Ctx, atlas: Atlas, time: number) {
    const { width } = this.camera
    ctx.drawImage(this.still.canvas, 0, 0)
    this.twinkle(ctx, time)
    for (const { name, x, y, speed } of this.clouds) {
      const span = width + 240
      const at = ((((x + time * speed + 120) % span) + span) % span) - 120
      atlas.draw(ctx, name, Math.round(at), Math.round(y))
    }
  }

  private twinkle(ctx: Ctx, time: number) {
    const seen = Math.max(0, 1 - (12 - Math.abs(this.light.hour - 12)) / 6.2) * 1.6
    if (seen <= 0) return
    const [, star] = this.light.ink.one as [RGB, RGB]
    for (const { x, y, beat, bright } of this.stars) {
      const shine = Math.sin(time * (bright ? 1.3 : 0.7) + beat)
      ctx.globalAlpha = Math.min(1, seen * (bright ? 0.95 : 0.5) * (shine > 0.7 ? 1 : shine < -0.8 ? 0.35 : 0.75))
      ctx.fillStyle = css(star)
      ctx.fillRect(x, y, 1, 1)
      if (!bright || shine < 0.55) continue
      ctx.globalAlpha *= 0.4
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
    }
    ctx.globalAlpha = 1
  }
}

export function disc(ctx: Ctx, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color
  for (let dy = -Math.floor(radius); dy <= radius; dy++) {
    const half = Math.floor(Math.sqrt(Math.max(0, radius * radius - dy * dy)))
    ctx.fillRect(Math.round(x) - half, Math.round(y) + dy, half * 2 + 1, 1)
  }
}
