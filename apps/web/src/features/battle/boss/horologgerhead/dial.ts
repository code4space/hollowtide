import type { Frame } from '../../frame'
import type { Look, Overlay, OverlayNow, Point } from '../types'

export const FIRST = 3
export const LAST = 12
// Where the hand waits with so many rounds behind it. The last stop is hardly any time at all
export const STOPS = { 1: [3, 6, 9, 11.5], 2: [4, 8, 11.5] } as const

export type Way = 'runs' | 'strikes' | 'whirls' | 'chokes' | 'hangs' | 'sleeps'
export interface Dial {
  way: Way
  // Where the great hand is, as a number of the dial
  hand: number
  // Numbers that light up one by one, null while it only turns back
  lit: number | null
  // Rounds it still has to go
  stops: number[]
  raised: boolean
}

export function dialOf({ battle, unit, phase, asleep }: Look, frame?: Frame): Dial {
  const { gauge = null } = battle.boss ?? {}
  const act = frame?.boss?.act
  const raised = Boolean(battle.boss?.omen || unit.intent?.raised)
  if (asleep || frame?.boss?.moment === 'sinks') return { way: 'sleeps', hand: FIRST, lit: null, stops: [], raised: false }
  if (phase === 3) {
    const strokes = Math.min(gauge?.value ?? 0, LAST - FIRST)
    return { way: act === 'chokes' ? 'chokes' : 'runs', hand: FIRST + strokes, lit: strokes, stops: [], raised }
  }
  const all = STOPS[phase]
  const gone = (gauge?.value ?? 0) % all.length
  const dial = { hand: all[gone]!, lit: null, stops: all.slice(gone + 1).filter((stop) => stop < 11), raised }
  if (act === 'strikes') return { ...dial, way: 'strikes', hand: LAST, stops: [] }
  if (act === 'whirls' || act === 'winds') return { ...dial, way: 'whirls' }
  if (act === 'chokes') return { ...dial, way: 'chokes' }
  return { ...dial, way: unit.broken || !gauge ? 'hangs' : 'runs' }
}

const TICK = 80
const MOVES = { runs: 420, strikes: 160, whirls: 1100, chokes: 0, hangs: 2600, sleeps: 2100 } as const
const share = (ms: number, lasts: number) => Math.min(1, ms / lasts)
// Falls past the bottom and swings out
const hanging = (from: number, ms: number) => {
  if (ms === Infinity) return 6
  const drop = share(ms, 320)
  return drop < 1 ? from + (6 - from) * drop * drop : 6 + Math.sin((ms - 320) / 230) * 1.7 * Math.exp(-(ms - 320) / 900)
}
// Where the great hand is right now. Below 0 it has gone round backwards
export function handAt(dial: Dial, before: Dial | null, ms: number): number {
  const from = before?.hand ?? dial.hand
  const t = share(ms, MOVES[dial.way] || 1)
  switch (dial.way) {
    case 'whirls': return from + (dial.hand - 2 * LAST - from) * (1 - (1 - t) ** 2)
    case 'chokes': return from + (ms < 500 ? Math.sin(ms / 26) * 0.22 : 0)
    case 'hangs': return hanging(from, ms)
    case 'sleeps': return t === 1 ? LAST + FIRST : from + (LAST + FIRST - from) * t
    default: {
      // Back to the beginning, the way it came
      if (dial.lit !== null && dial.hand < from) return from + (dial.hand - from) * share(ms, 900)
      if (t === 1) return dial.hand
      return from + (dial.hand - from) * Math.min(1.12, 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2)
    }
  }
}
// It has held on to four for forty years, and only sleep takes it further
const hourAt = (hand: number, { way }: Dial) => (way === 'sleeps' ? FIRST + hand / LAST : Math.max(2.4, FIRST + Math.min(hand, LAST) / LAST))

const GLYPHS = { I: ['#', '#', '#', '#', '#', '#', '#'], V: ['#.#', '#.#', '#.#', '#.#', '#.#', '.#.', '.#.'], X: ['#.#', '#.#', '.#.', '.#.', '.#.', '#.#', '#.#'] } as const
export const NUMBERS = ['', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const
// Dots of a number around its own middle
const dotsOf = (number: string): Point[] => {
  let left = 0
  const dots: Point[] = []
  for (const letter of number as Iterable<keyof typeof GLYPHS>) {
    GLYPHS[letter].forEach((row, y) => [...row].forEach((dot, x) => { if (dot === '#') dots.push([left + x, y - 3]) }))
    left += GLYPHS[letter][0].length + 1
  }
  const half = Math.floor((left - 1) / 2)
  return dots.map(([x, y]) => [x - half, y])
}
const DOTS = NUMBERS.map(dotsOf)

type Ink = readonly [r: number, g: number, b: number]
// The three tones of each glass, see GLASS in art/sleepers/horologgerhead/skins.ts
export const GLASS_TONES: readonly Ink[] = [
  [251, 226, 165], [255, 247, 202], [227, 187, 119], [255, 236, 187], [255, 252, 225], [239, 201, 133],
  [51, 98, 159], [63, 118, 183], [39, 78, 136], [203, 235, 238], [241, 255, 253], [148, 193, 212],
]
const INKS = {
  day: { number: [92, 52, 62], worn: [206, 172, 124], hand: [58, 28, 54], edge: [255, 247, 214], gone: [236, 170, 96], stop: [200, 40, 60], hour: [122, 70, 66] },
  night: { number: [74, 138, 214], worn: [74, 138, 214], hand: [255, 211, 106], edge: [14, 38, 88], gone: [58, 126, 206], stop: [255, 90, 80], hour: [214, 156, 76] },
} as const satisfies Record<string, Record<string, Ink>>
const LIT: Ink = [255, 246, 200]
const HALO: Ink = [240, 160, 52]

const FAR = 0.78
const TURN = Math.PI * 2
// How near a spot is to a hand that points at an angle, 0 on it, null beyond
function onHand(u: number, v: number, angle: number, { long, wide, spade }: { long: number; wide: number; spade: number }) {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
  const [along, aside] = [u * sin + v * cos, Math.abs(u * cos - v * sin)]
  if (along < -0.16 || along > long) return false
  if (Math.hypot(along - spade, aside) < wide * 1.9) return true
  return aside < wide * (along > spade ? 1 - (along - spade) / (long - spade) * 0.8 : 0.62)
}
const GREAT = { long: 0.84, wide: 0.075, spade: 0.56 }
const SMALL = { long: 0.52, wide: 0.075, spade: 0.34 }
const EDGE = 0.034
const wider = ({ long, wide, spade }: typeof GREAT) => ({ long: long + EDGE, wide: wide + EDGE, spade })

const isInk = (data: Uint8ClampedArray, i: number, [r, g, b]: Ink) => Math.abs(data[i]! - r) + Math.abs(data[i + 1]! - g) + Math.abs(data[i + 2]! - b) < 9
// Whatever sits before the glass stays before the hands
const isGlass = (data: Uint8ClampedArray, i: number) => data[i + 3]! > 0 && GLASS_TONES.some((tone) => isInk(data, i, tone))
const mixed = (data: Uint8ClampedArray, i: number, [r, g, b]: Ink, amount: number) => {
  data[i] = data[i]! + (r - data[i]!) * amount
  data[i + 1] = data[i + 1]! + (g - data[i + 1]!) * amount
  data[i + 2] = data[i + 2]! + (b - data[i + 2]!) * amount
}

const parse = (state: string | null) => (state ? JSON.parse(state) as Dial : null)
const FRESH = 360
const blinks = (ms: number) => Math.floor(ms / 400) % 2 === 0

function paint(context: CanvasRenderingContext2D, spots: Record<string, Point>, { state, before, ms }: OverlayNow) {
  const { dial: middle, twelve, three } = spots
  const dial = parse(state)
  if (!middle || !twelve || !three || !dial) return
  const last = parse(before)
  const hand = handAt(dial, last, ms)
  const [angle, hour] = [(hand / LAST) * TURN, (hourAt(hand, dial) / LAST) * TURN]
  const [ex, ey] = [[three[0] - middle[0], three[1] - middle[1]], [twelve[0] - middle[0], twelve[1] - middle[1]]] as const
  const size = Math.ceil(Math.max(Math.hypot(...ex), Math.hypot(...ey))) + 1
  const [left, top, w] = [middle[0] - size, middle[1] - size, size * 2 + 1]
  const area = context.getImageData(left, top, w, w)
  const { data } = area
  const glass = new Uint8Array(w * w)
  for (let i = 0; i < glass.length; i++) glass[i] = isGlass(data, i * 4) ? 1 : 0
  const inks = dial.lit === null ? INKS.day : INKS.night
  const det = ex[0] * ey[1] - ex[1] * ey[0]
  const counts = dial.way === 'runs' && dial.lit === null
  const each = (draw: (u: number, v: number, i: number) => void) => {
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      if (!glass[y * w + x]) continue
      const [dx, dy] = [x - size, y - size]
      draw((dx * ey[1] - dy * ey[0]) / det, (dy * ex[0] - dx * ex[1]) / det, (y * w + x) * 4)
    }
  }
  const angleAt = (u: number, v: number) => (((Math.atan2(u, v) / TURN) % 1) + 1) % 1
  const until = ((hand / LAST) % 1 + 1) % 1
  each((u, v, i) => {
    const far = Math.hypot(u, v)
    // What is left of the time, and the rounds in it
    if (counts && far > 0.2 && far < 0.62 && angleAt(u, v) > until) mixed(data, i, inks.gone, 0.42)
    if (Math.abs(far - 0.62) < 0.012) mixed(data, i, inks.number, 0.55)
  })
  const stamp = (number: number, ink: Ink, amount: number, halo?: Ink) => {
    const a = (number / LAST) * TURN
    const [x, y] = [Math.round(size + (ex[0] * Math.sin(a) + ey[0] * Math.cos(a)) * FAR), Math.round(size + (ex[1] * Math.sin(a) + ey[1] * Math.cos(a)) * FAR)]
    const put = (px: number, py: number, color: Ink, much: number) => { if (px >= 0 && py >= 0 && px < w && py < w && glass[py * w + px]) mixed(data, (py * w + px) * 4, color, much) }
    if (halo) for (const [dx, dy] of DOTS[number]!) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const) put(x + dx + ox, y + dy + oy, halo, 0.8)
    for (const [dx, dy] of DOTS[number]!) put(x + dx, y + dy, ink, amount)
  }
  for (let number = 1; number <= LAST; number++) {
    const on = dial.lit !== null && number > FIRST && number <= hand + 0.01
    const fresh = on && number === dial.hand && ms < FRESH
    if (on) stamp(number, fresh ? [255, 255, 255] : LIT, 1, fresh ? [255, 255, 255] : HALO)
    else if (number === LAST && dial.raised) stamp(number, inks.stop, 1, dial.lit !== null && blinks(ms) ? HALO : undefined)
    else if (dial.stops.includes(number)) stamp(number, inks.stop, 1)
    // Worn smooth, it has been held for so long
    else stamp(number, number === 4 ? inks.worn : inks.number, 1)
  }
  each((u, v, i) => {
    if (onHand(u, v, hour, wider(SMALL))) mixed(data, i, onHand(u, v, hour, SMALL) ? inks.hour : inks.edge, 1)
    if (onHand(u, v, angle, wider(GREAT))) mixed(data, i, onHand(u, v, angle, GREAT) ? inks.hand : inks.edge, 1)
    const far = Math.hypot(u, v)
    if (far < 0.1) mixed(data, i, far < 0.055 ? inks.edge : inks.hand, 1)
  })
  context.putImageData(area, left, top)
}

// Nothing changes any more after this long
const MOVING = { runs: 1000, strikes: 200, whirls: 1200, chokes: 520, hangs: 4600, sleeps: 2200 } as const
export const DIAL: Overlay = {
  state: (look, frame) => JSON.stringify(dialOf(look, frame)),
  step: ({ state, ms }) => {
    const { way, raised, lit } = parse(state)!
    const pulse = raised && lit !== null && ms !== Infinity ? `${blinks(ms)}` : ''
    return `${state} ${ms < MOVING[way] ? Math.floor(ms / TICK) : 'done'} ${pulse}`
  },
  draw: paint,
}
