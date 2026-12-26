import { prefersReducedMotion } from '../../lib/motion'
import { speak } from '../../life/calls'
import { Living } from '../../life/living'
import type { Reactions } from '../../life/reactions'
import { Signs } from '../../life/signs'
import { STAGED, type StagedPose } from '../../life/staged'
import type { Who } from '../../life/who'
import { AT_REST } from '../../life/body'
import { loadPicture, type Ctx } from './canvas'
import { FOOT, frameOf, type Frame } from './frame'
import { loadKin, type Kin } from './kin'
import { drawLife } from './life'
import { drawLamps } from './light'
import { PLACES, type DioramaPlace } from './places'
import { drawPlane, drawWater, toView, type View } from './view'

const STEP = 1000 / 30
// The place stands still, the friend still breathes
const CALM_STEP = 1000 / 10
// Seconds into the show at which everything is on stage
const STILL = 41.2
const HEAD_ROOM = 18

export interface Cast { sprite: string | null; back: boolean; pose: StagedPose; unknown: boolean; who: Who }
const NOBODY: Cast = { sprite: null, back: false, pose: 'idle', unknown: false, who: {} }
const dressOf = ({ who: { look } }: Cast) => ({ skin: look?.skin ?? false, accessory: look?.accessory ?? false })
const sameBody = (a: Cast, b: Cast) => a.sprite === b.sprite && a.unknown === b.unknown && dressOf(a).skin === dressOf(b).skin && dressOf(a).accessory === dressOf(b).accessory

const placeArt = (place: DioramaPlace) => `/diorama/${place}.png`

export class Theatre {
  private readonly ctx: Ctx
  private frame: Frame | null = null
  private painting: HTMLImageElement | null = null
  private kin: Kin | null = null
  private cast = NOBODY
  private living: Living | null = null
  private readonly signs = new Signs()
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
    if (!width || !height) return null
    const ratio = window.devicePixelRatio || 1
    const frame = frameOf({ width, height }, ratio, focus)
    this.frame = frame
    Object.assign(this.canvas, { width: frame.width, height: frame.height })
    Object.assign(this.canvas.style, { width: `${frame.width * frame.scale}px`, height: `${frame.height * frame.scale}px` })
    this.ctx.imageSmoothingEnabled = false
    this.draw()
    return frame
  }

  show(cast: Cast) {
    const same = sameBody(cast, this.cast)
    if (cast.sprite !== this.cast.sprite || cast.who.seed !== this.cast.who.seed) this.living = null
    this.cast = cast
    this.pose()
    if (same && this.kin) return this.draw()
    this.kin = null
    if (!cast.sprite) return this.draw()
    void loadKin(cast.sprite, this.place, cast.unknown, dressOf(cast)).then((kin) => {
      if (!sameBody(this.cast, cast)) return
      this.kin = kin
      this.draw()
    }).catch(() => undefined)
  }

  private pose() {
    const { sprite, unknown, who, back, pose } = this.cast
    if (!sprite || unknown) return
    this.living ??= new Living({ form: sprite, ...who }, {
      onCall: (call) => speak({ form: this.cast.sprite!, call, pan: 0, own: this.cast.who.look?.voice ?? false }),
      onSign: (sign, { shown, height }) => this.signs.add(sign, shown.dx, -height - shown.lift - 4),
    })
    this.living.be(who)
    this.living.face(back ? 1 : -1, back)
    this.living.hold(STAGED[pose], true)
  }

  react(kind: Reactions) {
    this.living?.react(kind)
    this.play()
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
    if (this.timer || !this.seen || this.gone || document.hidden) return
    this.last = performance.now()
    this.timer = requestAnimationFrame(this.tick)
  }

  pause = () => {
    cancelAnimationFrame(this.timer)
    this.timer = 0
  }

  close() {
    this.gone = true
    this.living = null
    this.pause()
  }

  private tick = (now: number) => {
    this.timer = requestAnimationFrame(this.tick)
    const passed = now - this.last
    const calm = prefersReducedMotion()
    if (passed < (calm ? CALM_STEP : STEP) - 2) return
    this.last = now
    const seconds = Math.min(0.2, passed / 1000)
    if (!calm) this.time += seconds
    if (this.living) {
      this.living.calm = calm
      this.living.step(seconds)
    }
    this.signs.step(seconds)
    if (!calm) this.gaze += (this.wish - this.gaze) * 0.11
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
    const { ctx, kin, cast, living } = this
    if (!kin) return
    const [x, y] = toView(view, 'ground', FOOT.x, FOOT.y)
    kin.draw(ctx, x, y, living?.shown ?? { ...AT_REST, back: cast.back })
    ctx.save()
    ctx.translate(Math.round(x), Math.max(HEAD_ROOM, Math.round(y)))
    this.signs.draw(ctx)
    ctx.restore()
  }
}
