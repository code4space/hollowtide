import { hex } from '../../kit/color.ts'
import { Canvas } from '../../kit/png.ts'
import { frame, INK, PAPER, put, ROPE, sprite, type Paint, type Spot } from '../../ui/kit.ts'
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

export function drawPapers() {
  save('tag', tag())
  save('slip', slip())
}
