import { hex } from '../../kit/color.ts'
import type { Canvas } from '../../kit/png.ts'
import { faded, frame, INK, PAPER, streaks, tile, type Paint, type Spot } from '../kit.ts'

const PERIOD = 160
export const PAPER_SLICE = { top: 8, right: 8, bottom: 10, left: 8 }
const SIZE = { width: 16 + PERIOD, height: 18 + PERIOD }
const SEGMENT = 8
// The box ends here, so nothing of it shows behind the fold
const FOLD = 6

interface Tones { rim: Paint; shade: Paint; tick: Paint; blank: Paint; ink: Paint; under: Paint }
const PLAIN: Tones = { rim: PAPER[5]!, shade: PAPER[2]!, tick: PAPER[1]!, blank: PAPER[3]!, ink: INK, under: hex('#e3cb97') }
const LIT: Tones = { rim: PAPER[5]!, shade: hex('#d8942d'), tick: hex('#d8942d'), blank: hex('#ffcf73'), ink: hex('#5a3208'), under: hex('#ffcf73') }

const NICKS: Record<Spot['side'], readonly (readonly [number, number])[]> = {
  top: [[31, 34], [35, 36], [118, 119]], left: [[70, 72], [131, 132]], right: [[29, 31], [104, 107]], bottom: [[62, 63], [64, 67], [141, 143]],
}
const worn = ({ x, y, side, left, right, top, bottom }: Omit<Spot, 'depth'>) => {
  if (Math.min(left, right) < 9 && Math.min(top, bottom) < 9) return 0
  const along = side === 'top' || side === 'bottom' ? x : y
  return NICKS[side].some(([from, to]) => along >= from && along <= to) ? 1 : 0
}

// The scale printed around every sea chart
const scale = ({ x, y, side }: Spot, { tick, blank }: Tones) => {
  const along = side === 'top' || side === 'bottom' ? x : y
  return Math.floor(along / SEGMENT) % 2 ? tick : blank
}

function fold({ right, bottom }: Spot, tones: Tones): Paint | undefined {
  if (right > FOLD || bottom > FOLD) return right <= FOLD + 1 && bottom <= FOLD + 1 ? faded(INK, 0.16) : undefined
  if (right === FOLD || bottom === FOLD) return PAPER[0]!
  return right + bottom === FOLD + 1 ? tones.rim : tones.under
}

const mark = ({ left, right, top, bottom }: Spot): Paint | undefined => {
  const [x, y] = [Math.min(left, right), Math.min(top, bottom)]
  if (x < 2 || y < 2 || x > 4 || y > 4) return undefined
  return x === 3 && y === 3 ? PAPER[5]! : PAPER[0]!
}

const sheet = (tones: Tones): Canvas => frame({ ...SIZE, cuts: [2, 2, FOLD, 2], worn }, (spot) => {
  const { depth, side, left, right, top, bottom } = spot
  if (depth === 0) return tones.ink
  const corner = fold(spot, tones) ?? mark(spot)
  if (corner) return corner
  if (depth === 1 && Math.min(left, right, top, bottom) < 2) return side === 'top' || side === 'left' ? tones.rim : tones.shade
  return Math.min(left, right, top, bottom) === 2 ? scale(spot, tones) : null
})

const fibres = streaks('paper', 64, 64, 24, [1, 1, 2], [1, 4])
export const grain = () => tile(64, 64, (x, y) => {
  if (x === 0 || y === 0) return (x + y) % 2 ? null : faded(PAPER[1]!, 0.16)
  const fibre = fibres(x, y)
  if (fibre === 1) return faded(PAPER[2]!, 0.24)
  return fibre === 2 ? faded(PAPER[5]!, 0.7) : null
})

export const paper = () => sheet(PLAIN)
export const paperLit = () => sheet(LIT)
