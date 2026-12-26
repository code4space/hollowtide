import { hex, type RGB } from '../../kit/color.ts'
import { fbm, noise, random } from '../../scenes/kit/chance.ts'
import { bayer, dither, mix, pick, spread, tones } from '../../scenes/kit/color.ts'
import { curve, Layer, type Point } from '../../scenes/kit/layer.ts'
import { glow } from '../../scenes/kit/light.ts'
import { cloud, sky, stars, streak } from '../../scenes/kit/nature.ts'

// A little wider than the screen, so the layers can slide, and deep enough for phones
export const ARENA = { w: 512, h: 400, ground: 150 }
const { w: W, h: H, ground: HORIZON } = ARENA
// Right behind the dial
export const POLE: Point = [368, 58]
const TAU = Math.PI * 2

// Below the horizon every sky lies upside down in the water
function mirrored(layer: Layer, deep: string, amount = 0.34) {
  const ink = hex(deep)
  layer.fill(0, HORIZON, W - 1, H - 1, (x, y) => {
    const down = y - HORIZON
    const wobble = Math.round((noise(x / 26, down / 2.4, 5) - 0.5) * (3 + down / 16))
    const seen = layer.color(Math.min(W - 1, Math.max(0, x + wobble)), Math.max(0, Math.round(HORIZON - 1 - down * 0.62)))
    return mix(seen, ink, Math.min(0.72, amount + down / 420))
  })
  return layer
}
function heaven(colours: string[], glowAt?: { x: number; width: number; pull: number }) {
  const layer = new Layer(W, H)
  sky(layer, HORIZON, spread(14, ...colours), glowAt)
  return layer
}

// The same hour for forty years: stars have worn circles into the sky
function worn(layer: Layer, count: number, inks: readonly RGB[], seed: string, long = 1) {
  const next = random(seed)
  for (let i = 0; i < count; i++) {
    const radius = 26 + (i / count) ** 0.8 * 380 + next() * 5
    const from = next() * TAU
    const length = (0.16 + next() * 0.62) * long
    const ink = pick(inks, next() ** 1.6)
    const steps = Math.ceil(length * radius)
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const angle = from + length * t
      const [x, y] = [POLE[0] + Math.cos(angle) * radius, POLE[1] + Math.sin(angle) * radius * 0.94]
      if (y >= HORIZON - 4 || x < 0 || x >= W || y < 0) continue
      // Bright where the star is, faint where it was
      const fade = t ** 1.4 * (1 - Math.max(0, (y - HORIZON + 60) / 60) * 0.7)
      if (s === steps) layer.dot(x, y, mix(layer.color(Math.round(x), Math.round(y)), hex('#fffdf0'), 0.9))
      else if (fade > bayer(Math.round(x), Math.round(y)) * 0.5) layer.dot(x, y, mix(layer.color(Math.round(x), Math.round(y)), ink, 0.22 + fade * 0.5))
    }
  }
}

function halted() {
  const layer = heaven(['#0a0d2b', '#101845', '#17275c', '#1f3f73', '#2f6283', '#5b9292'], { x: 120, width: 170, pull: 0.2 })
  worn(layer, 260, tones('#4f64a8', '#8aa0dc', '#f3e4b8', '#fff7de'), 'worn')
  glow(layer, POLE[0], POLE[1], 116, hex('#f3c56a'), { strength: 0.2, rings: 9 })
  return mirrored(layer, '#0b1a3e')
}
// Nobody turns it any more, so everything falls
function torn() {
  const layer = heaven(['#04061a', '#070d2a', '#0b183c', '#10284e', '#1b4660', '#4f8f86'], { x: 60, width: 130, pull: 0.3 })
  stars(layer, 118, 90, tones('#33407c', '#7c8cc8', '#fff6de'), 'torn')
  const next = random('falling')
  for (let i = 0; i < 26; i++) {
    const [x, y, long] = [next() * W, next() * 100, 8 + next() * 22]
    layer.line([[x, y], [x - long * 0.5, y + long]], (px, py) => (bayer(px, py) < 0.62 ? mix(layer.color(px, py), hex('#a9bdf0'), 0.42) : undefined))
  }
  return mirrored(layer, '#04102a', 0.4)
}

// Morning, noon and last Tuesday. Quiet where the team stands, so nobody drowns in them
function morning() {
  const layer = heaven(['#3c6f97', '#5590a8', '#78aeb0', '#a5cab4', '#d3dcb4', '#f2e2b4'], { x: 180, width: 190, pull: 0.3 })
  const inks = spread(6, '#6f9fb4', '#9cc3bf', '#cfdcc4', '#f7ecc9')
  cloud(layer, 60, 126, 150, 22, inks, 'morning')
  cloud(layer, 474, 132, 170, 28, inks, 'early')
  for (let i = 0; i < 11; i++) streak(layer, 20 + i * 47, 30 + ((i * 37) % 84), 60 + ((i * 53) % 70), inks, `m${i}`, 2)
  return mirrored(layer, '#1f5670')
}
function noon() {
  const layer = heaven(['#8a4a3f', '#a75f41', '#c47d48', '#db9d57', '#ecbd70', '#f7d991'], { x: 230, width: 220, pull: 0.2 })
  const [x, y] = [214, 40]
  glow(layer, x, y, 58, hex('#fff0b4'), { strength: 0.6, rings: 5 })
  layer.ellipse(x, y, 15, 15, hex('#fffbe0'))
  // Air over hot stones
  layer.each((color, px, py) => {
    const band = Math.sin(py * 0.62 + noise(px / 34, py / 9, 7) * 7)
    return py > 84 && py < HORIZON && band > 0.66 ? mix(color, hex('#ffe9a8'), 0.28) : undefined
  })
  return mirrored(layer, '#6b3530')
}
function thunder() {
  const layer = heaven(['#1f2145', '#2b2f5b', '#3b4370', '#525d86', '#707f9c', '#93a3ac'], { x: 90, width: 150, pull: 0.2 })
  const inks = spread(7, '#22254a', '#343a66', '#4d5684', '#737ea6', '#a3aac6')
  cloud(layer, 40, 92, 210, 62, inks, 'anvil')
  cloud(layer, 250, 72, 230, 56, inks, 'heap')
  cloud(layer, 470, 96, 200, 66, inks, 'tower')
  const bolt: Point[] = [[176, 74], [168, 92], [178, 98], [164, 118], [172, 122], [158, 148]]
  layer.line(bolt, hex('#c9c2f4'), 3)
  layer.line(bolt, hex('#fffbe0'), 1)
  layer.line([[164, 118], [150, 130], [146, 142]], hex('#c9c2f4'), 1)
  return mirrored(layer, '#1a1c40')
}
function green() {
  const layer = heaven(['#20493f', '#2c6149', '#417d52', '#649a5b', '#93b768', '#c9d684'], { x: 200, width: 200, pull: 0.25 })
  const next = random('spores')
  // Whatever hangs down from last Tuesday
  const vine = spread(4, '#12302f', '#1c4a3c', '#2f6b49')
  for (let i = 0; i < 17; i++) {
    const [x, long] = [i * 32 + next() * 18, 22 + next() * 62]
    const line = curve([[x, -4], [x + next() * 12 - 6, long * 0.5], [x + next() * 18 - 9, long]], 10)
    layer.line(line, vine[1]!, 2)
    line.forEach(([px, py], n) => { if (n % 3 === 1) layer.ellipse(px + (n % 2 ? 3 : -3), py, 3.4, 1.8, vine[2 + (n % 2)]!) })
  }
  for (let i = 0; i < 90; i++) layer.dot(next() * W, next() * 140, mix(hex('#f2f5a8'), hex('#93b768'), next() * 0.6))
  return mirrored(layer, '#17403c')
}
function dusk() {
  const layer = heaven(['#1c1440', '#321c56', '#512868', '#7d3a72', '#ad5672', '#dd8b72'], { x: 130, width: 200, pull: 0.3 })
  stars(layer, 74, 70, tones('#6f58a0', '#c4a4d8', '#fff0de'), 'dusk')
  const inks = spread(6, '#3b1f56', '#66306a', '#99496f', '#d67c74')
  for (let i = 0; i < 15; i++) streak(layer, (i * 83) % W, 60 + ((i * 29) % 80), 80 + ((i * 47) % 120), inks, `d${i}`, 3)
  return mirrored(layer, '#28164a')
}

interface Wave { under: Point[]; ramp: string[]; foam: string[]; seed: number; still: boolean; top: number; h: number }
function nearest(path: readonly Point[], x: number, y: number) {
  let [best, at] = [Infinity, 0]
  path.forEach(([px, py], i) => {
    const far = (px - x) ** 2 + (py - y) ** 2
    if (far < best) [best, at] = [far, i]
  })
  const [[ax, ay], [bx, by]] = [path[Math.max(0, at - 1)]!, path[Math.min(path.length - 1, at + 1)]!]
  return { far: Math.sqrt(best), along: at / (path.length - 1), inside: (bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0 }
}
// Water bent over a line, streaks run along with it
function bent({ under, ramp, foam, seed, still, top, h }: Wave, over: (x: number, y: number) => boolean) {
  const layer = new Layer(W, h)
  const path = curve(under, 14).map(([x, y]): Point => [x, y - top])
  const [wall, white] = [spread(10, ...ramp), spread(5, ...foam)]
  layer.fill(0, 0, W - 1, h - 1, (x, y) => {
    if (!over(x, y + top)) return undefined
    const { far, along } = nearest(path, x, y)
    const lines = Math.sin(far * 0.34 + noise(along * 9, far / 15, seed) * 5) * 0.5 + 0.5
    const torn = fbm(along * 24, far / 7, seed + 4)
    if (far < 5 + torn * 15 && torn > 0.4) return pick(white, 0.5 + torn * 0.5 - far / 34)
    return dither(wall, 0.78 - Math.min(0.62, far / 128) + (lines - 0.5) * 0.22 + (torn - 0.5) * 0.2, x, y)
  })
  // Fingers along the edge, some of them already let go
  const next = random(`fingers${seed}`)
  path.forEach(([x, y], i) => {
    if (i % 2 || y < 0) return
    const r = 2 + next() * 4.6
    layer.ellipse(x, y + 1, r, r * 0.86, white[1]!)
    layer.ellipse(x - 0.6, y, r * 0.8, r * 0.66, white[3]!)
    if (still && i % 6 === 0) for (let n = 1; n < 4; n++) layer.ellipse(x - n * 4 - next() * 7, y + n * 6 + next() * 9, 1.6 - n * 0.3, 2.2 - n * 0.4, white[3]!)
  })
  return layer
}

// It has been standing there for forty years
const HELD: Point[] = [[76, 88], [84, 66], [108, 50], [140, 54], [160, 78], [160, 106], [146, 130], [126, 152]]
const CREST: Point[] = [[0, 134], [32, 130], [54, 114], [68, 88], [84, 58], [112, 34], [150, 23], [204, 33], [264, 58], [334, 90], [404, 114], [464, 130], [512, 138]]
const heightAt = (line: readonly Point[], x: number) => {
  const i = Math.max(1, line.findIndex(([px]) => px >= x))
  const [[ax, ay], [bx, by]] = [line[i - 1]!, line[i]!]
  return ay + ((x - ax) / (bx - ax || 1)) * (by - ay)
}
function within(shape: readonly Point[], x: number, y: number) {
  let hit = false
  shape.forEach(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length]!
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) hit = !hit
  })
  return hit
}
export function heldWave() {
  const [crest, barrel] = [curve(CREST, 10), curve(HELD, 10)]
  const hollow = [...barrel, ...curve([[126, 153], [84, 153], [70, 124], [76, 88]], 8)]
  const inside = (x: number, y: number) => within(hollow, x, y)
  const layer = new Layer(W, 152)
  const deep = spread(8, '#081538', '#0c2450', '#123c66', '#22637f')
  layer.fill(60, 40, 170, 151, (x, y) => {
    if (!inside(x, y)) return undefined
    const { far, along } = nearest(barrel, x, y)
    return dither(deep, 0.86 - far / 58 + Math.sin(far * 0.46 + along * 5) * 0.1, x, y)
  })
  // Glints along the top edge
  crest.forEach(([x, y], i) => { if (noise(i / 5, 2, 8) > 0.34) layer.ellipse(x, y + 1, 2.6, 1.2, hex('#cfeee0')) })
  layer.stamp(bent({ under: HELD, ramp: ['#0c2350', '#123a6c', '#1a5a86', '#2f8399', '#69b7ae', '#b9e6cd'], foam: ['#6fb3c0', '#a9dcd4', '#e2f7e8', '#ffffff'], seed: 11, still: true, top: 0, h: 152 }, (x, y) => y > heightAt(crest, x) && !inside(x, y)))
  return layer
}

// And now it comes. Its tip hangs over the team
const FALLS: Point[] = [[74, 96], [66, 76], [84, 56], [124, 44], [184, 44], [250, 58], [318, 84], [384, 116], [440, 146], [476, 170]]
export const LOOSE = { h: 236, top: -64 }
export function looseWave() {
  const under = curve(FALLS, 12)
  const outer = curve([[60, 92], [36, 70], [30, 40], [52, 4], [96, -40], [140, -70]], 10)
  return bent({ under: FALLS, ramp: ['#061230', '#0a2148', '#0f3b64', '#1a627e', '#3f9b98', '#9fdcc4'], foam: ['#4f9aa6', '#93d0c8', '#d4f2e4', '#ffffff'], seed: 23, still: false, ...LOOSE }, (x, y) => {
    if (x < 74) return y < 92 && x > (outer.find(([, py]) => py <= y)?.[0] ?? 30)
    return y < heightAt(under.filter(([px], i, all) => i === 0 || px > all[i - 1]![0]), x)
  })
}

export const SKIES: Record<string, () => Layer> = { sky1: halted, sky3: torn, springTide: morning, kilnHeat: noon, thunderhead: thunder, overgrowth: green, longDusk: dusk }
