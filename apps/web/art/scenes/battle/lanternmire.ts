import { hex } from '../../kit/color.ts'
import { lamp, post } from '../kit/built.ts'
import { noise } from '../kit/chance.ts'
import { mix, pick, spread, tint } from '../kit/color.ts'
import { scene, type Layer, type Point } from '../kit/layer.ts'
import { hangLamps, mangrove } from '../kit/landmarks.ts'
import { glints, glow, haze, mirror } from '../kit/light.ts'
import { fog, ground, leaves, pebbles, shadow, sky, tuft } from '../kit/nature.ts'
import { LANTERNMIRE as P } from '../palettes.ts'

const HORIZON = 112

// Stem and cap, pale spots
export function toadstool(layer: Layer, x: number, y: number, size: number) {
  layer.rect(x - size * 0.13, y - size * 0.62, Math.max(2, size * 0.28), size * 0.62, (px) => pick(P.wood, px < x ? 0.95 : 0.66))
  layer.ellipse(x, y - size * 0.62, size * 0.52, size * 0.36, (px, py) => (py > y - size * 0.55 ? P.cap[0] : pick(P.cap, 0.72 - ((px - x) / size) * 0.6 - ((py - y + size * 0.8) / size) * 0.5)))
  for (const [u, v] of [[-0.24, 0.72], [0.08, 0.86], [0.26, 0.66]] as const) layer.rect(x + u * size, y - v * size, Math.max(1, size * 0.09), Math.max(1, size * 0.07), P.cap.at(-1)!)
}

// Lamps burn because Nettie will not sleep
export function lanternmire() {
  const { base, add } = scene(480, 270)
  sky(base, HORIZON + 7, spread(13, '#0a1a2b', '#0f2a3a', '#17434b', '#286560', '#4f9078', '#93c598'), { x: 236, width: 120, pull: 0.34 })

  // Trunks fading into mist
  add((layer) => {
    for (let i = 0; i < 26; i++) {
      const x = i * 19 + noise(i, 1, 3) * 16
      const w = 2 + noise(i, 2, 3) * 4
      layer.poly([[x - w / 2, 0], [x + w / 2, 0], [x + w * 0.8, 119], [x - w * 0.8, 119]], P.bark[2]!)
      if (i % 3) layer.line([[x, 100], [x + (i % 2 ? -1 : 1) * w * 1.6, 106], [x + (i % 2 ? -1 : 1) * w * 2.2, 118]], P.bark[2]!, 1.5)
    }
    leaves(layer, Array.from({ length: 17 }, (_, i) => ({ x: i * 30, y: 8 + noise(i, 5, 2) * 26, r: 18, flat: 0.6 })), P.leaf.slice(1, 4), 'far', { density: 0.16 })
  }, haze(hex('#4a8a7a'), (x, y) => 0.66 - Math.abs(x - 236) / 900 + y / 900))
  fog(base, 96, 20, P.mist, 3, 0.4)
  const lights: Point[] = []
  add((layer) => {
    mangrove(layer, 74, 121, 104, { bark: P.bark, leaf: P.leaf }, 'l', { reach: 0.9 })
    mangrove(layer, 404, 120, 98, { bark: P.bark, leaf: P.leaf }, 'r', { reach: 0.9 })
    mangrove(layer, 146, 117, 66, { bark: P.bark, leaf: P.leaf }, 'm', { reach: 0.9 })
    mangrove(layer, 330, 117, 72, { bark: P.bark, leaf: P.leaf }, 'n', { reach: 0.9 })
  }, haze(hex('#2c6464'), 0.46))
  fog(base, 108, 13, P.mist, 8, 0.4)

  // The lamp tree
  add((layer) => {
    const ends = mangrove(layer, 238, 124, 118, { bark: P.bark, leaf: P.leaf, moss: P.leaf[3]! }, 'lamp', { reach: 1.05 })
    const [a, b, , c, d] = ends as [Point, Point, Point, Point, Point]
    lights.push(...hangLamps(layer, [[a[0] - 5, a[1] + 8], [a[0] + 9, a[1] + 11], [b[0] + 4, b[1] + 18], [222, 34], [c[0] - 2, c[1] + 18], [d[0] - 8, d[1] + 10], [d[0] + 6, d[1] + 8], [256, 36]], 15, P.lamp))
  })
  for (const [x, y] of lights) glow(base, x, y, 9, P.amber, { strength: 0.9, rings: 3 })

  // Black still water keeps every lamp
  const shore = (x: number) => 137 + Math.sin(x / 47 + 1) * 3 + (noise(x / 19, 2, 6) - 0.5) * 6 + ((x - 240) / 240) ** 2 * 5
  mirror(base, HORIZON + 7, 150, { deep: P.water, seed: 4, amount: 0.46, wobble: 1.4 })
  glints(base, HORIZON + 7, 150, hex('#bfe6bf'), { seed: 9, share: 0.14, amount: 0.3 })
  for (const [x] of lights) for (let y = 122; y < 146; y += 2) if ((x * 7 + y) % 5 !== 0) base.rect(x - 1 + ((y * 3 + x) % 3), y, 3 - (y % 4 === 0 ? 1 : 0), 1, mix(P.amber, base.color(x, y), 0.35))

  // Walkway on stilts
  add((layer) => {
    for (const x of [6, 30, 56, 84, 112]) post(layer, x, 116, 141, tint(P.wood, '#1f4a4a', 0.3), 3)
    layer.poly([[-2, 117], [122, 121], [122, 125], [-2, 122]], (x) => pick(P.wood, x % 6 === 0 ? 0.2 : 0.62))
    lights.push(lamp(layer, 116, 121, 27, P.lamp, 5))
    layer.poly([[372, 122], [482, 116], [482, 121], [372, 126]], (x) => pick(P.wood, x % 6 === 0 ? 0.2 : 0.56))
    for (const x of [376, 404, 434, 462]) post(layer, x, 120, 141, tint(P.wood, '#1f4a4a', 0.3), 3)
    lights.push(lamp(layer, 378, 122, 27, P.lamp, -5))
  })

  add((layer) => ground(layer, P.moss, { top: 128, horizon: 100, seed: 31, scale: 1.3, bias: 0.54, edge: 0.4, flat: 0.5 }, (x, y) => y >= shore(x)))
  base.each((color, x, y) => {
    const depth = y - shore(x)
    if (depth >= 0 && depth < 1) return P.moss.at(-1)!
    if (depth >= -2 && depth < 0) return mix(color, P.water.at(-1)!, 0.6)
    return undefined
  })
  // Small growth keeps to the sides
  const aside = (x: number) => Math.abs(x - 240) > 96
  add((layer) => {
    for (let i = 0; i < 46; i++) {
      const [x, y] = [noise(i, 1, 11) * 620 - 70, 146 + noise(i, 2, 11) ** 1.4 * 120]
      if (aside(x)) tuft(layer, x, y, 4 + (y - 140) / 14, P.moss.slice(1), `g${i}`)
    }
  })
  pebbles(base, 34, 146, [P.moss[0]!, P.bark[2]!, P.bark[3]!, P.bark[4]!], 'mire', aside)
  for (const [x, y, size] of [[52, 178, 15], [66, 182, 10], [438, 186, 17], [456, 192, 11], [424, 191, 8], [22, 214, 18]] as const) {
    shadow(base, x + 3, y, size * 0.6, size * 0.16, P.ink, 0.4)
    add((layer) => toadstool(layer, x, y, size))
  }

  // Near frame: roots and hanging leaves
  add((layer) => {
    leaves(layer, [[0, 4, 44], [58, -8, 34], [112, -14, 26], [366, -14, 28], [424, -8, 36], [484, 4, 46]].map(([x, y, r]) => ({ x: x!, y: y!, r: r!, flat: 0.72 })), P.leaf.slice(0, 5), 'near')
    layer.poly([[-6, 0], [16, 0], [10, 90], [14, 170], [32, 246], [44, 276], [-6, 276]], (x, y) => pick(P.bark, 0.42 - x / 60 + (noise(x / 3, y / 17, 4) - 0.5) * 0.36))
    layer.poly([[486, 0], [464, 0], [470, 96], [464, 180], [446, 250], [436, 276], [486, 276]], (x, y) => pick(P.bark, 0.5 - (x - 450) / 60 + (noise(x / 3, y / 17, 5) - 0.5) * 0.36))
    for (const [x, long] of [[30, 34], [44, 50], [70, 30], [94, 20], [388, 24], [410, 40], [432, 54], [452, 36]] as const) for (let d = 0; d < long; d++) if (d % 6 !== 5) layer.dot(x + Math.round(Math.sin(d / 7)), 12 + d, P.leaf[2]!)
    lights.push(...hangLamps(layer, [[52, 20], [430, 22]], 38, P.lamp))
    tuft(layer, 30, 270, 30, P.leaf.slice(1), 't1', 5)
    tuft(layer, 452, 272, 32, P.leaf.slice(1), 't2', -5)
  })
  for (const [x, y] of lights) glow(base, x, y, 25, P.amber, { strength: 0.58, rings: 5 })
  glow(base, 116, 150, 40, P.amber, { strength: 0.36, flat: 0.34, rings: 4 })
  glow(base, 376, 150, 40, P.amber, { strength: 0.36, flat: 0.34, rings: 4 })
  glow(base, 240, 158, 110, P.amber, { strength: 0.24, flat: 0.26, rings: 4 })
  // Marsh lights
  for (const [x, y] of [[176, 92], [294, 84], [310, 104], [190, 70], [160, 110], [276, 110], [96, 88], [366, 78]] as const) {
    base.dot(x, y, hex('#e9f7b0'))
    glow(base, x, y, 4, hex('#9fdc7a'), { strength: 0.6, rings: 2 })
  }
  return base
}
