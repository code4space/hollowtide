import type { RingView } from '@hollowtide/contracts'
import { beginningOn, closesAt, endingOn, endOf } from './judge'
import type { Step } from './Round'
import { zoneAt } from './zones'

// One thing to do in each of them
export type Task = 'perfect' | 'good' | 'wait' | 'thorns' | 'hold'
// Before the first rings, before the first long one, and all of it for practice
export type DrillKind = 'touch' | 'hold' | 'whole'
export const TASKS: Record<DrillKind, readonly Task[]> = {
  touch: ['perfect', 'good', 'wait', 'thorns'],
  hold: ['hold'],
  whole: ['perfect', 'good', 'wait', 'thorns', 'hold'],
}
export type Say = 'watch' | 'still' | 'now' | 'holding' | 'letGo' | 'again' | 'well'

const TRAVEL = 2600
const HOLD = 1100
const WINDOW = { perfect: 150, good: 420 }
// Every try makes the gold a little wider
const KINDER = { each: 1.18, most: 1.7 }
// The purple moment lasts, so there is something to resist. The two ticks come after it
const DAWDLE = { until: 620, lasts: 1500 }
// Long enough to read one line and look at one picture
const ANSWERED = 1900
const PRAISED = 1100
// The finger of the last touch may still bounce
const SETTLES = 350

// Slow rings that count for nothing, one task after the other
export class Drill {
  ring: RingView
  say: Say = 'watch'
  t = 0
  held = false
  // What became of the ring, until it comes again
  answer: Step | null = null
  private began = 0
  private at = 0
  private tries = 0
  private since = 0
  private readonly tasks: readonly Task[]

  constructor(readonly kind: DrillKind) {
    this.tasks = TASKS[kind]
    this.ring = this.nextRing()
  }

  get task(): Task { return this.tasks[Math.min(this.at, this.tasks.length - 1)]! }
  get done() { return this.at }
  get over() { return this.at >= this.tasks.length }

  private nextRing(): RingView {
    const kinder = Math.min(KINDER.most, KINDER.each ** this.tries)
    return { opens: 0, meets: TRAVEL, perfect: WINDOW.perfect * kinder, good: WINDOW.good * kinder, pace: 'even', decoy: this.task === 'thorns', hold: this.task === 'hold' ? HOLD : null }
  }
  private begin() {
    this.answer = null
    this.held = false
    this.t = 0
    this.say = 'watch'
    this.ring = this.nextRing()
  }
  private tell(step: Omit<Step, 'ring'>, learned: boolean) {
    this.answer = { ring: 0, ...step }
    this.held = false
    this.since = 0
    this.say = learned ? 'well' : 'again'
  }
  private goOn() {
    if (this.say === 'well') this.at += 1
    this.tries = this.say === 'well' ? 0 : this.tries + 1
    if (!this.over) this.begin()
  }

  step(ms: number) {
    if (this.over) return
    if (this.answer) {
      this.t += ms
      this.since += ms
      if (this.since >= (this.say === 'well' ? PRAISED : ANSWERED)) this.goOn()
      return
    }
    this.t += ms * this.speed
    if (this.held) return this.stepHeld()
    if (this.t > closesAt(this.ring)) return this.ring.decoy ? this.tell({ verdict: 'ignored', off: null }, true) : this.tell({ verdict: 'missed', off: null }, false)
    this.say = this.prompt
  }
  private get speed() {
    const { ring: { meets, good }, t, task } = this
    const [from, until] = [meets - good * 2, meets - DAWDLE.until]
    return task === 'wait' && t >= from && t < until ? (until - from) / DAWDLE.lasts : 1
  }
  private stepHeld() {
    const { ring, t } = this
    if (t > closesAt({ ...ring, meets: endOf(ring) })) return this.letGo(t)
    this.say = Math.abs(t - endOf(ring)) <= ring.perfect ? 'letGo' : 'holding'
  }
  private get prompt(): Say {
    const zone = zoneAt(this.ring, this.t)
    if (this.task === 'thorns') return zone === 'far' ? 'watch' : 'still'
    if (zone === 'early' && this.task === 'wait') return 'still'
    const wanted = this.task === 'good' ? zone === 'good' : zone === 'perfect'
    return wanted ? 'now' : 'watch'
  }

  // False while another ring is being answered
  press(at = this.t, helped = false): boolean {
    const { ring, task } = this
    if (this.over || this.answer || this.held || at < SETTLES) return false
    // Every touch gets an answer here, even one that would count for nothing
    const verdict = beginningOn(ring, at) ?? (ring.decoy ? 'startled' : 'missed')
    const off = at - ring.meets
    const met = verdict === 'perfect' || verdict === 'good'
    if (task === 'hold' && verdict === 'perfect' && !helped) {
      this.held = true
      this.began = at
      this.t = at
      this.say = 'holding'
      return true
    }
    // Nobody who plays by ear has to hit a hair
    const learned = (task === 'perfect' || task === 'hold') && !helped ? verdict === 'perfect' : task === 'good' && !helped ? verdict === 'good' : met
    this.tell({ verdict, off }, learned)
    return true
  }
  release(at = this.t) {
    if (this.held) this.letGo(Math.max(this.began, at))
  }
  private letGo(at: number) {
    const { ring, began } = this
    const verdict = endingOn(ring, 'perfect', at)
    this.tell({ verdict, off: began - ring.meets, end: at - endOf(ring) }, verdict === 'perfect')
  }
}
