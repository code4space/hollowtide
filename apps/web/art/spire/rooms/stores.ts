import { hex } from '../../kit/color.ts'
import { barrel, crate } from '../../scenes/kit/built.ts'
import { bell } from '../../scenes/kit/landmarks.ts'
import { pick } from '../../scenes/kit/color.ts'
import { curve, type Point } from '../../scenes/kit/layer.ts'
import { BRASS, CLOTHS, INK, IRON, PAPER, ROPE, WOOD } from '../palette.ts'
import type { Room } from '../room.ts'
import { anchor, candle, coil, gear, hangLamp, sack, standLamp, table } from '../things.ts'

export function bells(room: Room) {
  const { ground } = room
  room.window(20, 45, 6, 17)
  // Beam that carries the peal
  room.rect(36, 0, 3, ground, (x) => WOOD[x === 36 ? 4 : 1]!)
  room.rect(94, 0, 3, ground, (x) => WOOD[x === 94 ? 3 : 1]!)
  room.rect(32, 26, 69, 3, (_x, y) => WOOD[y === 26 ? 5 : y === 27 ? 3 : 1]!)
  room.shade(35, 5)
  room.shade(93, 5)
  for (const [x, size] of [[52, 18], [72, 13], [86, 9]] as const) {
    room.rect(x - 1, 28, 2, 4, IRON[1]!)
    bell(room, x, 32, size, BRASS)
  }
  room.line(curve([[52, 50], [56, 53], [64, 55], [70, 57]], 6), ROPE[1]!)
  coil(room, 68, ground, 11)
  // One that cracked
  bell(room, 24, 48, 9, BRASS.slice(0, 5))
  room.line([[25, 57], [23, 54], [25, 52], [24, 50]], INK)
  hangLamp(room, 44, 30, 32)
}

export function crates(room: Room) {
  const { ground } = room
  room.window(22, 46, 6, 17)
  room.shade(38, 62)
  crate(room, 40, ground, 17, WOOD)
  crate(room, 58, ground, 14, WOOD)
  crate(room, 45, ground - 17, 12, WOOD)
  crate(room, 60, ground - 14, 10, WOOD)
  barrel(room, 74, ground, 13, 17, WOOD, IRON[3]!)
  barrel(room, 88, ground, 11, 14, WOOD, IRON[3]!)
  sack(room, 8, ground, 13, 13, CLOTHS.sand)
  sack(room, 20, ground, 11, 10, CLOTHS.sand)
  // Tag marks, one label each
  room.rect(49, ground - 12, 5, 4, PAPER[3]!)
  room.rect(50, ground - 11, 3, 1, CLOTHS.red[2]!)
  room.rect(63, ground - 9, 4, 3, CLOTHS.blue[3]!)
  standLamp(room, 64, ground - 30, 38)
  candle(room, 93, ground - 14, 3)
  // Hoist left hanging
  room.line([[80, 0], [80, 31]], ROPE[1]!)
  gear(room, 80, 31, 3.4, 6, IRON)
  room.line([[80, 34], [80, 37], [78, 38]], IRON[4]!)
}

export function nets(room: Room) {
  const { ground } = room
  room.window(86, 45, 6, 17)
  const [top, low] = [curve([[8, 25], [26, 32], [44, 26], [60, 31], [74, 25]], 12), curve([[8, 43], [26, 53], [44, 46], [60, 52], [74, 36]], 12)]
  const at = (path: typeof top, x: number) => path.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))[1]
  // Diagonal threads between two ropes
  for (let start = -12; start <= 78; start += 6) for (const way of [-1, 1]) {
    const thread = Array.from({ length: 13 }, (_, i): Point => {
      const x = Math.min(74, Math.max(8, start + way * i * 1.7))
      return [x, at(top, x) + (at(low, x) - at(top, x)) * (i / 12)]
    }).filter(([x]) => x > 8 && x < 74)
    if (thread.length > 1) room.line(thread, ROPE[0]!)
  }
  room.line(top, ROPE[2]!, 1.6)
  room.line(low, ROPE[1]!)
  top.forEach(([x, y], i) => {
    if (i % 5 === 2) room.rect(x - 1, y - 1, 3, 3, (px) => CLOTHS.red[px < x ? 3 : 2]!)
  })
  for (const [x, y, r] of [[33, 47, 3.4], [41, 43, 2.6], [57, 47, 3]] as const) {
    room.ellipse(x, y, r, r, (px, py) => pick(CLOTHS.green, 0.62 - (px - x + py - y) / (r * 3)))
    room.dot(x - 1, y - 1, PAPER.at(-1)!)
  }
  anchor(room, 20, 34, 24)
  // Oars against the wall
  for (const [x, lean] of [[70, 5], [76, 4]] as const) {
    room.line([[x, ground - 1], [x + lean, 28]], WOOD[4]!, 1.6)
    room.poly([[x + lean - 2, 34], [x + lean - 1, 25], [x + lean + 2, 25], [x + lean + 2, 34]], CLOTHS.sand[3]!)
    room.rect(x + lean - 1, 28, 3, 2, CLOTHS.red[2]!)
  }
  barrel(room, 44, ground, 13, 14, WOOD, IRON[3]!)
  room.poly([[45, ground - 15], [49, ground - 20], [52, ground - 14]], hex('#9ec7cf'))
  room.poly([[51, ground - 14], [54, ground - 19], [56, ground - 14]], hex('#6fa0b4'))
  coil(room, 30, ground, 10)
  hangLamp(room, 64, 32, 36)
}

export function lamps(room: Room) {
  const { ground } = room
  room.window(18, 46, 6, 17)
  // A rack of lanterns nobody has claimed
  for (const x of [34, 78]) room.rect(x, 25, 2, ground - 25, (px) => WOOD[px === x ? 4 : 1]!)
  for (const y of [38, 49]) {
    room.rect(33, y, 48, 1, WOOD[5]!)
    room.rect(33, y + 1, 48, 1, WOOD[2]!)
  }
  ;[40, 49, 58, 67, 74].forEach((x, i) => {
    standLamp(room, x, i % 2 ? 32 : 31, i === 2 ? 30 : 12)
    if (i !== 3) standLamp(room, x, 43, 12)
  })
  for (const [x, y] of [[90, 30], [98, 37], [27, 28]] as const) hangLamp(room, x, y, 24)
  room.shade(34, 48)
  // Oil, rag and a broken lamp
  room.rect(84, ground - 9, 9, 9, (x) => pick(IRON, 0.9 - (x - 84) / 12))
  room.rect(86, ground - 11, 4, 2, IRON[3]!)
  room.line([[92, ground - 6], [97, ground - 11]], IRON[3]!)
  room.sprite(['..i..', '.iii.', 'iggGi', 'igggi', 'igggi', '.iii.'], { i: IRON[1]!, g: IRON[4]!, G: IRON[3]! }, 50, ground - 7)
  table(room, 38, ground, 10, 5)
}
