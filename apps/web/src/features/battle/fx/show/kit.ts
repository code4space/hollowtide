import { F } from '../../../../life/frames'
import type { Point } from '../elements'
import type { Particle } from '../particles'
import type { Part } from '../parts'
import { Brush, type Look } from './brush'
import type { Body, Cast } from './cast'
import type { PropName } from './props'

// Floor is behind everything else a scene shows
export type Layer = 'floor' | 'back' | 'front'
export type Colors = readonly [string, string, string]
// Runs from 0 to 1 while it lasts
export type Path = (share: number, seconds: number) => Look

// Stays as it is at 1 until the curtain, or only until the next phase takes over
export type Stays = boolean | 'phase'

interface Item {
  from: number
  lasts: number
  stays: Stays
  phase: number
  layer: Layer
  draw: (brush: Brush, share: number, seconds: number) => void
}
interface Cue { at: number; run: () => void }

export interface Signals {
  shake: (power: 'small' | 'big') => void
  flash: (color: string, strength: number) => void
}

export const ease = {
  in: (t: number) => t * t,
  out: (t: number) => 1 - (1 - t) ** 2,
  both: (t: number) => t * t * (3 - 2 * t),
  // Overshoots a little
  back: (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
}
export const mix = (a: number, b: number, share: number) => a + (b - a) * share
// The share of a part within the whole
export const span = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)))
export const between = (a: Point, b: Point, share: number, arc = 0): Point => ({ x: mix(a.x, b.x, share), y: mix(a.y, b.y, share) - Math.sin(share * Math.PI) * arc })
export const range = (count: number) => Array.from({ length: count }, (_, i) => i)
// Always the same for the same number
export const luck = (seed: number) => {
  const value = Math.sin(seed * 91.7 + 13.1) * 43758.5453
  return value - Math.floor(value)
}

export interface EchoLook { frame?: number; of?: Body; view?: 'front' | 'back'; layer?: Layer; stays?: Stays; tint?: string; lens?: (share: number, seconds: number) => Point & { radius: number } }

const FADES = 0.28

// Everything a scene can ask for. Times are seconds from the start of its phase
export class Kit {
  private readonly items: Item[] = []
  private cues: Cue[] = []
  private clock = 0
  private phase = 0
  private phases = 0
  private ending = Infinity

  // Brief ones run out by themselves, the others stay until told to end
  constructor(readonly cast: Cast, readonly colors: Colors, private readonly pool: Particle[], private readonly signals: Signals, private readonly brief = false) {}

  get me() { return this.cast.me }
  get target() { return this.cast.target }
  get foes() { return this.cast.foes }
  get team() { return this.cast.team }
  get foeMid() { return this.cast.foeMid }
  get teamMid() { return this.cast.teamMid }
  get ahead() { return this.cast.ahead }
  get wide() { return this.cast.wide }
  get width() { return this.cast.width }
  get height() { return this.cast.height }
  get blows() { return this.cast.blows ?? [] }
  get held() { return this.cast.held ?? 0 }

  begin(phase: (kit: Kit) => void) {
    this.phases++
    this.phase = this.clock
    phase(this)
  }
  // What stays fades out now
  end() {
    if (this.brief) return
    this.ending = Math.min(this.ending, this.clock)
    this.cues = []
  }
  get over() {
    const spent = this.brief && !this.cues.length && this.items.every(({ from, lasts }) => this.clock > from + lasts)
    return spent || this.clock > this.ending + FADES
  }

  at(seconds: number, run: () => void) {
    this.cues.push({ at: this.phase + seconds, run })
  }
  paint(from: number, lasts: number, draw: Item['draw'], layer: Layer = 'front', stays: Stays = false) {
    this.items.push({ from: this.phase + from, lasts: Math.max(0.001, lasts), stays, phase: this.phases, layer, draw })
  }
  thing(name: PropName, from: number, lasts: number, path: Path, layer: Layer = 'front', stays: Stays = false) {
    this.paint(from, lasts, (brush, share, seconds) => brush.thing(name, path(share, seconds)), layer, stays)
  }

  // The caster once more, or somebody else, wherever you like
  echo(from: number, lasts: number, path: Path, { frame = F.strike, of = this.me, view = of.side === 0 ? 'back' : 'front', layer = 'front', stays = false, tint, lens }: EchoLook = {}) {
    const sheets = this.cast.sheetOf(of)
    if (!sheets) return
    let picture: HTMLCanvasElement | null = null
    this.paint(from, lasts, (brush, share, seconds) => {
      picture ??= stamp(sheets, frame, view === 'back', tint)
      const show = () => { if (picture) brush.picture(picture, [0, 0, 96, 96], sheets.feet, { foot: true, ...path(share, seconds) }) }
      if (!lens) return show()
      const glass = lens(share, seconds)
      brush.within(glass, glass.radius, show)
    }, layer, stays)
  }

  // Particle parts, on the foes unless told otherwise
  burst(seconds: number, on: readonly Point[] | Point, parts: Part | readonly Part[], colors: readonly string[] = this.colors) {
    const targets = Array.isArray(on) ? (on as readonly Point[]) : [on as Point]
    this.at(seconds, () => { for (const part of [parts].flat() as Part[]) part({ pool: this.pool, from: this.me, targets: [...targets], colors }) })
  }
  shake(seconds: number, power: 'small' | 'big' = 'small') {
    this.at(seconds, () => this.signals.shake(power))
  }
  flash(seconds: number, color: string = this.colors[1], strength = 0.5) {
    this.at(seconds, () => this.signals.flash(color, strength))
  }

  step(seconds: number) {
    this.clock += seconds
    const due = this.cues.filter(({ at }) => at <= this.clock)
    if (!due.length) return
    this.cues = this.cues.filter(({ at }) => at > this.clock)
    due.sort((a, b) => a.at - b.at).forEach(({ run }) => run())
  }

  draw(ctx: CanvasRenderingContext2D, layer: Layer) {
    const fading = this.ending === Infinity ? 1 : Math.max(0, 1 - (this.clock - this.ending) / FADES)
    const brush = new Brush(ctx, this.width, this.height, fading)
    for (const item of this.items) {
      const age = this.clock - item.from
      const gone = item.stays === 'phase' ? item.phase !== this.phases : !item.stays && age > item.lasts
      if (item.layer !== layer || age < 0 || gone) continue
      item.draw(brush, Math.min(1, age / item.lasts), age)
    }
    ctx.globalAlpha = 1
  }
}

function stamp(sheets: { ready: boolean; paint: (ctx: CanvasRenderingContext2D, frame: number, back: boolean, x: number, y: number) => void }, frame: number, back: boolean, tint?: string) {
  if (!sheets.ready) return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  sheets.paint(ctx, frame, back, 0, 0)
  if (tint) {
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = tint
    ctx.fillRect(0, 0, 96, 96)
  }
  return canvas
}
