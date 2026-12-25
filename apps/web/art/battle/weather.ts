import { hex, type RGB } from '../kit/color.ts'
import { Canvas } from '../kit/png.ts'
import { fbm, random } from '../scenes/kit/chance.ts'
import { bayer } from '../scenes/kit/color.ts'
import { faded, put, tile, type Paint } from '../ui/kit.ts'

const SIZE = 96
const wrap = (value: number) => ((value % SIZE) + SIZE) % SIZE

// Every tile repeats both ways
function strewn(seed: string, count: number, draw: (put: (dx: number, dy: number, paint: Paint) => void, chance: () => number, index: number) => void) {
  const canvas = new Canvas(SIZE, SIZE)
  const chance = random(seed)
  for (let i = 0; i < count; i++) {
    const [x, y] = [Math.floor(chance() * SIZE), Math.floor(chance() * SIZE)]
    draw((dx, dy, paint) => put(canvas, wrap(x + dx), wrap(y + dy), paint), chance, i)
  }
  return canvas
}

export const rain = (near: boolean) => () => strewn(`rain${near}`, near ? 22 : 34, (dot) => {
  const length = near ? 9 : 5
  for (let i = 0; i < length; i++) dot(-Math.floor(i / 3), i, faded(hex(near ? '#dff4ff' : '#8fc4ea'), near ? 0.85 : 0.6))
})

const EMBERS = ['#ffd84a', '#ff9a3c', '#ff5a2a'].map(hex)
export const embers = () => strewn('embers', 30, (dot, chance, i) => {
  const ink = EMBERS[i % 3]!
  dot(0, 0, ink)
  if (i % 3 === 0) for (const [x, y] of [[1, 0], [0, 1], [1, 1]] as const) dot(x, y, EMBERS[1]!)
  if (chance() > 0.5) dot(0, 1, faded(EMBERS[2]!, 0.6))
})

const POLLEN = ['#fff3a0', '#e8f7a0', '#ffd1ea'].map(hex)
export const pollen = () => strewn('pollen', 26, (dot, _chance, i) => {
  const ink = POLLEN[i % 3]!
  dot(0, 0, ink)
  if (i % 2) dot(1, 0, faded(ink, 0.7))
  if (i % 5 === 0) for (const [x, y] of [[0, 1], [1, 1], [2, 0], [-1, 0], [0, -1]] as const) dot(x, y, faded(ink, 0.65))
})

export const stars = () => strewn('stars', 30, (dot, _chance, i) => {
  dot(0, 0, hex('#ffffff'))
  if (i % 4 === 0) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) dot(x, y, faded(hex('#c3a8ff'), 0.8))
})

const CLOUD = { w: 192, h: 44 }
const CLOUDS = ['#1b1a3a', '#262650', '#343668', '#474b84'].map(hex)
// Heavy bank that hangs from the top
export const cloud = () => tile(CLOUD.w, CLOUD.h, (x, y) => {
  const lump = fbm(x / 24, y / 60, 5, CLOUD.w / 24)
  const edge = 16 + lump * 34
  if (y > edge) return null
  const depth = (edge - y) / 12
  const tone = Math.min(3, Math.max(0, 3 - depth + (bayer(x, y) - 0.5) * 0.9))
  return CLOUDS[Math.round(tone)]!
})
// The same bank lit from behind
export const cloudLit = () => {
  const lit = ['#4c5298', '#7c86c8', '#b7c4ee', '#eef4ff'].map(hex)
  const source = cloud()
  return tile(CLOUD.w, CLOUD.h, (x, y) => {
    const [r, g, b, alpha] = source.get(x, y)
    if (!alpha) return null
    const tone = CLOUDS.findIndex((ink) => ink[0] === r && ink[1] === g && ink[2] === b)
    const near = 1 - Math.abs(x - 96) / 62
    return near > bayer(x, y) * 0.9 ? lit[tone]! : null
  })
}

const VINE = { stem: hex('#2c5a2c'), leaf: hex('#5fae4a'), light: hex('#9fd86a'), dark: hex('#1d3d24'), bloom: hex('#ff9ec4') }
// Upper left corner, mirrored for the others
export function vine(): Canvas {
  const canvas = new Canvas(88, 72)
  const chance = random('vine')
  const leaf = (x: number, y: number, flip: number) => {
    for (const [dx, dy, ink] of [[0, 0, 'dark'], [1, 0, 'leaf'], [2, 0, 'leaf'], [3, 0, 'dark'], [1, -1, 'light'], [2, -1, 'leaf'], [1, 1, 'leaf'], [2, 1, 'dark'], [3, 1, 'dark']] as const) put(canvas, x + dx * flip, y + dy, VINE[ink])
  }
  for (const [startX, startY, angle0, length] of [[0, 6, 0.1, 84], [0, 22, 0.5, 60], [8, 0, 1.2, 62], [30, 0, 0.7, 48], [0, 42, 0.2, 34]] as const) {
    let [x, y, angle] = [startX as number, startY as number, angle0 as number]
    for (let i = 0; i < length; i++) {
      angle += (chance() - 0.5) * 0.5
      x += Math.cos(angle)
      y += Math.sin(angle) * 0.8
      put(canvas, Math.round(x), Math.round(y), VINE.stem)
      put(canvas, Math.round(x), Math.round(y) + 1, VINE.dark)
      if (i % 4 === 1) leaf(Math.round(x), Math.round(y) - 1, chance() > 0.5 ? 1 : -1)
      if (i % 17 === 9) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) put(canvas, Math.round(x) + dx, Math.round(y) + dy + 1, VINE.bloom)
    }
  }
  return canvas
}

const DISC = 56
export const eclipse = () => tile(DISC, DISC, (x, y) => {
  const [dx, dy] = [x - DISC / 2 + 0.5, y - DISC / 2 + 0.5]
  const radius = Math.hypot(dx, dy)
  if (radius < 15) return hex('#120e2a')
  if (radius < 16.2) return hex('#fff6dd')
  if (radius < 18) return dx + dy < 0 ? hex('#ffe27a') : hex('#c3a8ff')
  const ray = 1 - (radius - 18) / 10 + Math.sin(Math.atan2(dy, dx) * 9) * 0.18
  return ray > bayer(x, y) ? faded(hex('#8a78c8'), 0.85) : null
})

const FOAM: RGB = hex('#e8fbff')
// Rising water with a foam line, repeats sideways
export const water = () => tile(96, 40, (x, y) => {
  const turn = (x / 96) * Math.PI * 2
  const crest = Math.round(5 + Math.sin(turn * 2) * 2.2 + Math.sin(turn * 5 + 1) * 1.2)
  if (y < crest) return null
  if (y === crest) return FOAM
  if (y === crest + 1) return hex('#9adcf2')
  const streak = fbm(x / 12, y / 3, 9, 8) > 0.62
  const tone = streak ? '#7cc6ea' : y - crest > 16 ? '#1d5c9e' : '#2f7fc0'
  return faded(hex(tone), 0.72)
})

// Momentum swell, gold like the bar it replaces
export const swell = () => tile(32, 24, (x, y) => {
  const turn = (x / 32) * Math.PI * 2
  const crest = Math.round(3 + Math.sin(turn) * 1.6 + Math.sin(turn * 2 + 1) * 0.8)
  if (y < crest) return null
  if (y === crest) return hex('#fff0b8')
  if (y <= crest + 1) return hex('#ffcf73')
  return (x + y * 3) % 16 < 3 && y % 5 === 0 ? hex('#ffcf73') : hex('#d8942d')
})
