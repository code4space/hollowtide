import { bayer, makeSheet, pack, type Ctx, type Sheet } from '../../hub/scene/canvas'
import type { RGB } from '../../hub/scene/data'
import type { Light } from '../../hub/scene/light'
import { AXLE, type Wheel } from './land'

// Dark to light, as in art/scenes/home/moods.ts
const RAMPS = {
  wood: ['#432b3c', '#65424a', '#8a5b52', '#ad795f', '#cf9d76', '#edcb9b'],
  pale: ['#6d5a66', '#8f7a7d', '#b19d94', '#cfbfad', '#e8dcc6', '#f8f0dc'],
  iron: ['#241f38', '#38324f', '#544e6c', '#7c7690', '#aaa6b6', '#d6d3dc'],
  coral: ['#7d2f45', '#a5434b', '#cb5c50', '#e57e5a', '#f7a574', '#ffcf9d'],
  cream: ['#a08f92', '#c4b3a8', '#e0d1bd', '#f0e5cd', '#faf3df', '#fffcf0'],
  weed: ['#274f4c', '#2f6a55', '#48875a', '#74a663', '#a9c777', '#c9dc94'],
} as const
type Stuff = keyof typeof RAMPS
const STUFFS = Object.keys(RAMPS) as Stuff[]

const [TURNS, TONES] = [720, 18]
const [SPOKES, BOARDS] = [8, 24]
const RIM = 9
const EDGE = 2
const EMPTY = 0
// Material and tone in one number, 0 is a hole
const inkOf = (stuff: Stuff, tone: number) => 1 + STUFFS.indexOf(stuff) * TONES + Math.max(0, Math.min(TONES - 1, Math.round(tone * TONES)))

const spot = (x: number, y: number, seed: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
// Streaks along the grain
const streak = (along: number, across: number, seed: number) => (spot(Math.floor(along / 7), across, seed) - 0.5) * 0.16 + (spot(Math.floor(along / 23), across, seed + 1) - 0.5) * 0.12

// 0 forgotten, 1 patched, 2 mended, 3 painted
export type Care = 0 | 1 | 2 | 3
const LOST_BOARDS = [[4, 5, 15], [15], [], []]
const PATCHES = [0.34, 0.24, 0, 0]

function faceAt(r: number, turn: number, radius: number, care: Care): number {
  const angle = (turn / TURNS) * Math.PI * 2
  const slice = (Math.PI * 2) / SPOKES
  const spoke = Math.round(angle / slice)
  const beside = r * Math.sin(angle - spoke * slice)
  const which = spoke % SPOKES
  if (r > radius - RIM) {
    const part = Math.floor((angle / slice) * 2)
    const joint = Math.abs(((angle / slice) * 2) % 1 - 0.5) > 0.475
    const [inner, outer] = [r < radius - RIM + 1.2, r > radius - 1.4]
    const bolt = Math.abs(r - radius + RIM / 2) < 1.3 && Math.abs(r * Math.sin(angle - (part + 0.5) * (slice / 2))) < 1.3
    if (bolt) return inkOf('iron', 0.72)
    const tone = 0.62 + streak(turn, Math.floor(r), 3) - (joint ? 0.34 : 0) - (inner ? 0.2 : 0) + (outer ? 0.14 : 0)
    if (care === 3) return inkOf(part % 2 ? 'cream' : 'coral', tone + 0.08)
    return inkOf(care < 2 && spot(part, 1, 5) < PATCHES[care]! ? 'pale' : 'wood', tone)
  }
  if (r < 11) return inkOf('iron', 0.5 - r * 0.02 + (r < 4 ? 0.3 : 0))
  const ring = Math.abs(r - radius * 0.56)
  if (ring < 2.6) return inkOf('wood', 0.52 + streak(turn, Math.floor(r), 7) + (r > radius * 0.56 + 1.4 ? 0.14 : 0))
  // One spoke gave up long ago
  const broken = care === 0 && which === 3 && r > radius * 0.34 && r < radius * 0.52
  if (Math.abs(beside) > 3 || broken) return EMPTY
  const patched = PATCHES[care]! > 0 && (which === 1 || which === 6)
  return inkOf(patched ? 'pale' : 'wood', 0.6 + streak(r, Math.round(beside), which + 11) - (Math.abs(beside) > 2 ? 0.26 : 0))
}

function treadAt(deep: number, turn: number, care: Care): number {
  const each = TURNS / BOARDS
  const board = Math.floor(turn / each)
  const part = (turn % each) / each
  if (LOST_BOARDS[care]!.includes(board) && deep > 0.12 && deep < 0.9) return EMPTY
  if (part < 0.07) return inkOf('wood', 0.02)
  const rim = deep < 0.1 || deep > 0.92
  const stuff = PATCHES[care]! > spot(board, 2, 9) ? 'pale' : care === 0 && spot(board, 5, 9) > 0.86 ? 'weed' : 'wood'
  const cleat = part > 0.07 && part < 0.24
  return inkOf(stuff, 0.62 + (spot(board, 3, 9) - 0.5) * 0.2 + streak(deep * 40, Math.floor(part * 6), board) + (cleat ? 0.18 : 0) - (rim ? 0.12 : 0))
}

type Layer = 'face' | 'tread' | 'hollow' | 'back'
interface Pixel { at: number; layer: Layer; turn: number; reach: number; shade: number }
interface Pick { at: Uint32Array; table: Uint16Array[]; turn: Uint16Array; row: Uint16Array; shade: Int8Array }

const DEPTHS = 24
const turnOf = (x: number, y: number) => Math.round((((Math.atan2(y, x) / (Math.PI * 2)) % 1) + 1) * TURNS) % TURNS

// Seen from the front and a little from above, so the treads show
function look(px: number, py: number, radius: number): Omit<Pixel, 'at'>[] {
  const far = Math.hypot(px, py)
  const layers: Omit<Pixel, 'at'>[] = []
  const [ax, ay] = [AXLE.x, AXLE.y]
  const along = px * ax + py * ay
  const long = ax * ax + ay * ay
  const crossing = (r: number, side: 1 | -1) => {
    const under = along ** 2 - long * (far ** 2 - r * r)
    return under < 0 ? -1 : (along + side * Math.sqrt(under)) / long
  }
  const slab = (r: number, side: 1 | -1, layer: Layer) => {
    const deep = crossing(r, side)
    if (deep < 0 || deep > 1) return
    const [x, y] = [px - ax * deep, py - ay * deep]
    const lit = (-x * 0.35 - y * 0.94) / r
    layers.push({ layer, turn: turnOf(x, y), reach: Math.round(deep * (DEPTHS - 1)), shade: layer === 'hollow' ? -0.34 - lit * 0.14 : lit * 0.2 - 0.02 })
  }
  if (far <= radius) layers.push({ layer: 'face', turn: turnOf(px, py), reach: Math.round(far), shade: (far > radius - EDGE ? ((-px * 0.5 - py * 0.86) / radius) * 0.2 : 0) - ((px + py) / radius) * 0.05 })
  else slab(radius, -1, 'tread')
  if (far < radius) slab(radius - 5, 1, 'hollow')
  const [bx, by] = [px - ax, py - ay]
  const back = Math.hypot(bx, by)
  if (back <= radius) layers.push({ layer: 'back', turn: turnOf(bx, by), reach: Math.round(back), shade: -0.26 })
  return layers
}

// The great wheel, carved once and turned for every frame
export class MillWheel {
  turn = 0
  private sheet: Sheet = makeSheet(1, 1)
  private image: ImageData | null = null
  private pixels = new Uint32Array()
  private picks: Pick | null = null
  private inks: Uint32Array[] = []
  private wheel: Wheel | null = null
  private care: Care = 0
  private painted = NaN
  private high = 0

  frame(wheel: Wheel, care: Care) {
    if (this.wheel === wheel && this.care === care) return
    Object.assign(this, { wheel, care, painted: NaN })
    const { radius } = wheel
    const [width, height] = [radius * 2 + AXLE.x + 4, radius * 2 - AXLE.y + 4]
    this.high = radius + 2 - AXLE.y
    this.sheet = makeSheet(width, height)
    this.image = this.sheet.ctx.createImageData(width, height)
    this.pixels = new Uint32Array(this.image.data.buffer)
    this.picks = this.carve(width, height, radius, care)
  }

  private carve(width: number, height: number, radius: number, care: Care): Pick {
    const table = (rows: number, inkAt: (row: number, turn: number) => number) => Uint16Array.from({ length: rows * TURNS }, (_, i) => inkAt(Math.floor(i / TURNS), i % TURNS))
    const face = table(radius + 1, (r, turn) => faceAt(r, turn, radius, care))
    const tread = table(DEPTHS, (row, turn) => treadAt(row / (DEPTHS - 1), turn, care))
    const found: Pixel[] = []
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++)
      // Farthest first, nearer ones paint over it
      for (const layer of look(x - radius - 2, y - this.high, radius).reverse()) found.push({ ...layer, at: y * width + x })
    return {
      at: Uint32Array.from(found, ({ at }) => at), turn: Uint16Array.from(found, ({ turn }) => turn), row: Uint16Array.from(found, ({ reach }) => reach * TURNS),
      shade: Int8Array.from(found, ({ shade, at }) => Math.round(shade * TONES + (bayer(at % width, Math.floor(at / width)) - 0.5) * 0.8)),
      table: found.map(({ layer }) => (layer === 'face' || layer === 'back' ? face : tread)),
    }
  }

  relight({ light, ambient, lamps }: Light) {
    const dye = (value: number, c: 0 | 1 | 2) => Math.min(255, Math.round(value * (light[c] + (lamps > 0 ? [0.16, 0.08, 0][c]! * lamps : 0)) + ambient[c]))
    this.inks = STUFFS.map((stuff) => Uint32Array.from({ length: TONES }, (_, tone) => {
      const at = (tone / (TONES - 1)) * (RAMPS[stuff].length - 1)
      const [r, g, b] = blend(RAMPS[stuff][Math.floor(at)]!, RAMPS[stuff][Math.ceil(at)]!, at % 1)
      return pack(dye(r, 0), dye(g, 1), dye(b, 2))
    }))
    this.painted = NaN
  }

  private paint() {
    const { picks, pixels, inks } = this
    if (!picks || !this.image) return
    const turn = ((Math.round((-this.turn / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS
    if (turn === this.painted) return
    this.painted = turn
    pixels.fill(0)
    const { at, table, turn: turns, row, shade } = picks
    for (let i = 0; i < at.length; i++) {
      const ink = table[i]![row[i]! + ((turns[i]! + turn) % TURNS)]!
      if (ink === EMPTY) continue
      const [stuff, tone] = [Math.floor((ink - 1) / TONES), (ink - 1) % TONES]
      pixels[at[i]!] = inks[stuff]![Math.max(0, Math.min(TONES - 1, tone + shade[i]!))]!
    }
    this.sheet.ctx.putImageData(this.image, 0, 0)
  }

  draw(ctx: Ctx, left: number, top: number) {
    if (!this.wheel || !this.inks.length) return
    this.paint()
    ctx.drawImage(this.sheet.canvas, this.wheel.x - this.wheel.radius - 2 - left, this.wheel.y - this.high - top)
  }
}

function blend(from: string, to: string, share: number): RGB {
  const [a, b] = [from, to].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))) as [number[], number[]]
  return a.map((value, i) => value + (b[i]! - value) * share) as unknown as RGB
}
