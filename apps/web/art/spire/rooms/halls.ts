import { hex } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { mix, pick, type Ramp } from '../../scenes/kit/color.ts'
import { curve } from '../../scenes/kit/layer.ts'
import { FIRE, GHOST } from '../fire.ts'
import { BRASS, CHALK, CLOTHS, IRON, PAPER, SLATE, STONE, WOOD } from '../palette.ts'
import type { Room } from '../room.ts'
import { coil, hangLamp, standLamp, table, tally } from '../things.ts'

// The gate where Moth keeps the score
export function gate(room: Room) {
  const { ground } = room
  const arch = (x: number, y: number, r: number) => Math.abs(x - 30) <= r && (y >= 34 || Math.hypot(x - 30, y - 34) <= r + 0.3)
  room.fill(10, 16, 50, ground - 3, (x, y) => (arch(x, y, 17) && !arch(x, y, 13) ? pick(STONE, 0.95 - (x - 10) / 60 - ((Math.floor(Math.atan2(y - 34, x - 30) * 6) + 90) % 3 === 0 && y < 34 ? 0.2 : y >= 34 && y % 6 === 0 ? 0.2 : 0)) : undefined))
  for (let y = 18; y <= ground - 4; y++) for (let x = 14; x <= 46; x++) if (arch(x, y, 13)) room.set(x, y, [0, 0, 0], 0)
  // Portcullis, drawn up
  for (let x = 19; x <= 41; x += 4) room.rect(x, 21, 2, 11, (px, y) => (arch(px, y, 13) ? IRON[px === x ? 3 : 1]! : undefined))
  for (const y of [24, 29]) room.rect(17, y, 27, 1, (x) => (arch(x, y, 13) ? IRON[2]! : undefined))
  for (let x = 19; x <= 41; x += 4) room.dot(x, 32, IRON[4]!)
  room.poly([[17, ground - 3], [43, ground - 3], [50, ground + 1], [12, ground + 1]], (x, y) => CLOTHS.red[y === ground - 3 ? 4 : (x + y) % 6 < 1 ? 1 : 2]!)
  // Score slate and Moth's desk
  room.rect(56, 29, 22, 15, WOOD[3]!)
  room.rect(57, 30, 20, 13, SLATE[1]!)
  tally(room, 59, 33, 1, CHALK)
  tally(room, 70, 33, 1, CHALK, 5)
  room.rect(59, 41, 12, 1, mix(CHALK, SLATE[1]!, 0.4))
  table(room, 78, ground, 20, 11)
  room.rect(81, ground - 13, 8, 2, PAPER[3]!)
  standLamp(room, 94, ground - 17, 34)
  hangLamp(room, 52, 27, 30)
  coil(room, 62, ground, 10)
}

// The flames themselves move, see fire.ts
function brazier(room: Room, x: number, y: number, fire: Ramp | null) {
  for (const side of [-1, 1]) room.line([[x, y - 6], [x + side * 4, y - 1]], IRON[1]!)
  room.line([[x, y - 13], [x, y - 1]], IRON[2]!, 1.6)
  if (fire) room.light(x, y - 18, { radius: 34, color: fire[1]!, strength: 0.6 })
  room.poly([[x - 6, y - 16], [x + 6, y - 16], [x + 4, y - 11], [x - 4, y - 11]], (px) => pick(IRON, 0.85 - (px - x + 6) / 16))
  room.rect(x - 7, y - 17, 15, 1, IRON[4]!)
}

function drape(room: Room, x: number, width: number, long: number, cloth: Ramp) {
  room.fill(x, 0, x + width - 1, long, (px, py) => {
    const u = (px - x) / width
    if (py > long - 2 - Math.abs(Math.sin(u * 9)) * 2) return undefined
    return py > long - 6 && py < long - 3 ? BRASS[3]! : pick(cloth, 0.5 + Math.sin(u * 19 + py * 0.03) * 0.36)
  })
}

// Elite floor: a guard room in red
export function guard(room: Room) {
  const { ground, lit } = room
  room.window(19, 45, 5, 17)
  drape(room, 30, 11, 44, CLOTHS.red)
  drape(room, 91, 11, 44, CLOTHS.red)
  // Crossed tridents under the standard
  for (const side of [-1, 1]) {
    const at = (u: number, v: number) => [66 + side * u, v] as const
    room.line([at(-19, ground - 5), at(20, 13)], WOOD[4]!, 1.6)
    room.line([at(16, 9), at(23, 16)], IRON[4]!, 1.6)
    for (const [u, v] of [[16, 9], [19.5, 12.5], [23, 16]] as const) room.line([at(u, v), at(u + 5, v - 5)], IRON[4]!)
  }
  room.rect(50, 5, 33, 2, (_x, y) => BRASS[y === 5 ? 5 : 2]!)
  room.fill(52, 7, 80, 46, (x, y) => {
    const u = Math.abs(x - 66)
    if (y > 46 - u * 0.55) return undefined
    const edge = u > 12 || y > 43 - u * 0.55
    return edge ? BRASS[3]! : pick(CLOTHS.red, 0.36 + Math.sin(x * 0.8) * 0.14)
  })
  brazier(room, 45, ground, lit ? null : FIRE)
  brazier(room, 87, ground, lit ? null : FIRE)
  if (lit) {
    hangLamp(room, 45, 26, 40)
    hangLamp(room, 87, 26, 40)
  }
  room.rect(53, ground - 3, 27, 5, (x, y) => CLOTHS.red[x === 53 || x === 79 ? 4 : (x + y) % 5 === 0 ? 1 : 2]!)
}

// Boss floor: the drowned throne
export function throne(room: Room) {
  const { ground, lit } = room
  // Rose window high behind the seat
  for (let y = 4; y < 60; y++) for (let x = 36; x <= 96; x++) {
    const reach = Math.hypot(x - 66, y - 32)
    if (reach > 29) continue
    if (reach > 26) room.set(x, y, pick(STONE, 0.95 - (x - 36) / 110 - (Math.floor(Math.atan2(y - 32, x - 66) * 7 + 50) % 3 === 0 ? 0.18 : 0)))
    else room.set(x, y, [0, 0, 0], 0)
  }
  const bars = (x: number, y: number) => Math.hypot(x - 66, y - 32) <= 26
  for (let i = 0; i < 12; i++) {
    const [cos, sin] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]
    room.line([[66 + cos * 11, 32 + sin * 11], [66 + cos * 26, 32 + sin * 26]], IRON[1]!)
  }
  room.fill(38, 4, 94, 60, (x, y) => {
    const reach = Math.hypot(x - 66, y - 32)
    return bars(x, y) && (Math.abs(reach - 11) < 0.7 || Math.abs(reach - 19) < 0.6) ? IRON[1]! : undefined
  })
  for (const x of [20, 104]) {
    room.rect(x, 0, 9, ground, (px, y) => pick(STONE, 1 - (px - x) / 10 - (y % 13 === 0 ? 0.16 : 0)))
    for (const [y, w] of [[8, 13], [10, 11], [ground - 5, 13]] as const) room.rect(x + 4 - Math.floor(w / 2), y, w, y > 40 ? 5 : 2, (px) => pick(STONE, 1 - (px - x + 2) / 15))
  }
  // Dais and chair of ship ribs
  room.rect(36, ground - 7, 61, 4, (_x, y) => STONE[y === ground - 7 ? 7 : 3]!)
  room.rect(30, ground - 3, 73, 4, (_x, y) => STONE[y === ground - 3 ? 6 : 2]!)
  const back = [[50, ground - 7], [47, 40], [50, 22], [58, 27], [66, 16], [74, 27], [82, 22], [85, 40], [82, ground - 7]] as const
  room.poly(back, (x, y) => pick(WOOD, 0.5 - (x - 50) / 90 - (x % 6 === 0 ? 0.2 : 0) - (y > 60 ? 0.1 : 0)))
  room.line(back, BRASS[3]!, 1.6)
  if (lit) {
    room.poly([[55, ground - 7], [55, 58], [77, 58], [77, ground - 7]], (x) => CLOTHS.plum[x % 5 === 0 ? 1 : 2]!)
    room.rect(53, 57, 27, 3, (_x, y) => CLOTHS.plum[y === 57 ? 4 : 3]!)
    // The crown it left behind
    room.sprite(['a..a..a', 'aa.a.aa', 'abababa', 'aaaaaaa'], { a: BRASS[4]!, b: CLOTHS.red[2]! }, 63, 53)
    hangLamp(room, 36, 26, 44)
    hangLamp(room, 96, 26, 44)
  } else beast(room)
  brazier(room, 38, ground + 1, lit ? null : GHOST)
  brazier(room, 94, ground + 1, lit ? null : GHOST)
}

// Outline only, bosses differ by floor
function beast(room: Room) {
  const base = room.ground - 7
  const body = curve([[42, base], [44, 56], [50, 46], [56, 41], [57, 33], [61, 28], [66, 27], [71, 28], [75, 33], [76, 41], [82, 46], [88, 56], [90, base]], 8)
  const dark = hex('#0d0f2a')
  const solid = (x: number, y: number) => (noise(x / 3, y / 3, 5) > 0.7 ? mix(dark, hex('#2d3a78'), 0.5) : dark)
  room.poly(body, solid)
  for (const side of [-1, 1]) {
    room.line(curve([[66 + side * 7, 31], [66 + side * 15, 27], [66 + side * 19, 18], [66 + side * 15, 10]], 8), dark, (t) => 4.4 - t * 3.4)
    room.line(curve([[66 + side * 20, 54], [66 + side * 23, 62], [66 + side * 18, base - 1]], 6), dark, 6)
  }
  room.line(body, (x) => (x < 66 ? hex('#a9e2f0') : hex('#5b8fc4')))
  // Cold light behind its shoulders
  room.light(66, 40, { radius: 40, color: GHOST[1]!, strength: 0.34 })
  room.after(() => eyes(room))
}
function eyes(room: Room) {
  for (const side of [-1, 1]) {
    room.poly([[66 + side * 2, 37], [66 + side * 7, 34], [66 + side * 7, 37]], hex('#eafff6'))
    room.dot(66 + side * 4, 36, hex('#6cf0e0'))
  }
}
