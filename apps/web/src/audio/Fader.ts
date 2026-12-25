const STEPS = 24

/** A gain node with equal-power fades that can be interrupted. */
export class Fader {
  readonly node: GainNode
  private from: number
  private to: number
  private start = 0
  private length = 0

  constructor(private readonly context: BaseAudioContext, level: number) {
    this.node = context.createGain()
    this.node.gain.value = level
    this.from = level
    this.to = level
  }

  levelAt(time: number) {
    const progress = this.length ? Math.min(1, Math.max(0, (time - this.start) / this.length)) : 1
    const angle = (progress * Math.PI) / 2
    return this.to > this.from
      ? this.from + (this.to - this.from) * Math.sin(angle)
      : this.to + (this.from - this.to) * Math.cos(angle)
  }

  fadeTo(level: number, length: number) {
    const now = this.context.currentTime
    const { gain } = this.node
    this.from = this.levelAt(now)
    this.to = level
    this.start = now
    this.length = length
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(this.from, now)
    for (let step = 1; step <= STEPS; step++) {
      const at = now + (length * step) / STEPS
      gain.linearRampToValueAtTime(this.levelAt(at), at)
    }
  }
}
