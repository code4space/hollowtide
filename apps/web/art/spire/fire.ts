import { hex } from '../kit/color.ts'
import type { Ramp } from '../scenes/kit/color.ts'
import { Layer, type Point } from '../scenes/kit/layer.ts'

export const FIRE = [hex('#e0472c'), hex('#ff9a3c'), hex('#fff0a4')]
export const GHOST = [hex('#2456a8'), hex('#48b8e0'), hex('#e2fff4')]

const FRAME = { width: 14, height: 18, count: 4 }

// Four frames side by side
export function fire(inks: Ramp) {
  const sheet = new Layer(FRAME.width * FRAME.count, FRAME.height)
  for (let frame = 0; frame < FRAME.count; frame++) {
    const turn = (frame / FRAME.count) * Math.PI * 2
    const [sway, tall] = [Math.sin(turn), 14 + Math.cos(turn) * 2]
    const x = frame * FRAME.width + 7
    const tongue = (half: number, long: number, lean: number): Point[] => [
      [x - half, 18], [x - half - 0.6, 18 - long * 0.36], [x - half * 0.4 + lean * 0.4, 18 - long * 0.62], [x + lean, 18 - long], [x + half * 0.5 + lean * 0.4, 18 - long * 0.56], [x + half + 0.6, 18 - long * 0.38], [x + half, 18],
    ]
    sheet.poly(tongue(4, tall, sway * 2), inks[0]!)
    sheet.poly(tongue(2.8, tall * 0.72, sway * 1.4), inks[1]!)
    sheet.poly(tongue(1.4, tall * 0.42, sway * 0.6), inks[2]!)
    // A spark lets go
    sheet.dot(x + (frame % 2 ? 4 : -4) + sway, 6 - (frame % 3) * 2, inks[1]!)
  }
  return sheet
}
