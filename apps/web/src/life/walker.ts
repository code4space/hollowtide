import { clamp } from './body'
import { canFly, speedOf, type Mode } from './gait'
import type { Land, Step } from './ground'
import type { Living, Side } from './living'

// Two bodies side by side, depth counts double
export const ELBOW = 34
export const farOf = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(b.x - a.x, (b.y - a.y) * 2)

const LEAP = { shortest: 0.42, speed: 150, high: 16 }
const SOFT_START = 0.22
const CLOSE_ENOUGH = 1.5
// Below this share of the way it keeps looking where it looked
const TURNS_AT = 0.28

interface Leap { from: readonly [number, number, number]; to: readonly [number, number, number]; age: number; lasts: number }

// A creature with a place in the world. It walks, runs, flies and leaps with its own feet
export class Walker {
  // Height above the ground, on a crate or in the air
  z = 0
  mode: Mode = 'walk'
  // Runs at least this fast, whatever its legs say
  hurry = 0
  private land: Land | null = null
  private path: Step[] = []
  private pace = 0
  private airborne: Leap | null = null

  constructor(readonly living: Living, readonly form: string, public x: number, public y: number) {}

  get going() {
    return this.path.length > 0 || this.airborne !== null
  }
  get target(): Step | null {
    return this.path.at(-1) ?? null
  }

  // False if there is no way. Only wings may fly
  goTo(land: Land, to: Step, mode: Mode = 'walk'): boolean {
    const flies = mode === 'fly' && canFly(this.form)
    const way = flies ? [to] : land.route([this.x, this.y], to)
    if (!way) return false
    this.land = land
    this.path = [...way]
    this.mode = mode === 'fly' && !flies ? 'run' : mode
    return true
  }

  stop() {
    this.path = []
  }

  lookAt({ x }: { x: number }) {
    if (Math.abs(x - this.x) > 4) this.living.face(x > this.x ? 1 : -1)
  }

  // Up to a seat, or down again
  leapTo(x: number, y: number, z: number) {
    this.path = []
    const far = Math.hypot(x - this.x, y - this.y, z - this.z)
    this.airborne = { from: [this.x, this.y, this.z], to: [x, y, z], age: 0, lasts: Math.max(LEAP.shortest, far / LEAP.speed) }
    if (Math.abs(x - this.x) > 1) this.living.face(x > this.x ? 1 : -1)
  }

  step(dt: number, others: readonly Walker[] = []) {
    if (this.airborne) this.fall(this.airborne, dt)
    else if (this.path.length && this.living.mayWalk()) this.walk(dt, others)
    else this.pace = 0
    this.living.step(dt)
  }

  private fall(leap: Leap, dt: number) {
    leap.age += dt
    const share = clamp(leap.age / leap.lasts)
    const at = (i: 0 | 1 | 2) => leap.from[i] + (leap.to[i] - leap.from[i]) * share
    this.x = at(0)
    this.y = at(1)
    this.z = at(2) + Math.sin(share * Math.PI) * LEAP.high
    if (share < 1) this.living.leap(share)
    else this.airborne = null
  }

  private walk(dt: number, others: readonly Walker[]) {
    this.pace = Math.min(1, this.pace + dt / SOFT_START)
    const own = speedOf(this.living.gait, this.mode) * this.living.temper.tempo
    let left = Math.max(own, this.mode === 'walk' ? 0 : this.hurry) * this.pace * dt
    const before = { x: this.x, y: this.y }
    while (left > 0 && this.path.length) {
      const [x, y] = this.path[0]!
      const far = farOf(this, { x, y })
      if (far <= Math.max(left, CLOSE_ENOUGH)) {
        Object.assign(this, { x, y })
        this.path.shift()
        left -= far
        continue
      }
      this.x += ((x - this.x) / far) * left
      this.y += ((y - this.y) / far) * left
      left = 0
    }
    if (this.path.length) this.giveWay(others, dt)
    const far = farOf(before, this)
    if (far > 0) this.turnTo(this.x - before.x, this.y - before.y, far)
    this.living.travel(far, this.mode)
  }

  private turnTo(dx: number, dy: number, far: number) {
    const side = Math.abs(dx) > far * TURNS_AT ? ((dx > 0 ? 1 : -1) satisfies Side) : this.living.side
    this.living.face(side, dy * 2 < -far * 0.75)
  }

  // Steps around, never through
  private giveWay(others: readonly Walker[], dt: number) {
    for (const other of others) {
      if (other === this || other.z > 8 || this.mode === 'fly') continue
      const far = farOf(this, other)
      if (far >= ELBOW) continue
      const push = (1 - far / ELBOW) * 60 * dt
      const [dx, dy] = far > 0.5 ? [(this.x - other.x) / far, (this.y - other.y) / far] : [1, 0]
      const [x, y] = [this.x + dx * push, this.y + (Math.abs(dy) < 0.15 ? 0.3 : dy) * push]
      if (this.land?.isFree(x, y)) Object.assign(this, { x, y })
    }
  }
}
