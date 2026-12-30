interface Point {
  at: number
  /** 1 lets everything through, 0 leaves a dull murmur. */
  open: number
}

const STEP = 0.03
const QUIETEST = 0.34
const DULLEST = 320
const CLEAR = 18_000
// a jump would click
const QUICKEST = 0.04

const loudnessAt = (open: number) => QUIETEST + (1 - QUIETEST) * open
const cutoffAt = (open: number) => DULLEST * (CLEAR / DULLEST) ** open

/** Hangs between the music and the room. Closing makes the music softer and duller at once. */
export class Curtain {
  readonly input: BiquadFilterNode
  readonly output: GainNode
  private points: Point[] = [{ at: 0, open: 1 }]
  /** Counts the moves, so that each knows whether it is still the last. */
  plan = 0

  constructor(private readonly context: BaseAudioContext) {
    this.input = context.createBiquadFilter()
    this.input.type = 'lowpass'
    this.input.frequency.value = CLEAR
    this.input.Q.value = 0.5
    this.output = context.createGain()
    this.input.connect(this.output)
  }

  openAt(time: number) {
    const next = this.points.findIndex(({ at }) => at > time)
    if (next < 0) return this.points.at(-1)!.open
    if (next === 0) return this.points[0]!.open
    const from = this.points[next - 1]!
    const to = this.points[next]!
    const share = (time - from.at) / (to.at - from.at)
    return from.open + (to.open - from.open) * share * share * (3 - 2 * share)
  }

  /** Replaces the plan: seconds each move takes, and how open it ends. */
  move(...moves: [seconds: number, open: number][]) {
    const now = this.context.currentTime
    this.points = [{ at: now, open: this.openAt(now) }]
    for (const [seconds, open] of moves) this.points.push({ at: this.points.at(-1)!.at + Math.max(QUICKEST, seconds), open })
    const { frequency } = this.input
    const { gain } = this.output
    for (const param of [frequency, gain]) param.cancelScheduledValues(now)
    frequency.setValueAtTime(cutoffAt(this.openAt(now)), now)
    gain.setValueAtTime(loudnessAt(this.openAt(now)), now)
    const end = this.points.at(-1)!.at
    const count = Math.ceil((end - now) / STEP)
    for (let step = 1; step <= count; step++) {
      const at = now + ((end - now) * step) / count
      const open = this.openAt(at)
      frequency.linearRampToValueAtTime(cutoffAt(open), at)
      gain.linearRampToValueAtTime(loudnessAt(open), at)
    }
    return ++this.plan
  }
}
