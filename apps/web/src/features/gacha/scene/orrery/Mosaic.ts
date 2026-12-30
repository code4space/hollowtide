import { bayer, clamp, makeSheet, type Ctx, type RGB, type Sheet, type Spot } from '../../../../stage/canvas'
import type { Element } from '@hollowtide/contracts'
import { Beat } from './Beat'
import { CORE, FLOOR, laidAt, LEANS, MIDDLE } from './space'

const { sin, exp, floor, ceil, hypot, max, min, round } = Math

// Where the light of the lens meets the floor
export interface Pool { at: Spot; reach: number; color: RGB; element: Element | null; power: number }
export interface Lights {
  color: RGB
  // How many of the four arms are lit, with the part of the next one
  arms: number
  power: number
  // A brighter share that runs around, in turns
  spin: number
  chase: number
}

const [LEFT, TOP] = [-ceil(FLOOR * 0.91), MIDDLE - ceil(FLOOR * LEANS * 0.91)]
const [WIDE, HIGH] = [-LEFT * 2 + 1, (MIDDLE - TOP) * 2 + 1]
const STEPS = 7
// Of the arm, where the light arrives
const HEAD = 0.1

interface Stones { count: number; index: Uint32Array; x: Int16Array; y: Int16Array; arm: Uint8Array; along: Float32Array; across: Float32Array; luck: Float32Array; angle: Float32Array; soft: Float32Array }
function gather(): Stones {
  const all: number[][] = []
  for (let py = 0; py < HIGH; py++) for (let px = 0; px < WIDE; px++) {
    const { reach, angle, stone } = laidAt(px + LEFT, py + TOP)
    if (stone) all.push([py * WIDE + px, px + LEFT, py + TOP, stone.arm, reach < CORE ? 0 : stone.along, stone.across, stone.luck, angle])
  }
  const row = (k: number) => all.map((stone) => stone[k]!)
  return {
    count: all.length, index: Uint32Array.from(row(0)), x: Int16Array.from(row(1)), y: Int16Array.from(row(2)), arm: Uint8Array.from(row(3)),
    along: Float32Array.from(row(4)), across: Float32Array.from(row(5)), luck: Float32Array.from(row(6)), angle: Float32Array.from(row(7)),
    // Between two steps it is woven
    soft: Float32Array.from(all, ([, x, y]) => (bayer(x!, y!) - 0.5) / STEPS),
  }
}
let known: Stones | null = null

// How the light of an element moves over the stones, around 1
function movesLike(element: Element | null, angle: number, far: number, luck: number, time: number): number {
  if (element === 'gale') return 0.42 + max(0, sin(angle * 3 + far * 5 - time * 2.6)) * 1.1
  if (element === 'spark') return (luck * 97 + floor(time * 9) * 0.37) % 1 > 0.8 ? 1.9 : 0.62
  if (element === 'lumen') return 0.7 + sin(time * 1.1 + luck * 40) * 0.5
  return 0.8 + sin(time * 0.7 + luck * 9) * 0.16
}

// The galaxy in the floor. Only its stones shine, never the slate between them
export class Mosaic {
  private readonly sheet: Sheet = makeSheet(WIDE, HIGH)
  private readonly image: ImageData
  private readonly pixels: Uint32Array
  private readonly stones: Stones
  private readonly beat = new Beat()

  constructor() {
    this.image = this.sheet.ctx.createImageData(WIDE, HIGH)
    this.pixels = new Uint32Array(this.image.data.buffer)
    this.stones = known ??= gather()
  }

  draw(ctx: Ctx, x: number, y: number, { color, arms, power, spin, chase }: Lights, pool: Pool, time: number, isCrowded = false) {
    if (power < 0.03 && pool.power < 0.03) return this.beat.renew()
    if (this.beat.take(time, isCrowded)) this.paint({ color, arms, power, spin, chase }, pool, time)
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(this.sheet.canvas, round(x) + LEFT, round(y) + TOP)
    ctx.globalCompositeOperation = 'source-over'
  }

  private paint({ color, arms, power, spin, chase }: Lights, pool: Pool, time: number) {
    const { count, index, x: sx, y: sy, arm, along, across, luck, angle, soft } = this.stones
    const { pixels } = this
    const [r, g, b] = color
    const [pr, pg, pb] = pool.color
    const [px, py] = pool.at
    const flat = pool.reach * LEANS
    for (let i = 0; i < count; i++) {
      const lit = min(1, arms - arm[i]!)
      const behind = lit * (1 + HEAD) - along[i]!
      let own = 0
      if (behind > 0 && lit > 0) {
        own = power * (0.36 + across[i]! * 0.5 + sin(time * 2.2 + luck[i]! * 40) * 0.12)
        if (behind < HEAD) own = power * 1.25
        else if (chase > 0) own += chase * max(0, sin(angle[i]! * 2 - spin * 6.283)) ** 6
      }
      let shed = 0
      if (pool.power > 0.02) {
        const far = hypot((sx[i]! - px) / pool.reach, (sy[i]! - py) / flat)
        if (far < 1.9) shed = pool.power * exp(-far * far * 1.3) * movesLike(pool.element, angle[i]!, far, luck[i]!, time)
      }
      const lay = round(clamp(own + soft[i]!) * STEPS) / STEPS
      const fell = round(clamp(shed + soft[i]!) * STEPS) / STEPS
      const hot = own > 0.86 ? (own - 0.86) * 160 : 0
      pixels[index[i]!] = lay + fell <= 0 ? 0 : (255 << 24 | min(255, b * lay + pb * fell + hot) << 16 | min(255, g * lay + pg * fell + hot) << 8 | min(255, r * lay + pr * fell + hot)) >>> 0
    }
    this.sheet.ctx.putImageData(this.image, 0, 0)
  }
}
