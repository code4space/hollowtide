import { makeSheet, type Spot } from '../../../stage/canvas'
import { FRAME, type CreatureArt } from '../../../stage/creature'
import { TURN } from '../../../stage/strokes'

const FLOOR = FRAME - 2
const SOLID = 100

// Which dots belong to the body, seen from the ground between its feet
function solidOf(body: CreatureArt) {
  const { ctx } = makeSheet(FRAME, FRAME)
  body.draw(ctx, FRAME / 2, FLOOR)
  const { data } = ctx.getImageData(0, 0, FRAME, FRAME)
  return (x: number, y: number) => {
    const [px, py] = [Math.round(x + FRAME / 2), Math.round(y + FLOOR)]
    return px >= 0 && py >= 0 && px < FRAME && py < FRAME && data[(py * FRAME + px) * 4 + 3]! > SOLID
  }
}

// Points on the outline, all the way round, and points inside of it
export function outlineOf(body: CreatureArt, count: number, inner: number, random: () => number): { edge: Spot[]; inside: Spot[] } {
  const isSolid = solidOf(body)
  const middle = body.tall * 0.52
  const edge = Array.from({ length: count }, (_, i): Spot => {
    const angle = (i / count) * TURN - Math.PI / 2
    for (let reach = 70; reach > 4; reach--) {
      const spot: Spot = [Math.cos(angle) * reach, Math.sin(angle) * reach - middle]
      if (isSolid(...spot)) return spot
    }
    return [0, -middle]
  })
  const inside: Spot[] = []
  for (let tries = 0; inside.length < inner && tries < inner * 20; tries++) {
    const spot: Spot = [(random() - 0.5) * body.half * 2, -random() * body.tall]
    if (isSolid(...spot)) inside.push(spot)
  }
  return { edge, inside }
}

// Where its eyes are, and how large a window they need
export function gazeOf(body: CreatureArt): { x: number; y: number; wide: number; high: number } {
  const { ctx } = makeSheet(FRAME, FRAME)
  body.drawEyes(ctx, FRAME / 2, FLOOR)
  const { data } = ctx.getImageData(0, 0, FRAME, FRAME)
  const box = { left: FRAME, right: 0, top: FRAME, low: 0 }
  for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) {
    if (data[(y * FRAME + x) * 4 + 3]! <= SOLID) continue
    Object.assign(box, { left: Math.min(box.left, x), right: Math.max(box.right, x), top: Math.min(box.top, y), low: Math.max(box.low, y) })
  }
  if (box.right < box.left) return { x: 0, y: -body.tall * 0.7, wide: 16, high: 6 }
  return { x: (box.left + box.right + 1) / 2 - FRAME / 2, y: (box.top + box.low + 1) / 2 - FLOOR, wide: box.right - box.left + 1, high: box.low - box.top + 1 }
}
