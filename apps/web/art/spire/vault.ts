import { pick } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { BRASS, CLOTHS, INK, WOOD } from './palette.ts'
import { Room } from './room.ts'

// Dark shelf behind the reward text
export function vault() {
  const room = new Room(84, false, 21)
  room.finish()
  room.rect(114, 0, 15, 84, INK)
  for (const x of [116, 125]) room.rect(x, 0, 2, 84, (px) => WOOD[px === x ? 3 : 1]!)
  for (let y = 2; y < 84; y += 6) {
    room.rect(118, y, 7, 1, WOOD[4]!)
    room.rect(118, y + 1, 7, 1, WOOD[1]!)
  }
  return room
}

export function treasure(open: boolean) {
  const layer = new Layer(28, 22)
  const [left, base] = [3, 21]
  if (open) layer.poly([[left + 1, 10], [left + 3, 2], [left + 21, 2], [left + 22, 10]], (x, y) => (y < 4 || x < left + 3 || x > left + 19 ? WOOD[4]! : WOOD[0]!))
  else {
    for (const [x, y, ink] of [[1, 20, 4], [26, 20, 3], [25, 19, 5], [0, 20, 5]] as const) layer.rect(x, y, 2, 1, BRASS[ink]!)
    layer.fill(left, 4, left + 21, 11, (x, y) => (y < 4 + Math.max(0, 2 - Math.min(x - left, left + 21 - x)) ? undefined : pick(WOOD, 1 - (y - 4) / 12)))
  }
  layer.rect(left, 10, 22, base - 10, (x, y) => pick(WOOD, 0.74 - (x - left) / 60 - ((y - 10) % 4 === 3 ? 0.2 : 0)))
  layer.rect(left, 10, 22, 2, (_x, y) => BRASS[y === 10 ? 4 : 1]!)
  for (const x of [left + 2, left + 17]) layer.rect(x, open ? 10 : 4, 3, base - (open ? 10 : 4), (px) => BRASS[px === x ? 4 : 2]!)
  if (open) layer.rect(left + 5, 9, 12, 1, CLOTHS.red[2]!)
  else {
    layer.rect(left + 9, 9, 4, 5, (x, y) => BRASS[x === left + 9 || y === 9 ? 5 : 3]!)
    layer.rect(left + 10, 11, 2, 2, INK)
  }
  layer.outline(INK)
  return layer
}
