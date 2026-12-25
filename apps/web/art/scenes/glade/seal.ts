import { hex } from '../../kit/color.ts'
import { noise } from '../kit/chance.ts'
import { pick, tones } from '../kit/color.ts'
import { Layer, type Point } from '../kit/layer.ts'
import { saveImage } from '../title/sheet.ts'
import { BARK, INK } from './palette.ts'

const SIZE = 26
const [MID, RIM] = [12.5, 12.9]
const TIDE = tones('#2f7f7a', '#78d6be', '#d6fff0')
const STEPS = 160
// Turns the same way as the carving in the tree
const SPIRAL = Array.from({ length: STEPS }, (_, i): Point => {
  const t = i / (STEPS - 1)
  const [angle, reach] = [t * 13.03, 0.7 + t * 7.9]
  return [MID + Math.cos(angle) * reach, MID + Math.sin(angle) * reach]
})

function seal(share: number): Layer {
  const layer = new Layer(SIZE, SIZE)
  layer.ellipse(MID, MID, RIM, RIM, (x, y) => {
    const [dx, dy] = [x - MID, y - MID]
    const reach = Math.hypot(dx, dy)
    const light = (-dx * 0.6 - dy * 0.8) / (reach || 1)
    if (reach > 11.9) return INK
    if (reach > 10.4) return pick(BARK, 0.52 + light * 0.34)
    if (reach > 9.7) return light > 0 ? BARK[1]! : BARK[3]!
    return pick(BARK, 0.55 - (dx + dy) / 130 + (noise(reach / 1.3, Math.atan2(dy, dx), 6) - 0.5) * 0.2)
  })
  const groove = new Map<string, number>()
  SPIRAL.forEach(([x, y], i) => {
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      const key = `${Math.round(x - 0.5) + dx},${Math.round(y - 0.5) + dy}`
      if (!groove.has(key)) groove.set(key, (i / STEPS) ** 2)
    }
  })
  for (const [key, t] of groove) {
    const [x, y] = key.split(',').map(Number) as [number, number]
    const [inner, lit] = [groove.has(`${x - 1},${y}`) && groove.has(`${x},${y - 1}`), t < share]
    layer.dot(x, y, lit ? TIDE[inner ? 1 : 0]! : BARK[inner ? 1 : 0]!)
    for (const [ex, ey] of [[x + 1, y], [x, y + 1]] as const) if (!groove.has(`${ex},${ey}`)) layer.dot(ex, ey, lit ? hex('#8f8a78') : BARK[6]!)
  }
  // The light is brightest where it has got to
  if (share && share < 1) {
    const [x, y] = SPIRAL[Math.floor(Math.sqrt(share) * STEPS)]!
    layer.rect(x - 0.5, y - 0.5, 2, 2, TIDE[2]!)
  }
  return layer
}

// Dark, a quarter, half, all of it
export const drawSeal = () => saveImage('glade/seal', SIZE * 4, SIZE, (layer) => [0, 0.25, 0.5, 1].forEach((share, i) => layer.stamp(seal(share), i * SIZE, 0)))
