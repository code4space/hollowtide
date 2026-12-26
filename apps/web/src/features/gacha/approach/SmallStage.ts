import type { NatureId, Touch } from '@hollowtide/contracts'
import type { ActName } from '../../../life/acts'
import { clamp, type Spot } from '../../../stage/canvas'
import { drawShadow } from '../../../stage/glow'
import { Performer } from '../../../stage/performer'
import { viewFor, type View } from '../../../stage/view'
import { answerOf, nearnessOf } from './natures'
import type { Playing } from './Playing'
import { CLOSER, reachOf, type RingStage, type Seen } from './ringStage'

const FAR = { least: 34, most: 118 }
// Pixels of the page for the words above, the hint and the marks below
const ROOM = { words: 104, foot: 96 }
const RIM = 16
// Where approach.css puts the words beside the light
const standsBeside = (width: number, height: number) => width > height && width >= 560 && height < 680
const LONGEST_STEP = 0.1
// Reduced motion shows a quiet picture now and then
const STILL = 0.16

// A canvas of its own, for a page without a scene
export class SmallStage implements RingStage {
  private readonly guest: Performer | null
  private ctx: CanvasRenderingContext2D | null = null
  private view: View = viewFor(1, 1)
  // What stands above and below the light
  private room = { words: 0, foot: 0 }
  private rings: Playing | null = null
  private handle = 0
  private last = 0
  private near = 0
  private rested = 0
  private verdicts: readonly Touch[] = []

  constructor(sprite: string | undefined, private readonly nature: NatureId | null, private readonly calm: () => boolean) {
    this.guest = sprite ? new Performer({ form: sprite, seed: sprite, nature }, { scene: { place: 'player' } }) : null
  }

  attend(rings: Playing | null) {
    this.rings = rings
    cancelAnimationFrame(this.handle)
    this.last = performance.now()
    if (rings) this.handle = requestAnimationFrame(this.frame)
  }
  heed(verdicts: readonly Touch[]) {
    if (verdicts.length > this.verdicts.length) this.guest?.living.perform(...(answerOf(this.nature, verdicts.at(-1)!) as ActName[]))
    this.verdicts = verdicts
  }

  look(canvas: HTMLCanvasElement, [width, height]: Spot): Seen {
    const density = window.devicePixelRatio || 1
    const plain = viewFor(Math.max(1, width), Math.max(1, height), density)
    this.room = standsBeside(width, height) ? { words: 0, foot: 0 } : ROOM
    const fits = (height - this.room.words - this.room.foot - RIM) / (2 * this.reach.glow)
    const scale = Math.max(1, Math.min(Math.round(plain.scale * density * CLOSER), Math.floor(fits * density))) / density
    this.view = { ...plain, scale, width: Math.ceil(width / scale) || 1, height: Math.ceil(height / scale) || 1 }
    Object.assign(canvas, { width: this.view.width, height: this.view.height })
    Object.assign(canvas.style, { width: `${this.view.width * scale}px`, height: `${this.view.height * scale}px` })
    this.ctx = canvas.getContext('2d')
    if (this.ctx) this.ctx.imageSmoothingEnabled = false
    const { x, y, glow } = this.place
    return { x: x * scale, y: y * scale, glow: glow * scale }
  }

  private get reach() { return reachOf(this.guest?.art ?? null) }
  private get place() {
    const { view: { width, height, scale }, reach: { glow, chest }, room: { words, foot } } = this
    const [x, y] = [Math.round(width / 2), Math.round((height + (words - foot) / scale) / 2)]
    const far = clamp(Math.min(x, y) - 6, glow + FAR.least, FAR.most)
    return { x, y, glow, far, floor: y + chest }
  }

  private frame = () => {
    this.handle = requestAnimationFrame(this.frame)
    const now = performance.now()
    const passed = Math.min(LONGEST_STEP, (now - this.last) / 1000)
    this.last = now
    if (this.rings) this.paint(this.rings, passed)
  }

  private paint(rings: Playing, passed: number) {
    const { ctx, view, place } = this
    const dt = rings.step(passed)
    if (!ctx) return
    ctx.clearRect(0, 0, view.width, view.height)
    rings.under(ctx, place)
    this.drawGuest(ctx, dt, place.x, place.floor, rings.round.rings.length)
    rings.over(ctx)
  }

  private drawGuest(ctx: CanvasRenderingContext2D, dt: number, x: number, floor: number, count: number) {
    if (!this.guest) return
    this.near += (nearnessOf(this.verdicts, count) - this.near) * Math.min(1, dt * 5)
    const at = x + 6 - Math.round(this.near * 10)
    this.rested += dt
    if (!this.calm()) this.guest.step(dt)
    else if (this.rested > STILL) {
      this.rested = 0
      this.guest.settle()
    }
    drawShadow(ctx, at + 2, floor - 2, 28, 5, '#0a1a28', 0.4)
    this.guest.draw(ctx, at, floor)
  }
}
