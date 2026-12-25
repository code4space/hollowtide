import { hex } from '../../kit/color.ts'
import { mix, pick } from '../../scenes/kit/color.ts'
import { curve } from '../../scenes/kit/layer.ts'
import { leaves } from '../../scenes/kit/nature.ts'
import { BRASS, CHALK, CLOTHS, INK, IRON, LEAF, PAPER, PLASTER, ROPE, SLATE, TEAL, WOOD } from '../palette.ts'
import type { Room } from '../room.ts'
import { books, candle, chest, clock, gear, hangLamp, jar, plank, standLamp, table, tally } from '../things.ts'

export function clocks(room: Room) {
  const { ground } = room
  room.window(20, 45, 6, 17)
  // Every one stopped at another time
  clock(room, 63, 34, 9, 2, 50)
  clock(room, 82, 31, 5, 7, 12, WOOD)
  clock(room, 83, 44, 4, 10, 25)
  clock(room, 49, 29, 3.4, 5, 40, CLOTHS.blue)
  room.rect(34, 26, 11, ground - 26, (x, y) => pick(WOOD, 0.72 - (x - 34) / 22 - (y % 9 === 0 ? 0.12 : 0)))
  room.poly([[32, 27], [39.5, 22], [47, 27]], WOOD[4]!)
  clock(room, 39, 32, 4, 11, 5)
  room.rect(37, 39, 5, 13, INK)
  room.line([[39, 39], [41, 47]], BRASS[3]!)
  room.ellipse(41, 48, 1.6, 1.6, BRASS[4]!)
  room.rect(33, ground - 3, 13, 3, WOOD[1]!)
  room.shade(33, 13)
  gear(room, 56, ground - 5, 5, 9)
  gear(room, 65, ground - 3, 3.4, 7, IRON)
  gear(room, 92, ground - 7, 7, 11)
  gear(room, 83, ground - 2, 2.6, 6)
  // A spring got away
  room.line(curve([[70, ground - 1], [72, ground - 5], [74, ground - 1], [76, ground - 5], [78, ground - 1]], 5), IRON[4]!)
  hangLamp(room, 73, 27, 38)
}

export function chalk(room: Room) {
  const { ground } = room
  room.window(94, 45, 5, 15)
  room.rect(26, 27, 46, 23, (x, y) => WOOD[y === 27 || x === 26 ? 5 : 2]!)
  room.rect(28, 29, 42, 19, (x, y) => SLATE[(x + y * 2) % 23 < 5 ? 2 : 1]!)
  tally(room, 31, 32, 3, CHALK)
  tally(room, 31, 40, 2, CHALK, 5)
  // Moth's drawing: the Spire and the wave
  room.sprite(['...a....', '..aa....', '..aaa...', '..a.a...', '..a.a.aa', '..a.aa..', '..a.aa.a', 'aaaaaaaa'], { a: mix(CHALK, TEAL, 0.35) }, 58, 38)
  room.rect(30, 50, 14, 1, WOOD[4]!)
  room.rect(33, 49, 3, 1, CHALK)
  room.rect(38, 49, 2, 1, CLOTHS.blue[4]!)
  const rubbed = mix(CHALK, PLASTER[2]!, 0.35)
  tally(room, 7, 30, 1, rubbed)
  tally(room, 9, 40, 1, rubbed)
  room.sprite(['a...a', '.a.a.', '..a..'], { a: rubbed }, 77, 29)
  room.sprite(['.a.a.', 'a.a.a', 'a...a', '.a.a.', '..a..'], { a: rubbed }, 78, 36)
  // Stool, blanket, a box of stubs
  table(room, 48, ground, 13, 7)
  room.rect(51, ground - 10, 7, 3, CLOTHS.red[2]!)
  room.rect(52, ground - 11, 2, 1, CHALK)
  room.rect(55, ground - 12, 1, 2, CHALK)
  room.poly([[12, ground], [15, ground - 6], [34, ground - 6], [39, ground]], (x, y) => CLOTHS.plum[(x + y) % 7 < 2 ? 4 : 2]!)
  room.ellipse(17, ground - 7, 5, 2.6, CLOTHS.sand[3]!)
  candle(room, 65, ground, 5)
  hangLamp(room, 48, 24, 40)
}

export function charts(room: Room) {
  const { ground } = room
  room.window(68, 46, 7, 18)
  for (const x of [8, 46]) room.rect(x, 25, 2, ground - 25, (px) => WOOD[px === x ? 4 : 1]!)
  const covers = [CLOTHS.red, CLOTHS.blue, CLOTHS.green, CLOTHS.sand, CLOTHS.plum]
  ;[36, 46, ground - 1].forEach((y, i) => {
    room.rect(10, y - 10, 36, 10, (_x, py) => mix(WOOD[0]!, INK, py === y - 10 ? 0.6 : 0.3))
    books(room, 11, y, i === 1 ? 22 : 33, covers, 3 + i * 5)
    room.rect(8, y, 40, 1, WOOD[5]!)
    room.rect(8, y + 1, 40, 1, WOOD[1]!)
  })
  // Globe of the five islands
  room.ellipse(39, 41, 4, 4, (x, y) => ((x * 7 + y * 5) % 11 < 4 ? CLOTHS.green : CLOTHS.blue)[x + y < 79 ? 3 : 2]!)
  room.line([[36, 45], [43, 45]], BRASS[2]!)
  table(room, 76, ground, 24, 12)
  room.poly([[75, ground - 13], [77, ground - 15], [97, ground - 15], [99, ground - 13]], PAPER[3]!)
  room.line([[80, ground - 14], [86, ground - 15], [94, ground - 14]], CLOTHS.red[2]!)
  // Telescope aimed at the wave
  for (const x of [57, 65]) room.line([[61, ground - 13], [x, ground - 1]], WOOD[3]!)
  room.line([[55, ground - 9], [69, ground - 19]], BRASS[2]!, 3)
  room.line([[55, ground - 10], [69, ground - 20]], BRASS[4]!)
  room.line([[68, ground - 20], [71, ground - 17]], BRASS[5]!, 1.6)
  candle(room, 92, ground - 15, 3)
  hangLamp(room, 54, 28, 38)
}

export function jars(room: Room) {
  const { ground } = room
  room.window(94, 45, 5, 15)
  const inks = [TEAL, hex('#f27ea6'), hex('#ffcf5c'), hex('#8fdc7a'), hex('#8c9cff')]
  // A tank with one slow lodger
  room.rect(12, ground - 25, 28, 25, IRON[1]!)
  room.fill(14, ground - 23, 37, ground - 4, (x, y) => pick([hex('#12475a'), hex('#1c6e78'), hex('#2f9b95'), hex('#5cc9b4')], (room.lit ? 0.85 : 0.5) - (y - ground + 23) / 34 + ((x * 3 + y) % 13 === 0 ? 0.12 : 0)))
  room.ellipse(26, ground - 16, 5, 4, (_x, y) => (y > ground - 14 ? undefined : mix(hex('#ffd6e8'), TEAL, 0.25)))
  for (const x of [22, 25, 28, 30]) room.line(curve([[x, ground - 14], [x + 1, ground - 11], [x - 1, ground - 8]], 4), hex('#f7a8cc'))
  for (const x of [15, 18, 34, 36]) room.line(curve([[x, ground - 5], [x + 1, ground - 9], [x, ground - 13]], 4), LEAF[3]!)
  room.rect(11, ground - 26, 30, 2, BRASS[3]!)
  room.rect(11, ground - 3, 30, 3, WOOD[2]!)
  room.light(26, ground - 14, { radius: room.lit ? 30 : 20, color: TEAL, strength: room.lit ? 0.45 : 0.3 })
  for (const y of [36, 47]) plank(room, 46, y, 40)
  ;[[48, 6, 8], [56, 5, 6], [63, 7, 9], [72, 5, 7], [79, 6, 8]].forEach(([x, w, h], i) => jar(room, x!, 36, w!, h!, inks[i]!))
  ;[[47, 7, 7], [57, 5, 8], [70, 7, 6], [80, 5, 7]].forEach(([x, w, h], i) => jar(room, x!, 47, w!, h!, inks[(i + 2) % 5]!))
  chest(room, 60, ground, 15, 8)
  jar(room, 50, ground, 6, 6, inks[2]!)
  hangLamp(room, 67, 24, 34)
}

export function bunks(room: Room) {
  const { ground } = room
  room.window(20, 44, 6, 16)
  // Hammock between two hooks
  const [high, low] = [curve([[36, 30], [50, 42], [66, 45], [82, 41], [96, 30]], 12), curve([[36, 31], [50, 47], [66, 51], [82, 46], [96, 31]], 12)]
  room.poly([...high, ...[...low].reverse()], (x, y) => CLOTHS.blue[Math.floor((x + y * 0.4) / 5) % 2 ? 3 : 1]!)
  room.line(high, CLOTHS.blue[4]!)
  room.poly([[50, 41], [54, 37], [62, 38], [63, 44]], CLOTHS.sand[4]!)
  room.poly([[62, 43], [66, 39], [80, 38], [88, 41], [82, 46], [66, 49]], (x, y) => CLOTHS.red[(x + y) % 8 < 2 ? 4 : y < 42 ? 3 : 2]!)
  for (const x of [36, 96]) room.rect(x - 1, 28, 3, 3, IRON[3]!)
  // Washing that never dries here
  room.line(curve([[8, 25], [22, 27], [34, 25]], 6), ROPE[1]!)
  chest(room, 40, ground, 18, 10)
  candle(room, 53, ground - 10, 3)
  for (const x of [72, 78]) room.poly([[x, ground - 6], [x + 3, ground - 6], [x + 3, ground - 2], [x + 6, ground - 2], [x + 6, ground], [x, ground]], WOOD[1]!)
  room.rect(10, ground - 8, 12, 8, (x) => pick(CLOTHS.red, 0.7 - (x - 10) / 18))
  leaves(room, [{ x: 16, y: ground - 12, r: 6 }], LEAF, 'pot')
  hangLamp(room, 66, 27, 40)
  standLamp(room, 90, ground - 6, 18)
}
