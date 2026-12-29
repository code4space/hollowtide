import type { ApproachView, Charm, Element, Press, RingView, Touch } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import type { PlayOptions, SoundName, Voice } from '../../../audio/AudioManager'
import { clamp, type Ctx } from '../../../stage/canvas'
import type { Reach } from './closing'
import { Drill, type DrillKind, type Say, type Task } from './Drill'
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
// A second tap right after the first is no touch of its own
const BOUNCES = 380

export interface Handlers {
  onStep?: (step: Step, verdicts: Touch[]) => void
  onAgain?: () => void
  // The last ring is over, leaving changes nothing any more
  onSealed?: (touches: Press[]) => void
  onDone: (touches: Press[], verdicts: Touch[]) => void
  // The lesson was played through, or not needed
  onDrilled?: (kind: DrillKind) => void
}
export interface Lesson { kind: DrillKind; task: Task; done: number; say: Say; answer: Step | null; ring: RingView }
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
  // Touches far from any ring. They cost nothing, but they are heard
  strays: number
  drill: Lesson | null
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

const lessonOf = ({ kind, task, done, say, answer, ring }: Drill): Lesson => ({ kind, task, done, say, answer, ring })
const ticksFor = ({ meets }: Pick<RingView, 'meets'>): Cue[] => [2, 1].map((beats) => ({ at: meets - beats * LEAD, name: 'tick', options: { pitch: beats === 2 ? 1 : 1.26, level: 0.6 } }))
const cuesOf = (ring: RingView): Cue[] => (ring.decoy ? [{ at: ring.opens + 120, name: 'charmShake', options: { pitch: 0.6, level: 0.7 } }] : ticksFor(ring))
const cuesFor = (rings: readonly RingView[], breath: ApproachView['breath']): Cue[] => [
  ...Array.from({ length: BEATS }, (_, i): Cue => ({ at: i * BEAT - BREATH, name: 'tick', options: { pitch: 0.75, level: 0.8 } })),
  ...(breath ? [{ at: breath.from + 150, name: 'versePause', options: {} } satisfies Cue] : []),
  ...rings.flatMap(cuesOf),
].sort((a, b) => a.at - b.at)

const BUZZES: Record<Touch, number[]> = { perfect: [24], good: [10], missed: [], startled: [18, 40, 30], ignored: [] }
const SOUNDS: Record<Exclude<Touch, 'missed'>, SoundName> = { perfect: 'ringPerfect', good: 'ringGood', startled: 'ringStartle', ignored: 'ringPatient' }
// The ear learns which side it was
const soundOf = ({ verdict, off }: Step): SoundName => (verdict === 'missed' ? (off !== null && off < 0 ? 'ringEarly' : 'ringLate') : SOUNDS[verdict])

// One approach: its clock, its sounds and its rings. Whoever has the canvas asks it to paint
export class Playing {
  readonly round: Round
  readonly feel = new Feel()
  private readonly board: RingBoard
  private readonly cues: Cue[]
  private readonly honest: number
  private drill: Drill | null
  private drillBoard: RingBoard | null
  private taught: RingView | null = null
  private look: Look = { x: 0, y: 0, reach: { glow: 44, far: 110 }, calm: false, time: 0 }
  private handle = 0
  private last = 0
  private heard = 0
  private snapshot: Snapshot = { beat: BEATS, told: [], again: false, held: false, breathing: false, mended: null, tuned: false, strays: 0, drill: null }
  private handlers: Handlers | null = null
  private readonly listeners = new Set<() => void>()
  private scheduled: Voice[] = []
  private humming: Voice | null = null
  private streak = 0
  private overAt = 0
  private answeredAt = 0
  private done = false
  private running = false

  constructor(private readonly options: Options) {
    const { rings, elements, breath = null, drill = null } = options
    this.round = new Round(rings, (step) => this.tell(step), (held) => this.take(held))
    this.board = new RingBoard(rings, elements, breath?.until)
    this.cues = cuesFor(rings, breath)
    this.honest = rings.filter(({ decoy }) => !decoy).length
    this.drill = drill && new Drill(drill)
    this.drillBoard = null
    if (!this.drill) return
    this.bring(this.drill.ring)
    this.snapshot = { ...this.snapshot, beat: null, drill: lessonOf(this.drill) }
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
  private bring(ring: RingView) {
    this.taught = ring
    this.drillBoard = new RingBoard([ring], this.options.elements)
    this.drillBoard.finish = this.board.finish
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
    this.publish({ beat: BEATS, told: [], again, held: false, breathing: false, mended: null, tuned: false, strays: 0, drill: null })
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
    if (this.drill) return this.tryOut((drill) => drill.press(this.drillTime(moment), helped))
    if (!this.done && !this.round.touch(moment, helped)) this.stray(moment)
  }
  release(moment: number) {
    if (this.drill?.held) return this.tryOut((drill) => drill.release(this.drillTime(moment)))
    if (!this.drill) this.round.release(moment)
  }
  // Whoever knows all this goes straight to the rings that count
  skip() {
    if (!this.drill) return
    this.handlers?.onDrilled?.(this.drill.kind)
    this.drill = null
    this.begin()
  }

  private stray(moment: number) {
    const { round } = this
    if (round.timeAt(moment) < 0 || round.held || round.over || moment - this.answeredAt < BOUNCES) return
    audio.play('tick', { pitch: 0.6, level: 0.5 })
    this.publish({ strays: this.snapshot.strays + 1 })
  }

  // The clock of the lesson stands between two frames
  private drillTime(moment: number) {
    return this.drill!.t + clamp(moment - this.last, -60, 60)
  }
  private tryOut(act: (drill: Drill) => void) {
    const drill = this.drill!
    const before = drill.answer
    act(drill)
    if (drill.held) this.hum(1)
    this.follow(drill, before)
  }
  // Whatever the lesson has just decided is seen and heard
  private follow(drill: Drill, before: Step | null) {
    const { answer } = drill
    if (answer && answer !== before) {
      const { calm } = this.options
      this.unhum()
      this.drillBoard!.end(answer, drill.t, { ...this.look, calm: calm() })
      this.sing(answer)
      if (!calm()) this.feel.hit(answer.verdict)
    }
    const { drill: shown } = this.snapshot
    if (shown?.say !== drill.say || shown.answer !== answer || shown.done !== drill.done) this.publish({ drill: lessonOf(drill), held: drill.held })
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
    this.answeredAt = performance.now()
    this.unhum()
    this.board.end(step, this.round.timeAt(performance.now()), { ...this.look, calm: calm() })
    this.streak = verdict === 'perfect' ? this.streak + 1 : verdict === 'ignored' ? this.streak : 0
    this.sing(step)
    if (!calm()) this.feel.hit(verdict)
    if (!calm() && BUZZES[verdict].length) navigator.vibrate?.(BUZZES[verdict])
    const mended = mendedOf(this.verdicts, charm)
    const tuned = mended !== null && this.snapshot.mended === null
    if (tuned) audio.play('ringMend', { delay: 160 })
    this.publish({ told: this.round.told, held: false, mended, tuned })
    this.handlers?.onStep?.(step, this.verdicts)
  }
  private sing(step: Step) {
    const { verdict } = step
    // Good sounds the same step of the tune, only plainer
    const steps = Math.max(1, this.streak)
    audio.play(soundOf(step), verdict === 'perfect' ? { pitch: noteOf(steps, this.honest) } : {})
    if (!this.drill && verdict === 'perfect' && isWhole(this.streak, this.honest)) audio.play('ringWhole', { delay: 130 })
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
    const { t: before, answer } = drill
    drill.step(Math.min(passed, 100))
    if (drill.over) return this.skip()
    if (drill.ring !== this.taught) this.bring(drill.ring)
    if (!drill.answer) for (const { at, name, options } of cuesOf(drill.ring)) if (before < at && drill.t >= at) audio.play(name, options)
    this.follow(drill, answer)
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
    this.drillBoard!.over(ctx, this.time, drill.answer ? 1 : 0, held, this.look)
  }
}
