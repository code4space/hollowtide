import { clamp, pack, rgbOf, type Ctx, type RGB, type Spot } from '../../../../stage/canvas'
import { Beat } from './Beat'
import type { OrreryLayout } from './layout'
import { brassTones, Raster, tonesOf, type Band, type Tones } from './Raster'
import { MIDDLE, seenAt, STANDS, VIEWER, type V3 } from './space'

const { sin, cos, hypot, exp, round, max } = Math

// Where every ring should be, all shares from 0 to 1
export interface Pose {
  // Level around the light, one above the other
  hoops: readonly number[]
  // Turned to the player, one inside the other
  halo: number
  // Up and out of the way
  lifted: number
  // Turns per second against the usual ones, below 0 they run backwards
  pace: number
  // How many shine, and in which colour
  lights: number
  // One that shines alone, and stands like a gate while the others make room
  chosen: number | null
  color: RGB
  // The small sun in the middle
  sun: number
}

interface World { size: number; inks: readonly string[]; bands?: number; pace: number; ring?: true }
interface Ring { radius: number; half: number; deep: number; ticks: number; axis: V3; start: number; pace: number; worlds: readonly World[] }

const unit = ([x, y, z]: V3): V3 => { const long = hypot(x, y, z) || 1; return [x / long, y / long, z / long] }
const cross = ([ax, ay, az]: V3, [bx, by, bz]: V3): V3 => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]
const dotted = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const added = (a: V3, b: V3, share: number): V3 => [a[0] + b[0] * share, a[1] + b[1] * share, a[2] + b[2] * share]

const SEA = ['#0c2440', '#17507a', '#2f8fa0', '#8fd8c0', '#f2fff0']
const EMBER = ['#3a1020', '#7a2430', '#c8503c', '#f09a50', '#ffe6a8']
const PALE = ['#2c2850', '#6a6490', '#a8a4c4', '#dcd8ea', '#ffffff']
const VIOLET = ['#1e1444', '#44307e', '#7a58ba', '#b89ae6', '#f4e6ff']
const GOLD = ['#4a2414', '#94582a', '#d09a4a', '#f2d08a', '#fff6d8']
const FROST = ['#143048', '#3a7a9a', '#7ec4d8', '#c8f0f4', '#ffffff']
// From the smallest to the largest. The last one has nothing on it, and has been oiled the most
const RINGS: readonly Ring[] = [
  { radius: 25, half: 1.4, deep: 2, ticks: 0, axis: [0.9, 0.3, 0.2], start: 0.4, pace: 0.62, worlds: [{ size: 2.6, inks: PALE, pace: 0.5 }] },
  { radius: 34, half: 1.7, deep: 2, ticks: 24, axis: [-0.5, 0.75, 0.3], start: 2.1, pace: -0.47, worlds: [{ size: 3.6, inks: EMBER, pace: -0.36 }] },
  { radius: 43, half: 2, deep: 2.4, ticks: 0, axis: [0.75, 0.55, -0.4], start: 1.1, pace: 0.36, worlds: [{ size: 5.4, inks: SEA, bands: 5, pace: 0.24 }] },
  { radius: 52, half: 2, deep: 2.6, ticks: 48, axis: [-0.8, 0.2, 0.55], start: 3.3, pace: -0.3, worlds: [{ size: 3, inks: FROST, pace: -0.3 }, { size: 4, inks: PALE, pace: -0.3 }] },
  { radius: 61, half: 2.4, deep: 2.8, ticks: 0, axis: [0.35, 0.86, 0.36], start: 0.2, pace: 0.24, worlds: [{ size: 6, inks: VIOLET, bands: 4, pace: 0.17, ring: true }] },
  { radius: 70, half: 2.4, deep: 3, ticks: 60, axis: [0.94, -0.2, 0.26], start: 5, pace: -0.19, worlds: [{ size: 3.4, inks: EMBER, pace: 0.14 }] },
  { radius: 79, half: 2.8, deep: 3.4, ticks: 0, axis: [-0.42, 0.8, -0.42], start: 1.9, pace: 0.15, worlds: [{ size: 8.4, inks: GOLD, bands: 9, pace: -0.1 }] },
  { radius: 89, half: 3.2, deep: 3.8, ticks: 72, axis: [0.98, 0.16, 0], start: 0.3, pace: -0.1, worlds: [] },
]
export const RING_COUNT = RINGS.length
const LAST = RING_COUNT - 1
// Rows of the picture under the ground
const BELOW = 60

const UP: V3 = [0, 1, 0]
const [SUN, SUN_GLOW] = [rgbOf('#ffd88a'), 4.6]
const SUN_INKS = ['#c8641e', '#ffb84e', '#ffe08a', '#fff8d8', '#ffffff'].map(rgbOf)
// How much the gate opens
const WIDER = 1.1
// Of a pushed ring, per second
const CALMS = 0.9

export class Rings {
  // How far each one has turned, and what a push still gives it
  private readonly turned = RINGS.map(({ start }) => start)
  private readonly rolled = RINGS.map(({ start }) => start * 1.7)
  private readonly pushed = RINGS.map(() => 0)
  private readonly shaken = RINGS.map(() => 0)
  private raster: Raster | null = null
  private layout!: OrreryLayout
  private tones: Tones = new Uint32Array(0)
  private worlds: readonly (readonly Tones[])[] = []
  private sun: Tones = new Uint32Array(0)
  private dye = ''
  private bands: Band[] = []
  private readonly beat = new Beat()
  private isParted = false
  private pose: Pose = { hoops: [], halo: 0, lifted: 0, pace: 1, lights: 0, chosen: null, color: SUN, sun: 1 }

  // The ground before the door lies on x, y of the page
  look(layout: OrreryLayout, width: number, x: number, y: number) {
    this.layout = layout
    this.raster = new Raster(width, y + BELOW, x, y)
    this.beat.renew()
  }

  get heart(): V3 { return [0, this.layout.heart, 0] }
  radiusOf = (index: number) => RINGS[index]!.radius * this.layout.size
  // How high each hoop lies, the smallest at the lens
  hoopAt(index: number): number {
    const { rail } = this.layout
    return 4 + ((LAST - index) / LAST) ** 0.92 * (rail * 0.8)
  }
  hoopOnPage = (index: number): Spot => seenAt([0, this.hoopAt(index), 0])

  push(index: number, force: number) { this.pushed[index] = clamp(this.pushed[index]! + force, -9, 9) }
  shake(index: number, force: number) { this.shaken[index] = max(this.shaken[index]!, force) }
  shakeAll(force: number) { for (let i = 0; i < RING_COUNT; i++) this.shake(i, force * (0.6 + (i % 3) * 0.2)) }

  // The ring below a finger, null when there is none
  near([x, y]: Spot): number | null {
    const [cx, cy] = seenAt(this.heart)
    const far = hypot(x - cx, y - cy)
    if (far > this.radiusOf(LAST) + 8) return null
    return RINGS.reduce((best, _, i) => (Math.abs(this.radiusOf(i) - far) < Math.abs(this.radiusOf(best) - far) ? i : best), 0)
  }

  step(dt: number, pose: Pose) {
    this.pose = pose
    RINGS.forEach(({ pace }, i) => {
      // The empty one only ever moves by the width of a finger
      const own = i === LAST ? 0.12 : 1
      const speed = pace * pose.pace * own + this.pushed[i]!
      this.turned[i]! += speed * dt
      this.rolled[i]! += (RINGS[i]!.worlds[0]?.pace ?? 0) * pose.pace * dt + this.pushed[i]! * dt * 0.6
      this.pushed[i]! *= exp(-dt * CALMS)
      this.shaken[i]! *= exp(-dt * 7)
    })
    this.bands = RINGS.map((ring, i) => this.bandOf(ring, i))
  }
  settle(pose: Pose) {
    this.pushed.fill(0)
    this.shaken.fill(0)
    this.step(0, pose)
  }

  private bandOf({ radius, half, deep, ticks, axis, worlds }: Ring, index: number): Band {
    const { hoops, lights, chosen, color, sun } = this.pose
    const isGate = index === chosen
    const [halo, lifted] = isGate ? [1, 0] : [this.pose.halo, this.pose.lifted]
    const { size, heart, rail } = this.layout
    const hoop = clamp(hoops[index] ?? 0) * (1 - lifted)
    const facing = halo * (1 - hoop) * (1 - lifted)
    const [around, turn] = [unit(axis), this.turned[index]! + sin(this.turned[index]! * 40) * this.shaken[index]! * 0.12]
    // It turns around a line of its own, in its own plane
    const side = unit(cross(around, [0.3, 0.1, 1]))
    const free = added([side[0] * cos(turn), side[1] * cos(turn), side[2] * cos(turn)], cross(around, side), sin(turn))
    const level = hoop + lifted
    const flat = dotted(free, UP) < 0 ? -1 : 1
    const front = dotted(free, VIEWER) < 0 ? -1 : 1
    const loose = max(0, 1 - level - facing)
    // Past its mark and back, the way a heavy thing stops
    const tips = ((hoops[index] ?? 0) - hoop / max(0.001, 1 - lifted)) * 0.9 + sin(this.shaken[index]! * 24) * this.shaken[index]! * 0.09
    const wanted: V3 = [free[0] * loose + tips * flat, free[1] * loose + flat * level, free[2] * loose]
    const normal = unit(added(wanted, VIEWER, front * facing))
    const from = unit(added(around, normal, -dotted(around, normal)))
    const stands = this.hoopAt(index)
    const rests = rail * 0.86 + (index / LAST - 0.5) * 12 * size
    const high = heart + (stands - heart) * hoop + (rests - heart) * lifted * (1 - hoop)
    return {
      middle: [0, high, 0], radius: radius * size * (isGate ? WIDER : 1), half: half * (0.6 + size * 0.4), deep: deep * (0.6 + size * 0.4), axis: normal, from, ticks, warm: worlds.length ? sun : sun * 0.7,
      parts: hoop > 0.6, lit: index < lights || isGate ? 1 : 0, glow: pack(color),
    }
  }

  // Middle of the first world of every ring, for the sparks between them
  get beads(): Spot[] {
    return this.bands.flatMap((band, i) => (RINGS[i]!.worlds.length ? [seenAt(this.worldAt(band, i, 0))] : []))
  }
  private worldAt({ middle, axis, from, radius }: Band, index: number, own: number): V3 {
    const angle = this.rolled[index]! + own * 2.4
    const over = cross(axis, from)
    return added(added(middle, from, cos(angle) * radius), over, sin(angle) * radius)
  }

  private dyed(dye: RGB) {
    const key = dye.map((c) => c >> 3).join()
    if (key === this.dye) return
    this.dye = key
    this.tones = brassTones(dye)
    this.sun = tonesOf(SUN_INKS, dye)
    this.worlds = RINGS.map(({ worlds }) => worlds.map(({ inks }) => tonesOf(inks.map(rgbOf), dye)))
  }

  private render(raster: Raster, others: readonly Band[], parted: boolean) {
    raster.clear(parted)
    for (const band of others) raster.band(band, this.tones)
    this.bands.forEach((band, i) => {
      raster.band(band, this.tones)
      RINGS[i]!.worlds.forEach(({ size, bands = 0, ring }, k) => {
        const at = this.worldAt(band, i, k)
        const reach = size * (0.5 + this.layout.size * 0.5)
        raster.ball(at, reach, band.middle, this.worlds[i]![k]!, bands)
        if (ring) raster.band({ middle: at, radius: reach * 1.9, half: 0.4, deep: 1.6, axis: unit([0.3, 0.86, 0.42]), from: unit([0.94, -0.3, 0]), lit: 0, glow: 0, ticks: 0, warm: 0.8 }, this.worlds[i]![k]!)
      })
    })
    const { sun, lifted } = this.pose
    if (sun > 0.1) raster.ball([0, this.layout.heart + (this.layout.rail * 0.86 - this.layout.heart) * lifted, 0], SUN_GLOW * (0.6 + this.layout.size * 0.6) * sun, [0, 400, 300], this.sun, 0)
    raster.seal()
  }

  isDue(time: number) { return this.beat.isDue(time) }
  renew() { this.beat.renew() }
  // Others are brass as well, and hang between the rings
  draw(ctx: Ctx, x: number, y: number, dye: RGB, time: number, others: readonly Band[] = [], parted = false) {
    const { raster } = this
    if (!raster) return
    if (parted !== this.isParted) this.beat.renew()
    this.isParted = parted
    if (this.beat.take(time)) {
      this.dyed(dye)
      this.render(raster, others, parted)
    }
    raster.flush(ctx, x, y)
  }
  // Their near halves, when somebody falls through the middle
  drawFront(ctx: Ctx, x: number, y: number) { this.raster?.flush(ctx, x, y, 'front') }

  // Middle and reach of the gate
  get gate(): { at: Spot; reach: number } { return { at: seenAt(this.heart), reach: this.radiusOf(LAST) * WIDER } }

  // Middle of the small sun
  get sunAt(): Spot {
    const { heart, rail } = this.layout
    return [0, round(MIDDLE - (heart + (rail * 0.86 - heart) * this.pose.lifted) * STANDS)]
  }
}
