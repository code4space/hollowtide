import type { RGB } from '../kit/color.ts'
import { lantern } from '../scenes/kit/built.ts'
import { mix, pick, type Ramp } from '../scenes/kit/color.ts'
import { curve, type Layer, type Point } from '../scenes/kit/layer.ts'
import { BRASS, COLD, INK, IRON, LAMP, PAPER, ROPE, WOOD } from './palette.ts'
import type { Room } from './room.ts'

export function hangLamp(room: Room, x: number, y: number, radius = 34) {
  room.line([[x, 0], [x, y]], LAMP.iron)
  standLamp(room, x, y, radius)
}
export function standLamp(room: Room, x: number, y: number, radius = 34) {
  lantern(room, x, y, room.lit ? LAMP : COLD)
  if (room.lit) room.light(x, y + 3, { radius })
}

export function candle(room: Room, x: number, y: number, tall = 4) {
  room.rect(x, y - tall, 2, tall, PAPER.at(-1)!)
  room.rect(x + 1, y - tall, 1, tall, PAPER[1]!)
  if (!room.lit) return room.dot(x, y - tall - 1, INK)
  room.rect(x, y - tall - 3, 1, 3, LAMP.core)
  room.dot(x + 1, y - tall - 1, LAMP.glass)
  room.light(x, y - tall - 2, { radius: 22 })
}

export function plank(layer: Layer, x: number, y: number, width: number, wood: Ramp = WOOD) {
  layer.rect(x, y, width, 1, wood.at(-2)!)
  layer.rect(x, y + 1, width, 1, wood[2]!)
  for (const px of [x + 2, x + width - 4]) layer.poly([[px, y + 2], [px + 2, y + 2], [px, y + 5]], wood[1]!)
}

export function table(layer: Layer, x: number, base: number, width: number, height: number) {
  for (const px of [x + 2, x + width - 4]) layer.rect(px, base - height, 2, height, (tx) => WOOD[tx === px ? 3 : 1]!)
  layer.rect(x + 2, base - height * 0.4, width - 4, 1, WOOD[1]!)
  layer.rect(x, base - height, width, 1, WOOD.at(-1)!)
  layer.rect(x, base - height + 1, width, 2, WOOD[3]!)
  layer.rect(x, base - height + 3, width, 1, WOOD[0]!)
}

export function clock(layer: Layer, x: number, y: number, r: number, hour: number, minute: number, rim: Ramp = BRASS) {
  layer.ellipse(x, y, r + 0.4, r + 0.4, (px, py) => pick(rim, 0.6 - ((px - x) + (py - y)) / (r * 3.4)))
  layer.ellipse(x, y, r - 1.6, r - 1.6, (px, py) => PAPER[(px - x) + (py - y) > r * 0.7 ? 2 : 3]!)
  const hand = (turn: number, long: number): Point => [x + Math.sin(turn * Math.PI * 2) * long, y - Math.cos(turn * Math.PI * 2) * long]
  if (r > 5) for (let i = 0; i < 12; i++) layer.dot(...hand(i / 12, r - 2.6), i % 3 ? PAPER[1]! : INK)
  layer.line([[x, y], hand(hour / 12, r * 0.42)], INK, r > 8 ? 2 : 1)
  layer.line([[x, y], hand(minute / 60, r * 0.7)], INK)
}

export function gear(layer: Layer, x: number, y: number, r: number, teeth: number, ramp: Ramp = BRASS) {
  layer.fill(x - r, y - r, x + r, y + r, (px, py) => {
    const [dx, dy] = [px - x, py - y]
    const [reach, turn] = [Math.hypot(dx, dy), Math.atan2(dy, dx) / (Math.PI * 2) + 1]
    if (reach > (((turn * teeth) % 1) < 0.5 ? r : r - 1.8) || reach < r * 0.26) return undefined
    return pick(ramp, 0.62 - (dx + dy) / (r * 3) - (Math.abs(reach - r * 0.58) < 0.7 ? 0.24 : 0))
  })
}

export function anchor(layer: Layer, x: number, top: number, height: number, ramp: Ramp = IRON) {
  const w = height * 0.36
  layer.ellipse(x, top + 2, 2.4, 2.4, ramp[3]!)
  layer.dot(x, top + 2, INK)
  layer.rect(x - w * 0.55, top + 6, w * 1.1 + 1, 2, ramp[3]!)
  layer.rect(x - 1, top + 4, 3, height - 6, (px) => ramp[px < x ? 4 : px > x ? 1 : 3]!)
  const arm = (side: number) => curve([[x, top + height - 1], [x + side * w * 0.6, top + height - 3], [x + side * w, top + height * 0.62]], 8)
  for (const side of [-1, 1]) {
    layer.line(arm(side), ramp[side < 0 ? 3 : 2]!, 2)
    layer.poly([[x + side * w - 2.5, top + height * 0.66], [x + side * w, top + height * 0.5], [x + side * w + 2.5, top + height * 0.66]], ramp[side < 0 ? 4 : 2]!)
  }
}

export function coil(layer: Layer, x: number, base: number, width: number, ropes: Ramp = ROPE) {
  for (let i = 0; i < 3; i++) layer.rect(x + (i === 2 ? 1 : 0), base - 2 - i * 2, width - (i === 2 ? 2 : 0), 2, (px, py) => ropes[(px + py + i) % 3 === 0 ? 0 : py % 2 ? 1 : 2]!)
}

export function sack(layer: Layer, x: number, base: number, width: number, height: number, cloth: Ramp) {
  layer.fill(x, base - height, x + width, base - 1, (px, py) => {
    const v = (base - py) / height
    const half = (width / 2) * (v > 0.82 ? 0.42 : v > 0.72 ? 0.3 : Math.sqrt(Math.max(0, 1 - ((v - 0.24) / 0.62) ** 2)))
    const u = (px - x - width / 2) / half
    if (Math.abs(u) > 1) return undefined
    if (v > 0.72 && v <= 0.82) return ROPE[1]!
    return pick(cloth, 0.62 - u * 0.3 + (v - 0.5) * 0.24)
  })
}

export function tally(layer: Layer, x: number, y: number, groups: number, ink: RGB, tall = 6) {
  for (let g = 0; g < groups; g++) {
    for (let i = 0; i < 4; i++) layer.rect(x + g * 11 + i * 2, y, 1, tall, ink)
    if (g < groups - 1) layer.line([[x + g * 11 - 1, y + tall - 1], [x + g * 11 + 7, y]], ink)
  }
}

export function jar(room: Room, x: number, base: number, width: number, height: number, glow: RGB) {
  const inside = room.lit ? glow : mix(glow, IRON[1]!, 0.45)
  room.rect(x, base - height, width, height, (px, py) => mix(inside, IRON[2]!, px === x + width - 1 ? 0.6 : py > base - 3 ? 0.1 : 0.42))
  room.rect(x + 1, base - height + 1, 1, height - 3, mix(inside, PAPER.at(-1)!, 0.7))
  room.rect(x + 1, base - height - 1, width - 2, 1, WOOD[4]!)
  room.rect(x, base - height, width, 1, IRON[3]!)
}

export function chest(layer: Layer, x: number, base: number, width: number, height: number, cloth: Ramp = WOOD) {
  layer.rect(x, base - height, width, height, (px, py) => pick(cloth, 0.68 - ((px - x) / width) * 0.2 - ((py - base + height) % 4 === 3 ? 0.2 : 0)))
  layer.rect(x, base - height, width, 1, cloth.at(-1)!)
  layer.rect(x, base - Math.round(height * 0.55), width, 1, BRASS[1]!)
  for (const px of [x + 1, x + width - 3]) layer.rect(px, base - height, 2, height, (bx) => BRASS[bx === px ? 4 : 2]!)
  layer.rect(x + width / 2 - 1, base - Math.round(height * 0.62), 3, 3, BRASS[4]!)
}

export function books(layer: Layer, x: number, base: number, width: number, covers: readonly Ramp[], seed: number) {
  let at = x
  for (let i = seed; at < x + width - 1; i++) {
    const [wide, tall] = [2 + ((i * 7) % 3 === 0 ? 1 : 0), 6 + ((i * 5) % 4)]
    const cover = covers[(i * 3 + seed) % covers.length]!
    if ((i * 11) % 7 === 0) layer.line([[at, base - 1], [at + 3, base - tall]], cover[2]!, 2)
    else {
      layer.rect(at, base - tall, wide, tall, (px) => cover[px === at ? 3 : 1]!)
      layer.rect(at, base - tall + 2, wide, 1, cover[4]!)
    }
    at += wide + ((i * 11) % 7 === 0 ? 2 : 0)
  }
}
