import type { ApproachView, Charm, Element, Press, RingView, Touch } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import type { PlayOptions, SoundName, Voice } from '../../../audio/AudioManager'
import { clamp, type Ctx } from '../../../stage/canvas'
import type { Reach } from './closing'
import { Drill, type DrillKind, type Say } from './Drill'
import { Feel } from './Feel'
import { mendedOf } from './judge'
import type { Adorn } from './materials'
import { RingBoard, type Look } from './RingBoard'
import { BEAT, BEATS, BREATH, Round, type Held, type Step } from './Round'
import { isWhole, noteOf } from './tune'

// The last verdict is read before the page moves on
const TAIL = 560
// A page that slept has missed rings nobody could touch
const SLEPT = 700
// Two ticks lead up to every ring, so it can be played by ear
const LEAD = 280
// Sounds are handed over this early, to be heard on the moment
const AHEAD = 140
const FADES = 1.6

export interface Handlers {
  onStep?: (step: Step, verdicts: Touch[]) => void
  onAgain?: () => void
  // The last ring is over, leaving changes nothing any more
  onSealed?: (touches: Press[]) => void
  onDone: (touches: Press[], verdicts: Touch[]) => void
  // The demonstration was understood
  onDrilled?: (kind: DrillKind) => void
}
export interface Snapshot {
  // 3, 2, 1, then null
  beat: number | null
  told: readonly Step[]
  // Begun once more, because the page was hidden
  again: boolean
  // A long ring is in the hand
  held: boolean
  // Between two verses
  breathing: boolean
  // The missed ring that a run of Perfects has made up for
  mended: number | null
  // It did so just now
  tuned: boolean
  drill: { kind: DrillKind; say: Say } | null
}
export interface Options {
  rings: readonly RingView[]
  elements: readonly Element[]
  breath?: ApproachView['breath']
  // Some bait forgives a miss by itself
  charm?: Charm
  drill?: DrillKind | null
  calm: () => boolean
}
// The middle of the guest, and how far the rings reach
export interface Place extends Reach { x: number; y: number }
interface Cue { at: number; name: SoundName; options: PlayOptions }

const ticksFor = ({ meets }: Pick<RingView, 'meets'>): Cue[] => [2, 1].map((beats) => ({ at: meets - beats * LEAD, name: 'tick', options: { pitch: beats === 2 ? 1 : 1.26, level: 0.6 } }))
const cuesFor = (rings: readonly RingView[], breath: ApproachView['breath']): Cue[] => [
  ...Array.from({ length: BEATS }, (_, i): Cue => ({ at: i * BEAT - BREATH, name: 'tick', options: { pitch: 0.75, level: 0.8 } })),
  ...(breath ? [{ at: breath.from + 150, name: 'versePause', options: {} } satisfies Cue] : []),
  ...rings.flatMap((ring): Cue[] => (ring.decoy ? [{ at: ring.opens + 120, name: 'charmShake', options: { pitch: 0.6, level: 0.7 } }] : ticksFor(ring))),
].sort((a, b) => a.at - b.at)

const BUZZES: Record<Touch, number[]> = { perfect: [24], good: [10], missed: [], startled: [18, 40, 30], ignored: [] }
const SOUNDS: Partial<Record<Touch, SoundName>> = { perfect: 'ringPerfect', good: 'ringGood', missed: 'ringMiss', startled: 'ringStartle' }

// One approach: its clock, its sounds and its rings. Whoever has the canvas asks it to paint
export class Playing {
  readonly round: Round
  readonly feel = new Feel()
  private readonly board: RingBoard
  private readonly cues: Cue[]
  private readonly honest: number
  private drill: Drill | null
  private readonly drillBoard: RingBoard | null
  private look: Look = { x: 0, y: 0, reach: { glow: 44, far: 110 }, calm: false, time: 0 }
  private handle = 0
  private last = 0
  private heard = 0
  private snapshot: Snapshot = { beat: BEATS, told: [], again: false, held: false, breathing: false, mended: null, tuned: false, drill: null }
  private handlers: Handlers | null = null
  private readonly listeners = new Set<() => void>()
  private scheduled: Voice[] = []
  private humming: Voice | null = null
  private streak = 0
  private overAt = 0
  private done = false
  private running = false

  constructor(private readonly options: Options) {
    const { rings, elements, breath = null, drill = null } = options
    this.round = new Round(rings, (step) => this.tell(step), (held) => this.take(held))
    this.board = new RingBoard(rings, elements, breath?.until)
    this.cues = cuesFor(rings, breath)
    this.honest = rings.filter(({ decoy }) => !decoy).length
    this.drill = drill && new Drill(drill)
    this.drillBoard = this.drill && new RingBoard([this.drill.ring], elements)
    if (this.drill) this.snapshot = { ...this.snapshot, beat: null, drill: { kind: this.drill.kind, say: 'watch' } }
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

  // Made of what the place is made of
  wear(finish: Adorn) {
    this.board.finish = finish
    if (this.drillBoard) this.drillBoard.finish = finish
  }

  start() {
    this.running = true
    this.last = performance.now()
    if (!this.drill) this.begin()
    document.addEventListener('visibilitychange', this.turn)
    this.handle = requestAnimationFrame(this.frame)
  }
  stop() {
    this.running = false
    cancelAnimationFrame(this.handle)
    document.removeEventListener('visibilitychange', this.turn)
    this.quiet()
  }
  private quiet() {
    for (const voice of this.scheduled) voice.stop(0.02)
    this.scheduled = []
    this.humming?.stop(0.05)
    this.humming = null
  }

  private begin(again = false) {
    const now = performance.now()
    this.quiet()
    this.round.begin(now)
    this.board.clear()
    this.feel.clear()
    Object.assign(this, { last: now, heard: 0, streak: 0, overAt: 0, done: false })
    this.publish({ beat: BEATS, told: [], again, held: false, breathing: false, mended: null, tuned: false, drill: null })
  }
  // Nobody can touch what nobody sees
  private again() {
    if (this.done || this.overAt || this.drill) return
    this.begin(true)
    this.handlers?.onAgain?.()
  }
  private turn = () => { if (!document.hidden) this.again() }

  // Helped is whoever can only click, and never hold
  touch(moment: number, helped = false) {
    if (this.drill) return this.tryOut(this.drill.press(helped))
    if (!this.done) this.round.touch(moment, helped)
  }
  release(moment: number) {
    if (this.drill) return this.tryOut(this.drill.release())
    this.round.release(moment)
  }

  private tryOut(met: boolean) {
    const { drill } = this
    if (!drill) return
    if (drill.held && met) this.hum(1)
    else this.unhum()
    if (drill.say === 'well' && this.snapshot.drill?.say !== 'well') {
      this.drillBoard!.end({ ring: 0, verdict: 'perfect', off: 0 }, this.time, this.look)
      this.feel.hit('perfect')
      audio.play('ringPerfect', { pitch: noteOf(1, 1) })
      this.handlers?.onDrilled?.(drill.kind)
    }
    this.sayDrill()
  }
  private sayDrill() {
    const { drill, snapshot } = this
    if (drill && snapshot.drill?.say !== drill.say) this.publish({ drill: { kind: drill.kind, say: drill.say } })
  }

  private hum(pitch: number, level = 1) {
    this.unhum()
    this.humming = audio.play('ringHold', { pitch, level })
  }
  private unhum() {
    this.humming?.stop(0.1)
    this.humming = null
  }
  private take({ beginning }: Held) {
    // The note that is still to be earned
    this.hum(noteOf(this.streak + 1, this.honest), beginning === 'perfect' ? 1 : 0.6)
    this.feel.hit('good')
    if (!this.options.calm()) navigator.vibrate?.(12)
    this.publish({ held: true })
  }

  private tell(step: Step) {
    const { verdict } = step
    const { calm, charm = 'reed' } = this.options
    this.unhum()
    this.board.end(step, this.round.timeAt(performance.now()), { ...this.look, calm: calm() })
    this.streak = verdict === 'perfect' ? this.streak + 1 : verdict === 'ignored' ? this.streak : 0
    this.sing(verdict)
    if (!calm()) this.feel.hit(verdict)
    if (!calm() && BUZZES[verdict].length) navigator.vibrate?.(BUZZES[verdict])
    const mended = mendedOf(this.verdicts, charm)
    const tuned = mended !== null && this.snapshot.mended === null
    if (tuned) audio.play('ringMend', { delay: 160 })
    this.publish({ told: this.round.told, held: false, mended, tuned })
    this.handlers?.onStep?.(step, this.verdicts)
  }
  private sing(verdict: Touch) {
    const name = SOUNDS[verdict]
    if (!name) return
    // Good sounds the same step of the tune, only plainer
    const steps = verdict === 'perfect' ? this.streak : 1
    audio.play(name, verdict === 'perfect' ? { pitch: noteOf(steps, this.honest) } : {})
    if (verdict === 'perfect' && isWhole(this.streak, this.honest)) audio.play('ringWhole', { delay: 130 })
  }
  private get verdicts() { return this.round.told.map(({ verdict }) => verdict) }

  private frame = () => {
    if (!this.running) return
    this.handle = requestAnimationFrame(this.frame)
    const now = performance.now()
    const passed = now - this.last
    this.last = now
    if (this.drill) return this.practise(this.drill, passed)
    if (passed > SLEPT) this.again()
    this.round.tick(now)
    const t = this.round.timeAt(now)
    this.count(t)
    this.cue(t)
    this.finish(now)
  }

  private practise(drill: Drill, passed: number) {
    const before = drill.t
    drill.step(Math.min(passed, 100))
    if (drill.over) {
      this.drill = null
      return this.begin()
    }
    for (const { at, name, options } of ticksFor(drill.ring)) if (before < at && drill.t >= at) audio.play(name, options)
    this.sayDrill()
  }

  private cue(t: number) {
    const late = audio.latency
    for (; this.heard < this.cues.length && this.cues[this.heard]!.at - late - AHEAD <= t; this.heard++) {
      const { at, name, options } = this.cues[this.heard]!
      this.scheduled.push(audio.play(name, { ...options, delay: Math.max(0, at - late - t) }))
    }
    if (this.scheduled.length > 8) this.scheduled = this.scheduled.slice(-4)
  }

  private count(t: number) {
    const beat = t < 0 ? Math.ceil(-t / BEAT) : null
    const { breath } = this.options
    const breathing = Boolean(breath && t > breath.from && t < breath.until)
    if (beat !== this.snapshot.beat || breathing !== this.snapshot.breathing) this.publish({ beat, breathing })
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

  // Milliseconds on the clock that is painted
  private get time() { return (this.drill ? this.drill.t : this.round.timeAt(performance.now())) - this.feel.lag }
  // The second verse shows the other side of the guest
  get verse(): 0 | 1 { return this.options.breath && !this.drill && this.time >= this.options.breath.from ? 1 : 0 }
  // How much of the breath is over
  get pause(): number | null {
    const { breath } = this.options
    if (!breath || !this.snapshot.breathing) return null
    return clamp((this.time - breath.from) / (breath.until - breath.from))
  }

  // Seconds that pass for the scene around it
  step(dt: number): number {
    const passed = this.feel.step(dt)
    this.look.time += passed
    this.active.step(passed)
    return passed
  }
  private get active() { return this.drill ? this.drillBoard! : this.board }

  // The whole picture in two layers, one behind the guest and one before it
  under(ctx: Ctx, { x, y, glow, far }: Place) {
    this.look = { ...this.look, x, y, reach: { glow, far }, calm: this.options.calm() }
    const since = this.done || !this.running ? (performance.now() - this.overAt - TAIL) / 1000 : 0
    this.active.under(ctx, this.time, this.drill ? [] : this.round.told, { ...this.look, mended: this.snapshot.mended, fades: this.overAt ? clamp(1 - since / FADES) : 1 })
  }
  over(ctx: Ctx) {
    const { drill } = this
    if (!drill) return this.board.over(ctx, this.time, this.round.told.length, this.round.held, this.look)
    const held: Held | null = drill.held ? { ring: 0, began: drill.ring.meets, beginning: 'perfect', helped: false } : null
    this.drillBoard!.over(ctx, this.time, drill.say === 'well' ? 1 : 0, held, this.look)
  }
}
