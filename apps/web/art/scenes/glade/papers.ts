import { hex } from '../../kit/color.ts'
import { Canvas } from '../../kit/png.ts'
import { BRASS, faded, frame, INK, PAPER, put, ROPE, sprite, type Paint, type Spot } from '../../ui/kit.ts'
import { tones } from '../kit/color.ts'
import { saveImage } from '../title/sheet.ts'

const save = (name: string, canvas: Canvas) => saveImage(`glade/${name}`, canvas.width, canvas.height, (layer) => layer.paste(canvas, 0, 0))

// The hole stays near the top when the label grows. Slices 8, 4, 3, 16
const TAG = { width: 36, height: 12 }
const LEFT = 4
const EYELET = ['.aa.', 'aoob', 'aoob', '.bb.']
const STRING = ['.rr.....', 'r..rr...', 'r....bb.', 'b....bb.', '.bbbb...']
function tag(): Canvas {
  const label = frame({ width: TAG.width - LEFT, height: TAG.height, cuts: [4, 1, 1, 4], shadow: 1 }, ({ depth, side, bottom }) => {
    if (depth === 0) return INK
    if (depth === 1) return side === 'top' || side === 'left' ? PAPER[5]! : bottom === 1 ? PAPER[2]! : PAPER[3]!
    return PAPER[4]!
  })
  const whole = new Canvas(TAG.width, TAG.height)
  whole.paste(label, LEFT, 0)
  sprite(EYELET, { a: hex('#dc9a78'), b: hex('#b5694f'), o: INK }, whole, LEFT + 3, 3)
  return sprite(STRING, { r: ROPE[3]!, b: ROPE[1]! }, whole, 1, 2)
}

// Torn from a longer sheet, one tack holds it. Slices 12, 10, 9, 12
const SLIP = { width: 64, height: 43 }
const TORN = [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 2, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 2, 1, 0, 0, 0, 0]
const TACK = ['.aab.', 'aabbc', 'abbcc', 'bbccd', '.cdd.']
const slipSpot = ({ side, x }: Omit<Spot, 'depth'>) => (side === 'bottom' ? TORN[x % TORN.length]! : 0)
const FOLD = 7
function slip(): Canvas {
  const canvas = frame({ ...SLIP, cuts: [1, FOLD, 1, 1], worn: slipSpot }, ({ depth, side, top, right, bottom }): Paint => {
    if (depth === 0) return INK
    // The free corner hangs forward
    if (right <= FOLD && top <= FOLD) return right === FOLD || top === FOLD ? PAPER[1]! : right + top === FOLD + 1 ? PAPER[5]! : PAPER[3]!
    if (right <= FOLD + 1 && top <= FOLD + 1) return PAPER[3]!
    if (depth === 1) return side === 'top' || side === 'left' ? PAPER[5]! : side === 'bottom' ? PAPER[2]! : PAPER[3]!
    return depth === 2 && bottom < 6 ? PAPER[3]! : PAPER[4]!
  })
  for (const [x, y] of [[6, 8], [7, 8], [8, 8], [9, 7], [9, 6], [8, 7]] as const) put(canvas, x, y, PAPER[2]!)
  return sprite(TACK, { a: hex('#ffc0a8'), b: hex('#e2604e'), c: hex('#b8362a'), d: hex('#6e1f28') }, canvas, 4, 3)
}

// A seat for a small portrait. Slices 6, 6, 8, 6
const SEAT = { width: 24, height: 26 }
const LEATHER = tones('#160e20', '#33202f', '#4c2f36', '#69423c', '#875a46')
const IRON = tones('#251c38', '#4a3d5c', '#6f6078', '#94849a', '#c9bcc4')
const bright = ({ side }: Spot) => side === 'top' || side === 'left'
const corner = ({ left, right, top, bottom }: Spot) => [Math.min(left, right), Math.min(top, bottom)] as const

const waiting = () => frame(SEAT, (spot) => {
  const { depth, side } = spot
  const [x, y] = corner(spot)
  if (depth === 0) return LEATHER[0]!
  if (depth < 4 && x + y < 7 && x < 5 && y < 5) return x === 2 && y === 2 ? IRON[4]! : depth === 1 ? IRON[bright(spot) ? 3 : 1]! : x + y === 6 ? LEATHER[0]! : IRON[2]!
  if (depth === 1) return LEATHER[bright(spot) ? 4 : 2]!
  if (depth === 2) return LEATHER[bright(spot) ? 3 : 1]!
  if (depth === 3) return LEATHER[0]!
  return depth === 4 && side === 'top' ? hex('#150f26') : hex('#1c1430')
})
const chosen = () => frame(SEAT, (spot) => {
  const { depth, side } = spot
  const [x, y] = corner(spot)
  if (depth === 0) return BRASS[0]!
  if (depth < 4 && x + y < 7 && x < 5 && y < 5) return x === 2 && y === 2 ? BRASS[0]! : depth === 1 ? BRASS[bright(spot) ? 6 : 3]! : x + y === 6 ? BRASS[1]! : BRASS[5]!
  if (depth === 1) return BRASS[bright(spot) ? 6 : 2]!
  if (depth === 2) return BRASS[bright(spot) ? 4 : 3]!
  if (depth === 3) return BRASS[0]!
  return depth === 4 && side === 'top' ? hex('#2a2450') : hex('#3b3468')
})
const gone = () => frame({ ...SEAT, shadow: 0, height: SEAT.height - 2 }, ({ depth, side, x, y }) => {
  const along = side === 'top' || side === 'bottom' ? x : y
  if (depth === 1) return along % 4 < 2 ? faded(IRON[3]!, 0.7) : faded(LEATHER[0]!, 0.35)
  return depth === 0 ? null : faded(LEATHER[0]!, 0.35)
})

export function drawPapers() {
  save('tag', tag())
  save('slip', slip())
  const seats = { waiting: waiting(), chosen: chosen(), gone: gone() }
  for (const [name, canvas] of Object.entries(seats)) saveImage(`glade/seat-${name}`, SEAT.width, SEAT.height, (layer) => layer.paste(canvas, 0, 0))
}
