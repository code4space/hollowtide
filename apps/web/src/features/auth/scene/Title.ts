import { loadArt, type Art } from '../../../stage/art'
import { seeded, type Ctx, type RGB, type Spot } from '../../../stage/canvas'
import { drawGlow } from '../../../stage/glow'
import { Motes } from '../../../stage/motes'
import type { Play } from '../../../stage/useStage'
import type { View } from '../../../stage/view'
import { Heavens } from './Heavens'
import { HeldWave } from './HeldWave'
import { Water } from './Water'

// Distances from the middle of the view and from the horizon
interface Set { horizon: number; wave: Spot; isle: number; stand: Spot; pole: number; moon: Spot | null; boat: number | null }

const LAMP: RGB = [255, 170, 80]
const BEAM: RGB = [255, 214, 150]
const PUPS = ['pup-a', 'pup-b', 'pup-a', 'pup-c'] as const

const WAVE_HEIGHT = 156
// The crest stays in the picture on short screens
const sunk = (horizon: number, room: number) => Math.max(0, WAVE_HEIGHT + room - horizon)

function setFor({ tall, width, height }: View): Set {
  const horizon = Math.round(height * (tall ? 0.58 : 0.63))
  if (tall) return { horizon, wave: [58, sunk(horizon, 78)], isle: -Math.round(width * 0.36), stand: [20, Math.round(height * 0.13)], pole: 60, moon: null, boat: null }
  return { horizon, wave: [142, sunk(horizon, 26)], isle: -Math.round(width * 0.36), stand: [84, Math.round(height * 0.17)], pole: 74, moon: height > 280 ? [width / 2 - 34, 34 - horizon] : null, boat: -66 }
}

export class Title implements Play {
  readonly busy = false
  private readonly random = seeded(11)
  private readonly water: Water
  private readonly wave: HeldWave
  private readonly heavens: Heavens
  private readonly motes = new Motes(this.random)
  private view!: View
  private set!: Set
  private time = 30
  private gaze = 0
  private pointer = 0

  static open = async () => new Title(await loadArt('title'))

  constructor(private readonly art: Art) {
    this.water = new Water(art, this.random, '#ffdcb0')
    this.wave = new HeldWave(art, '#f2ffe6', '#fffdf0')
    this.heavens = new Heavens(art, this.random, [
      { name: 'cloud-a', x: -260, up: 40, speed: 1.1 }, { name: 'cloud-b', x: 120, up: 66, speed: 0.8 }, { name: 'cloud-c', x: -60, up: 22, speed: 0.6 }, { name: 'cloud-d', x: 300, up: 30, speed: 0.7 }, { name: 'cloud-b', x: 420, up: 14, speed: 0.5 },
    ], 1)
  }

  look(view: View) {
    this.view = view
    this.set = setFor(view)
    const { horizon, wave } = this.set
    this.water.look(view, horizon, Math.round(view.width / 2 - (view.tall ? 40 : 34)))
    this.heavens.look(view, horizon)
    const middle = Math.round(view.width / 2)
    this.water.reflect(460, middle + wave[0] - 230, (ctx) => this.art.draw(ctx, 'wave', middle + wave[0], wave[1]))
  }

  // Share of the screen from -1 to 1
  point(share: number) {
    this.pointer = share
  }

  step(dt: number) {
    this.time += dt
    this.gaze += (this.pointer - this.gaze) * Math.min(1, dt * 1.6)
    if (this.random() < dt * 5) this.motes.add({ x: -4 + this.random() * 8, y: 0, vx: -5 - this.random() * 8, vy: -10 - this.random() * 9, life: 1.6, size: 1, color: '#ffc46a', pull: -4, sway: 6 })
    this.motes.step(dt)
  }

  settle() {
    this.motes.clear()
  }

  draw(ctx: Ctx) {
    const { art, view, time, set } = this
    const { horizon } = set
    const middle = Math.round(view.width / 2)
    const slide = (depth: number) => middle - Math.round(this.gaze * depth)
    art.paintSky(ctx, view.width, horizon + 1)
    this.heavens.draw(ctx, slide(1), horizon, time)
    if (set.moon) art.draw(ctx, 'moon', middle + set.moon[0], horizon + set.moon[1])
    this.drawIsle(ctx, slide(1) + set.isle, horizon + 2)
    this.wave.draw(ctx, slide(2) + set.wave[0], horizon + 1 + set.wave[1], time)
    this.heavens.drawGulls(ctx, slide(2) + set.wave[0] - 150, horizon - 74, time)
    this.water.draw(ctx, view, horizon + 1, time, slide(2) - middle)
    if (set.boat !== null) this.drawBoat(ctx, slide(3) + set.boat, horizon + 16)
    this.drawJetty(ctx, slide(5) + set.stand[0], horizon + set.stand[1])
  }

  private drawIsle(ctx: Ctx, x: number, y: number) {
    const { art, time } = this
    art.draw(ctx, 'isle', x, y)
    const [lx, ly] = art.marks('isle', 'lamp')[0]!
    // The lamp turns, so it flares when it looks at you
    const facing = Math.cos(time * 0.8)
    drawGlow(ctx, x + lx, y + ly, 11, BEAM, 0.35 + Math.max(0, facing) * 0.5)
    ctx.fillStyle = '#fff3c4'
    ctx.fillRect(x + lx, y + ly, facing > 0 ? 2 : 1, 2)
    const reach = Math.sin(time * 0.8) * 90
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 4; i < Math.abs(reach); i += 1) {
      ctx.globalAlpha = 0.16 * (1 - i / 90)
      ctx.fillStyle = '#ffd9a0'
      const half = Math.floor(i / 16)
      ctx.fillRect(x + lx + Math.sign(reach) * i, y + ly - half, 1, 2 + half * 2)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  private drawBoat(ctx: Ctx, x: number, y: number) {
    const at = Math.round(x + Math.sin(this.time * 0.05) * 26)
    const bob = Math.round(Math.sin(this.time * 1.1) * 0.9)
    this.art.draw(ctx, 'sailboat', at, y + bob)
    ctx.fillStyle = '#1b1a48'
    for (let row = 0; row < 7; row++) {
      ctx.globalAlpha = 0.5 - row * 0.06
      ctx.fillRect(at - 26 + row * 2 + Math.round(Math.sin(this.time * 2 + row) * 2), y + 1 + row, 52 - row * 5, 1)
    }
    ctx.globalAlpha = 1
    drawGlow(ctx, at + 4, y + bob - 64, 12, LAMP, 0.8)
  }

  private drawJetty(ctx: Ctx, x: number, y: number) {
    const { art, time } = this
    art.draw(ctx, 'jetty', x - 18, y, { flip: true })
    const [hx, hy] = art.marks('pole', 'hook')[0]!
    art.draw(ctx, 'pole', x + this.set.pole, y - 8, { flip: true })
    this.drawLantern(ctx, x + this.set.pole - hx, y - 8 + hy, Math.sin(time * 1.4) * 1.6)
    art.draw(ctx, PUPS[Math.floor(time * 2.2) % 4]!, x + 38, y + 2)
    const [nx, ny] = art.marks('drifter', 'neck')[0]!
    this.drawScarf(ctx, x - nx + 2, y + ny - 8)
    art.draw(ctx, 'drifter', x, y - 1, { flip: true })
    const [ax, ay] = art.marks('drifter', 'hand')[0]!
    this.drawLantern(ctx, x - ax, y - 2 + ay, Math.sin(time * 1.9 + 1) * 1.2)
    ctx.save()
    ctx.translate(x - ax, y + ay + 10)
    this.motes.draw(ctx)
    ctx.restore()
  }

  private drawLantern(ctx: Ctx, x: number, y: number, sway: number) {
    const flicker = 0.78 + Math.sin(this.time * 7.3 + x) * 0.05 + Math.sin(this.time * 3.1) * 0.08
    this.art.draw(ctx, 'lantern', x + sway, y)
    drawGlow(ctx, x + sway, y + 12, 46, LAMP, flicker * 0.5)
    drawGlow(ctx, x + sway, y + 12, 16, LAMP, flicker * 0.7)
  }

  // The wind from the open sea takes one end
  private drawScarf(ctx: Ctx, x: number, y: number) {
    const { sheet, at: [sx, sy, width, height] } = this.art.info('scarf')
    const image = this.art.sheet(sheet)
    for (let column = 0; column < width; column += 2) {
      const loose = 1 - column / width
      const lift = Math.round(Math.sin(this.time * 5.2 + column * 0.24) * loose * 4 - loose * 5)
      ctx.drawImage(image, sx + column, sy, 2, height, Math.round(x) - width + column, Math.round(y) + lift, 2, height)
    }
  }
}
