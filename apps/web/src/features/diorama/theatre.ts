import { prefersReducedMotion } from '../../lib/motion'
import type { SpritePose } from '../../ui/CreatureSprite'
import { loadPicture, type Ctx } from './canvas'
import { FOOT, frameOf, type Frame } from './frame'
import { loadKin, type Kin } from './kin'
import { drawLife } from './life'
import { drawLamps } from './light'
import { drawHearts } from './marks'
import { PLACES, type DioramaPlace } from './places'
import { REACTION, stanceAt } from './stance'
import { drawPlane, drawWater, toView, type View } from './view'

const STEP = 1000 / 20
// Seconds into the show at which everything is on stage
const STILL = 41.2
const NEVER = 1e6

export interface Cast { sprite: string | null; back: boolean; pose: SpritePose; unknown: boolean }

const placeArt = (place: DioramaPlace) => `/diorama/${place}.png`

export class Theatre {
  private readonly ctx: Ctx
  private frame: Frame | null = null
  private painting: HTMLImageElement | null = null
  private kin: Kin | null = null
  private cast: Cast = { sprite: null, back: false, pose: 'idle', unknown: false }
  private touched = NEVER
  private gaze = 0
  private wish = 0
  private timer = 0
  private last = 0
  private time = STILL
  private seen = true
  private gone = false

  constructor(private readonly canvas: HTMLCanvasElement, private readonly place: DioramaPlace, private readonly onReady: () => void) {
    this.ctx = canvas.getContext('2d')!
    void loadPicture(placeArt(place)).then((painting) => {
      this.painting = painting
      this.draw()
      if (!this.gone) this.onReady()
    }).catch(() => undefined)
  }

  resize(width: number, height: number, focus: 'kin' | 'view') {
    if (!width || !height) return
    const ratio = window.devicePixelRatio || 1
    const frame = frameOf({ width, height }, ratio, focus)
    this.frame = frame
    Object.assign(this.canvas, { width: frame.width, height: frame.height })
    Object.assign(this.canvas.style, { width: `${frame.width * frame.scale}px`, height: `${frame.height * frame.scale}px` })
    this.ctx.imageSmoothingEnabled = false
    this.draw()
  }

  show(cast: Cast) {
    const same = cast.sprite === this.cast.sprite && cast.unknown === this.cast.unknown
    this.cast = cast
    if (same && this.kin) return this.draw()
    this.kin = null
    if (!cast.sprite) return this.draw()
    void loadKin(cast.sprite, this.place, cast.unknown).then((kin) => {
      if (this.cast.sprite !== cast.sprite || this.cast.unknown !== cast.unknown) return
      this.kin = kin
      this.draw()
    }).catch(() => undefined)
  }

  touch() {
    this.touched = 0
    if (!prefersReducedMotion()) return this.play()
    // One glad picture instead of a leap
    this.touched = 0.8
    this.draw()
    window.setTimeout(() => { this.touched = NEVER; this.draw() }, 900)
  }

  look(gaze: number) {
    this.wish = gaze
  }

  setSeen(seen: boolean) {
    this.seen = seen
    if (seen) this.play()
    else this.pause()
  }

  play = () => {
    if (this.timer || !this.seen || this.gone || document.hidden || prefersReducedMotion()) return
    this.last = performance.now()
    this.timer = requestAnimationFrame(this.tick)
  }

  pause = () => {
    cancelAnimationFrame(this.timer)
    this.timer = 0
  }

  close() {
    this.gone = true
    this.pause()
  }

  private tick = (now: number) => {
    this.timer = requestAnimationFrame(this.tick)
    const passed = now - this.last
    if (passed < STEP - 2) return
    this.last = now
    const seconds = Math.min(0.2, passed / 1000)
    this.time += seconds
    if (this.touched < NEVER) this.touched += seconds
    this.gaze += (this.wish - this.gaze) * 0.16
    this.draw()
  }

  private draw() {
    const { ctx, frame, painting, time } = this
    if (!frame || !painting || this.gone) return
    const look = PLACES[this.place]
    const view: View = { ...frame, gaze: this.gaze }
    const lamps = look.lamps ?? []
    ctx.clearRect(0, 0, frame.width, frame.height)
    drawPlane(ctx, painting, view, 'back')
    if (look.water) drawWater(ctx, painting, view, look.water, time)
    drawLamps(ctx, view, lamps, 'back', time)
    drawPlane(ctx, painting, view, 'mid')
    drawLamps(ctx, view, lamps, 'mid', time)
    drawPlane(ctx, painting, view, 'ground')
    drawLife(ctx, look.life, view, time, false)
    this.drawKin(view)
    drawPlane(ctx, painting, view, 'front')
    drawLamps(ctx, view, lamps, 'front', time)
    drawPlane(ctx, painting, view, 'light')
    drawLife(ctx, look.life, view, time, true)
  }

  private drawKin(view: View) {
    const { ctx, kin, cast, time, touched } = this
    if (!kin) return
    const [x, y] = toView(view, 'ground', FOOT.x, FOOT.y)
    kin.draw(ctx, x, y, stanceAt(cast.unknown ? 0.5 : time, cast.pose, cast.back, touched))
    if (touched < REACTION + 1) drawHearts(ctx, x, y, touched)
  }
}
