import { CREATURES } from '../../creatures/index.ts'
import { hex, type RGB } from '../../kit/color.ts'
import { Rig, STILL } from '../../kit/rig.ts'
import { boat } from '../kit/built.ts'
import { noise, spot } from '../kit/chance.ts'
import { bayer, dither, mix, spread, tones, type Ramp } from '../kit/color.ts'
import type { Layer } from '../kit/layer.ts'
import { stamp } from './figures.ts'
import type { Hour } from './palette.ts'
import { saveImage } from './sheet.ts'

const SKY = spread(16, '#070a20', '#0c1130', '#161a47', '#262760', '#3b3a78', '#5a4d8c')
const FAR = spread(9, '#8f7fb8', '#4b4a8c', '#2c3271', '#1d2559', '#141b46')
const NEAR = spread(9, '#a9a6d6', '#3c4a8e', '#232f6c', '#172152', '#0e153a', '#0a1030')
const STARS = tones('#5f5a94', '#a9a2d0', '#fff6de')
const [WIDE, HIGH] = [192, 420]
const ROUND = Math.PI * 2

// Everything here repeats sideways
const night = () => saveImage('title/wait/night', WIDE, HIGH, (layer) => layer.fill(0, 0, WIDE - 1, HIGH - 1, (x, y) => {
  const chance = spot(x, y, 41)
  if (y < HIGH - 50 && chance > 0.9965) return STARS[chance > 0.9992 ? 2 : chance > 0.998 ? 1 : 0]
  return dither(SKY, (y / HIGH) ** 2, x, y)
}))

const swell = (file: string, ramp: Ramp, height: number, high: number, seed: number) => saveImage(file, WIDE, height, (layer) => {
  const top = (x: number) => 9 - Math.sin((x / WIDE) * ROUND * 2) * high - Math.sin((x / WIDE) * ROUND * 5 + seed) * high * 0.3
  layer.fill(0, 0, WIDE - 1, height - 1, (x, y) => {
    const down = y - top(x)
    if (down < 0) return undefined
    if (down < 1) return ramp[0]
    const streaks = (noise((x / WIDE) * 12, y / 2.6, seed, 12) - 0.5) * 0.5
    return dither(ramp, 0.16 + (down / height) * 0.8 + streaks * Math.max(0.15, 1 - down / 60), x, y, 0.4)
  })
}, 24)

const glow = (layer: Layer, x: number, y: number, reach: number, color: RGB) => layer.each((under, px, py) => {
  const power = 1 - Math.hypot(px - x, py - y) / reach
  return power > 0 ? mix(under, color, power * 0.5) : undefined
})

// Loose dots, since the picture has no half tones
const halo = (layer: Layer, x: number, y: number) => layer.fill(0, 0, layer.width - 1, layer.height - 1, (px, py) => {
  const power = 1 - Math.hypot(px - x, py - y) / 26
  return !layer.has(px, py) && power * 0.8 > bayer(px, py) ? mix(hex('#5a4576'), hex('#d98c62'), power ** 1.6) : undefined
})

// A small one keeps the lamp lit until somebody comes
const rowboat = (hour: Hour) => saveImage('title/wait/boat', 84, 78, (layer) => {
  const { wood, lamp } = hour
  const rig = new Rig()
  CREATURES.find(({ id }) => id === 'brinepup')!.build(rig, { ...STILL, view: 'front', t: 0 })
  stamp(layer, rig, 24, 38, [36, 68])
  boat(layer, { x: 42, y: 72, length: 66, hull: spread(6, '#241f4d', '#33306a', '#454687', '#5d64a3', '#7f8bc0'), trim: wood.at(-1)!, inside: wood[0]!, stripe: hex('#d8b9a4') })
  layer.rect(62, 22, 2, 38, (x) => wood[x === 62 ? 5 : 3])
  layer.rect(55, 21, 9, 2, wood[5]!)
  layer.rect(54, 25, 7, 2, lamp.iron)
  layer.rect(55, 27, 5, 7, lamp.glass)
  layer.rect(56, 28, 3, 5, lamp.core)
  layer.rect(54, 34, 7, 2, lamp.iron)
  glow(layer, 57, 31, 30, hex('#ffb060'))
  halo(layer, 57, 31)
}, 64)

export function saveWaiting(hour: Hour) {
  night()
  swell('title/wait/swell-back', FAR, 60, 2.4, 3)
  swell('title/wait/swell-front', NEAR, 120, 3.6, 8)
  rowboat(hour)
}
