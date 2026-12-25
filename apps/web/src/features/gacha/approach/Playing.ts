import type { NatureId, RingView, Touch } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import type { PlayOptions, SoundName } from '../../../audio/AudioManager'
import type { ActName } from '../../../life/acts'
import { clamp, type Spot } from '../../../stage/canvas'
import { drawShadow } from '../../../stage/glow'
import { Performer } from '../../../stage/performer'
import { viewFor, type View } from '../../../stage/view'
import type { Reach } from './closing'
import { answerOf, nearnessOf } from './natures'
import { RingBoard } from './RingBoard'
import { BEAT, BEATS, BREATH, Round, type Step } from './Round'

export const GLOW = 44
// From the ground up to the middle of the rings
export const CHEST = 34
const [NEAREST, FARTHEST] = [GLOW + 28, 132]
const EDGE = 6
// Pixels of the page for the hint and the marks
const FOOT = 96
// The last verdict is read before the page moves on
const TAIL = 520
// A page that slept has missed rings nobody could touch
const SLEPT = 700
const LONGEST_STEP = 0.1
// Two ticks lead up to every ring, so it can be played by ear
const LEAD = 280
const SCALE = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2]

export interface Handlers {
  onStep?: (step: Step, verdicts: Touch[]) => void
  onAgain?: () => void
  // The last ring is over, leaving changes nothing any more
  onSealed?: (touches: number[]) => void
  onDone: (touches: number[], verdicts: Touch[]) => void
}
export interface Snapshot {
  // 3, 2, 1, then null
  beat: number | null
  told: readonly Step[]
  // Begun once more, because the page was hidden
  again: boolean
}
interface Options {
  rings: readonly RingView[]
  nature: NatureId | null
  sprite?: string
  calm: () => boolean
}
interface Cue { at: number; name: SoundName; options: PlayOptions }

const cuesFor = (rings: readonly RingView[]): Cue[] => [
  ...Array.from({ length: BEATS }, (_, i): Cue => ({ at: i * BEAT - BREATH, name: 'tick', options: { pitch: 0.75, level: 0.8 } })),
  ...rings.flatMap(({ opens, meets, decoy }): Cue[] => (decoy
    ? [{ at: opens + 120, name: 'charmShake', options: { pitch: 0.6, level: 0.7 } }]
    : [2, 1].map((beats): Cue => ({ at: meets - beats * LEAD, name: 'tick', options: { pitch: beats === 2 ? 1 : 1.26, level: 0.6 } })))),
].sort((a, b) => a.at - b.at)

const BUZZES: Record<Touch, number[]> = { perfect: [22], good: [10], missed: [], startled: [18, 40, 30], ignored: [] }

// Runs one approach on a canvas: clock, rings, sounds and the answers of the guest
export class Playing {
  readonly round: Round
  private readonly board: RingBoard
  private readonly cues: Cue[]
  private readonly guest: Performer | null
  private ctx: CanvasRenderingContext2D | null = null
  private view: View = viewFor(1, 1)
  private spot: Spot = [0, 0]
  private reach: Reach = { glow: GLOW, far: FARTHEST }
  private handle = 0
  private last = 0
  private heard = 0
  private snapshot: Snapshot = { beat: BEATS, told: [], again: false }
  private handlers: Handlers | null = null
  private readonly listeners = new Set<() => void>()
  private streak = 0
  private near = 0
  private overAt = 0
  private done = false

  constructor(private readonly options: Options) {
    const { rings, sprite, nature } = options
    this.round = new Round(rings, (step) => this.tell(step))
    this.board = new RingBoard(rings)
    this.cues = cuesFor(rings)
    this.guest = sprite ? new Performer({ form: sprite, seed: sprite, nature }, { scene: { place: 'player' } }) : null
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  getSnapshot = () => this.snapshot
  answer(handlers: Handlers) {
    this.handlers = handlers
  }
  private publish(change: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...change }
    for (const listener of this.listeners) listener()
  }

  // Everything in pixels of the page, spot is the ground below the guest
  look(canvas: HTMLCanvasElement, [width, height]: Spot, spot: Spot | null) {
    this.view = viewFor(Math.max(1, width), Math.max(1, height), window.devicePixelRatio || 1)
    const { scale } = this.view
    Object.assign(canvas, { width: this.view.width, height: this.view.height })
    Object.assign(canvas.style, { width: `${this.view.width * scale}px`, height: `${this.view.height * scale}px` })
    this.ctx = canvas.getContext('2d')
    if (this.ctx) this.ctx.imageSmoothingEnabled = false
    this.spot = spot ? [Math.round(spot[0] / scale), Math.round(spot[1] / scale)] : [Math.round(this.view.width / 2), Math.round(this.view.height / 2) + CHEST]
    const [x, y] = this.middle
    this.reach = { glow: GLOW, far: clamp(Math.min(x, this.view.width - x, y, this.view.height - y - FOOT / scale) - EDGE, NEAREST, FARTHEST) }
    return { x: x * scale, y: y * scale, glow: GLOW * scale, scale }
  }
  private get middle(): Spot { return [this.spot[0], this.spot[1] - CHEST] }

  start() {
    this.begin()
    document.addEventListener('visibilitychange', this.turn)
    this.handle = requestAnimationFrame(this.frame)
  }
  stop() {
    cancelAnimationFrame(this.handle)
    document.removeEventListener('visibilitychange', this.turn)
  }

  private begin(again = false) {
    const now = performance.now()
    this.round.begin(now)
    this.board.clear()
    Object.assign(this, { last: now, heard: 0, streak: 0, near: 0, overAt: 0, done: false })
    this.publish({ beat: BEATS, told: [], again })
  }
  // Nobody can touch what nobody sees
  private again() {
    if (this.done || this.overAt) return
    this.begin(true)
    this.handlers?.onAgain?.()
  }
  private turn = () => { if (!document.hidden) this.again() }

  touch(moment: number) {
    if (!this.done) this.round.touch(moment)
  }

  private tell(step: Step) {
    const { verdict } = step
    const { nature, calm } = this.options
    this.board.end(step, this.round.timeAt(performance.now()), this.reach)
    this.streak = verdict === 'perfect' ? this.streak + 1 : verdict === 'ignored' ? this.streak : 0
    if (verdict === 'perfect') audio.play('ringPerfect', { pitch: SCALE[Math.min(SCALE.length, this.streak) - 1] })
    else if (verdict !== 'ignored') audio.play(({ good: 'ringGood', missed: 'ringMiss', startled: 'ringStartle' } as const)[verdict])
    if (!calm() && BUZZES[verdict].length) navigator.vibrate?.(BUZZES[verdict])
    this.guest?.living.perform(...(answerOf(nature, verdict) as ActName[]))
    this.publish({ told: this.round.told })
    this.handlers?.onStep?.(step, this.verdicts)
  }
  private get verdicts() { return this.round.told.map(({ verdict }) => verdict) }

  private frame = () => {
    this.handle = requestAnimationFrame(this.frame)
    const now = performance.now()
    const passed = now - this.last
    this.last = now
    if (passed > SLEPT) this.again()
    this.round.tick(now)
    const t = this.round.timeAt(now)
    this.count(t)
    for (; this.heard < this.cues.length && this.cues[this.heard]!.at <= t; this.heard++) audio.play(this.cues[this.heard]!.name, this.cues[this.heard]!.options)
    this.paint(t, Math.min(LONGEST_STEP, passed / 1000))
    this.finish(now)
  }

  private count(t: number) {
    const beat = t < 0 ? Math.ceil(-t / BEAT) : null
    if (beat !== this.snapshot.beat) this.publish({ beat })
  }

  private finish(now: number) {
    if (!this.round.over || this.done) return
    const { touches, verdicts } = this.round.result
    if (!this.overAt) {
      this.overAt = now
      this.handlers?.onSealed?.(touches)
    }
    if (now - this.overAt < TAIL) return
    this.done = true
    this.handlers?.onDone(touches, verdicts)
  }

  private paint(t: number, dt: number) {
    const { ctx, view, reach, options } = this
    if (!ctx) return
    const calm = options.calm()
    const [x, y] = this.middle
    ctx.clearRect(0, 0, view.width, view.height)
    this.drawGuest(ctx, dt, calm)
    this.board.step(dt)
    this.board.draw(ctx, t, this.round.told.length, { x, y, reach, calm })
  }

  private drawGuest(ctx: CanvasRenderingContext2D, dt: number, calm: boolean) {
    if (!this.guest) return
    const [x, y] = this.spot
    this.near += (nearnessOf(this.verdicts, this.options.rings.length) - this.near) * Math.min(1, dt * 5)
    const at = x + 9 - Math.round(this.near * 14)
    if (calm) this.guest.settle()
    else this.guest.step(dt)
    drawShadow(ctx, at + 2, y - 2, 28, 5, '#0a1a28', 0.4)
    this.guest.draw(ctx, at, y)
  }
}
