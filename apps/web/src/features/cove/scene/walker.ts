import { surfaceAt, type Point, type Surface } from '../land'
import { slide, type Ground } from '../ground'

export type Act = 'stand' | 'walk' | 'search' | 'care' | 'wave' | 'hold' | 'sit'
export type Facing = 'side' | 'front' | 'back'
export interface Heading { x: number; y: number }

const [SPEED, DEPTH] = [122, 0.62]
const GRIP = 12
const STRIDE = 54
const STEPS = 8
const ARRIVED = 2.5
const TIRED = 24
const LASTS: Partial<Record<Act, number>> = { search: 1.5, care: 1.7, wave: 1.4, hold: 1.9 }

// The player on legs. Holds no picture, so it can be tested.
export class Walker {
  vx = 0
  vy = 0
  facing: Facing = 'front'
  side: 1 | -1 = 1
  act: Act = 'stand'
  age = 0
  stride = 0
  private path: readonly Point[] = []
  private arrived: (() => void) | null = null
  private finished: (() => void) | null = null

  constructor(public x: number, public y: number, private readonly onStep: (surface: Surface) => void = () => {}) {}

  get at(): Point { return [this.x, this.y] }
  get speed() { return Math.hypot(this.vx, this.vy / DEPTH) }
  get walking() { return this.path.length > 0 }
  get goal() { return this.path.at(-1) ?? null }
  get busy() { return this.act in LASTS }

  walk(path: readonly Point[], arrived: (() => void) | null = null) {
    this.path = path
    this.arrived = arrived
    this.rise()
  }

  halt() {
    this.path = []
    this.arrived = null
  }

  // Plays once, then stands again. A second ask ends the first.
  perform(act: Act, finished: (() => void) | null = null) {
    this.halt()
    const before = this.finished
    this.finished = finished
    this.vx = this.vy = 0
    this.act = act
    this.age = 0
    before?.()
  }

  look(x: number, y: number) {
    const [dx, dy] = [x - this.x, y - this.y]
    if (Math.abs(dx) * 1.4 >= Math.abs(dy)) {
      this.facing = 'side'
      this.side = dx < 0 ? -1 : 1
    } else this.facing = dy < 0 ? 'back' : 'front'
  }

  private rise() {
    if (this.act === 'sit') this.settle('stand')
  }
  private settle(act: Act) {
    if (this.act === act) return
    this.act = act
    this.age = 0
  }

  step(dt: number, ground: Ground, held: Heading) {
    this.age += dt
    if (this.busy) {
      if (this.age < LASTS[this.act]!) return
      this.settle('stand')
      const { finished } = this
      this.finished = null
      finished?.()
      return
    }
    const pushed = held.x !== 0 || held.y !== 0
    if (pushed) { this.halt(); this.rise() }
    const [gx, gy] = pushed ? this.wish(held.x, held.y) : this.onward()
    const ease = 1 - Math.exp(-dt * GRIP)
    this.vx += (gx - this.vx) * ease
    this.vy += (gy - this.vy) * ease
    if (!gx && !gy && this.speed < 3) this.vx = this.vy = 0
    if (this.vx || this.vy) this.move(dt, ground)
    if (this.speed > 7) this.settle('walk')
    else if (this.act === 'walk') this.settle('stand')
    else if (this.act === 'stand' && this.age > TIRED) { this.facing = 'side'; this.settle('sit') }
  }

  private wish(x: number, y: number): Point {
    const long = Math.hypot(x, y) || 1
    return [(x / long) * SPEED, (y / long) * SPEED * DEPTH]
  }

  private onward(): Point {
    const [next] = this.path
    if (!next) return [0, 0]
    const [dx, dy] = [next[0] - this.x, (next[1] - this.y) / DEPTH]
    const far = Math.hypot(dx, dy)
    if (far < ARRIVED) {
      this.path = this.path.slice(1)
      if (this.path.length) return this.onward()
      const { arrived } = this
      this.arrived = null
      this.vx = this.vy = 0
      arrived?.()
      return [0, 0]
    }
    // Slows down for the last few steps only
    const speed = this.path.length === 1 ? Math.min(SPEED, 14 + far * 6) : SPEED
    return [(dx / far) * speed, (dy / far) * speed * DEPTH]
  }

  private move(dt: number, ground: Ground) {
    const [x, y] = slide(ground, this.at, this.vx * dt, this.vy * dt)
    const walked = Math.hypot(x - this.x, (y - this.y) / DEPTH)
    if (walked < this.speed * dt * 0.2) {
      this.vx = this.vy = 0
      // Something moved into the way
      if (this.path.length && this.age > 0.6) this.halt()
    }
    ;[this.x, this.y] = [x, y]
    this.turn()
    const before = this.stride
    this.stride = (this.stride + walked / STRIDE) % 1
    if (Math.floor(before * 2 + 0.5) !== Math.floor(this.stride * 2 + 0.5) && walked > 0) this.onStep(surfaceAt(x, y))
  }

  private turn() {
    const [across, along] = [Math.abs(this.vx), Math.abs(this.vy / DEPTH)]
    if (across < 4 && along < 4) return
    // Diagonals keep the view they had
    if (across > along * (this.facing === 'side' ? 0.8 : 1.25)) {
      this.facing = 'side'
      this.side = this.vx < 0 ? -1 : 1
    } else this.facing = this.vy < 0 ? 'back' : 'front'
  }

  // Name of the drawing for this moment
  get frame(): string {
    const { act, facing, age } = this
    const view = `drifter-${act === 'wave' || act === 'hold' ? 'front' : act === 'search' || act === 'care' || act === 'sit' ? 'side' : facing}`
    const breath = Math.floor(age * 1.3) % 2
    if (act === 'walk') return `${view}-walk-${Math.floor(this.stride * STEPS) % STEPS}`
    if (act === 'search') return `${view}-kneel-${age < 0.2 ? 0 : 1 + (Math.floor(age * 6) % 2)}`
    if (act === 'care') return `${view}-kneel-${age < 0.16 || age > 1.5 ? 0 : 1 + (Math.floor(age * 3.2) % 2)}`
    if (act === 'wave') return `${view}-wave-${Math.floor(age * 5) % 2}`
    if (act === 'hold') return `${view}-hold-0`
    if (act === 'sit') return `${view}-sit-${breath}`
    return facing !== 'back' && age % 4.1 > 3.95 ? `${view}-blink-0` : `${view}-idle-${breath}`
  }
}
