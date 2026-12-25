import { hex } from '../../kit/color.ts'
import { noise } from '../../scenes/kit/chance.ts'
import { pick, spread } from '../../scenes/kit/color.ts'
import { house, lamp, lantern } from '../../scenes/kit/built.ts'
import { mangrove } from '../../scenes/kit/landmarks.ts'
import { curve, type Layer } from '../../scenes/kit/layer.ts'
import { tuft } from '../../scenes/kit/nature.ts'
import { LANTERNMIRE } from '../../scenes/palettes.ts'
import { type Draw, rival } from './parts.ts'

const { bark, leaf, wood, lily, lamp: LAMP } = LANTERNMIRE
const EYES = { y: hex('#ffe680'), d: hex('#0b1626') }
const bareTree = (layer: Layer, x: number, base: number, tall: number, ink = bark.slice(2)) => {
  layer.line(curve([[x, base], [x - 2, base - tall * 0.4], [x + 1, base - tall * 0.66]], 8), ink[1]!, (t) => 6 - t * 2.6)
  const tips = [[-17, 0.86], [-9, 1], [3, 1.04], [12, 0.94], [18, 0.74]] as const
  return tips.map(([dx, up], i) => {
    layer.line(curve([[x, base - tall * (0.42 + (i % 3) * 0.1)], [x + dx * 0.5, base - tall * up * 0.86], [x + dx, base - tall * up]], 8), ink[2]!, (t) => 3 - t * 1.8)
    return [x + dx, base - tall * up] as const
  })
}
const frog = (layer: Layer, x: number, y: number) => layer.sprite(['.y..y.', 'gygggy', 'gGGGGg', 'GkkkkG', '.GGGG.', 'g....g'], { ...EYES, g: lily[3]!, G: lily[2]!, k: lily[4]! }, x, y)

const boardwalk: Draw = (layer, x, base) => {
  for (let i = 0; i < 8; i++) {
    const drop = Math.round(Math.sin(i * 0.9) * 2 + i * 0.6)
    layer.rect(x - 20 + i * 5, base - 11 + drop, 4, 7, pick(wood, 0.85 - (i % 3) * 0.16))
    if (i % 3 === 0) layer.rect(x - 19 + i * 5, base - 18 + drop, 2, 18 - drop, wood[1]!)
  }
  for (const [dx, up] of [[-9, 6], [6, 2], [14, 5]] as const) layer.sprite(['y.y'], EYES, x + dx, base - up)
  layer.fill(x - 22, base - 3, x + 22, base, (px, py) => (noise(px / 5, py, 3) > 0.42 ? hex('#4f9080') : undefined))
}
const bottleTree: Draw = (layer, x, base) => {
  const glass = [['#7fd6c2', '#e6fff0'], ['#f0a35c', '#fff0c0'], ['#b78fe0', '#f3e4ff'], ['#e2706a', '#ffd9c8']] as const
  bareTree(layer, x, base, 46).concat([[x - 13, base - 27], [x + 8, base - 27], [x - 4, base - 33]]).forEach(([tx, ty], i) => {
    const [body, shine] = glass[i % glass.length]!
    layer.line([[tx, ty], [tx, ty + 3]], bark[1]!)
    layer.rect(tx - 1, ty + 3, 3, 2, hex(body))
    layer.rect(tx - 2, ty + 5, 5, 6, hex(body))
    layer.rect(tx - 1, ty + 5, 1, 4, hex(shine))
  })
}
const shallows: Draw = (layer, x, base) => {
  for (const [dx, up, r] of [[-12, 4, 9], [9, 3, 11], [-1, 11, 8]] as const) layer.ellipse(x + dx, base - up, r, r * 0.42, (px, py) => (px > x + dx + 2 && Math.abs(py - base + up) < 1 ? undefined : pick(lily, 0.8 - (py - base + up) * 0.06)))
  frog(layer, x - 15, base - 10)
  frog(layer, x + 7, base - 10)
  frog(layer, x - 4, base - 17)
  tuft(layer, x + 18, base - 1, 16, leaf.slice(2), 'cr', 1)
}
const orchard: Draw = (layer, x, base) => {
  for (const [dx, tall] of [[-13, 27], [11, 34]] as const) {
    layer.line([[x + dx, base], [x + dx + 1, base - tall * 0.6]], bark[3]!, 3)
    for (const [ox, oy, r] of [[-6, 0.62, 6], [5, 0.66, 6], [0, 0.86, 7]] as const) layer.ellipse(x + dx + ox, base - tall * oy, r, r * 0.8, (px, py) => pick(leaf, 0.86 - (py - base + tall) / tall - noise(px / 2, py / 2, 6) * 0.3))
    for (const [ox, oy] of [[-7, 0.56], [3, 0.6], [1, 0.84], [-3, 0.74], [7, 0.7]] as const) layer.rect(x + dx + ox, base - tall * oy, 2, 2, hex('#e8574a'))
  }
  for (const dx of [-3, 2, 20]) layer.rect(x + dx, base - 2, 2, 2, hex('#e8574a'))
}
const shed: Draw = (layer, x, base) => {
  house(layer, { x: x - 18, base, width: 30, height: 16, walls: wood, tiles: spread(4, '#2b3a4a', '#4d6470', '#8aa39a'), windows: { frame: bark[0]!, pane: hex('#ffb24f'), bright: hex('#fff6c9') }, seed: 'oil', door: bark[0]! })
  for (const [dx, up] of [[13, 0], [18, 0], [15, 6]] as const) {
    layer.rect(x + dx, base - up - 6, 5, 6, hex('#5f7c86'))
    layer.rect(x + dx, base - up - 6, 1, 6, hex('#b9d3cc'))
    layer.rect(x + dx, base - up - 4, 5, 1, hex('#e0a050'))
  }
}
const oldTree: Draw = (layer, x, base) => {
  mangrove(layer, x, base, 56, { bark: bark.slice(1), leaf: leaf.slice(1) }, 'moved', { reach: 0.86 })
  layer.ellipse(x, base - 24, 6, 8, bark[0]!)
  for (const side of [-3, 2]) layer.rect(x + side, base - 27, 2, 3, EYES.y)
  layer.line(curve([[x - 3, base - 19], [x, base - 21], [x + 3, base - 19]], 5), EYES.y)
  lantern(layer, x + 15, base - 34, LAMP)
}
const channel: Draw = (layer, x, base) => {
  const flow = spread(5, '#0f2b3a', '#1c4d54', '#5fb0a0')
  layer.ellipse(x, base - 8, 21, 8, (px, py) => pick(flow, 0.25 + (Math.sin(Math.hypot((px - x) / 2.6, (py - base + 8) * 1.1) * 1.5 + Math.atan2(py - base + 8, px - x)) > 0.5 ? 0.6 : 0)))
  tuft(layer, x - 18, base - 6, 15, leaf.slice(2), 'ha', 1)
  tuft(layer, x + 18, base - 4, 12, leaf.slice(2), 'hb', -1)
}
const lastPlank: Draw = (layer, x, base) => {
  for (let i = 0; i < 6; i++) layer.rect(x - 18 + i * 6, base - 8, 5, 5, pick(wood, 0.92 - (i % 2) * 0.16))
  for (const dx of [-17, -2, 13]) layer.rect(x + dx, base - 4, 3, 4, wood[1]!)
  layer.rect(x - 15, base - 13, 16, 5, spread(3, '#7d4a6e', '#d99ab4')[1]!)
  layer.rect(x - 15, base - 14, 5, 4, hex('#fff0f2'))
  lamp(layer, x + 12, base - 7, 26, LAMP, -6)
}
const lilyBed: Draw = (layer, x, base) => {
  layer.ellipse(x, base - 7, 23, 7, (_px, py) => pick(lily, 0.86 - (py - base + 13) / 16))
  const petals = LANTERNMIRE.petal
  for (const [dx, high, wide, tone] of [[-14, 15, 6, 1], [14, 15, 6, 1], [-8, 22, 6, 2], [8, 22, 6, 2], [0, 26, 7, 3]] as const) layer.poly([[x + dx * 0.4, base - 6], [x + dx - wide, base - high * 0.6 - 5], [x + dx, base - high - 5], [x + dx + wide, base - high * 0.6 - 5]], (px) => petals[Math.max(0, tone - (px > x + dx ? 1 : 0))]!)
  layer.ellipse(x, base - 11, 5, 4, LAMP.glass)
  layer.ellipse(x, base - 12, 3, 2, LAMP.core)
  for (const [dx, tall] of [[-15, 40], [0, 47], [15, 40]] as const) {
    layer.line([[x + dx, base - tall + 6], [x + dx * 0.8, base - 14]], bark[2]!)
    lantern(layer, x + dx, base - tall, LAMP)
  }
}
const post = (arm: number, tall: number): Draw => (layer, x, base) => {
  lamp(layer, x, base, tall, LAMP, arm)
  tuft(layer, x - 4, base, 7, leaf.slice(2), 'pa', 1)
  tuft(layer, x + 5, base, 9, leaf.slice(2), `pb${tall}`, -1)
}
export const LANTERNMIRE_PLACES: Record<string, Draw | string> = {
  alder: 'punt', sedge: post(7, 34), rush: boardwalk, osier: bottleTree, teasel: shallows, hawthorn: 'stilthut', juniper: (layer, x, base) => rival(layer, x, base, spread(4, '#6f3d86', '#b06ac0', '#f3cbe8'), wood[4]),
  tansy: post(-12, 38), moss: orchard, fennel: shed, bryony: oldTree, hazel: channel, yarrow: lastPlank, larch: lilyBed,
}
