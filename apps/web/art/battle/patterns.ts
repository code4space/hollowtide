import type { Element } from '@hollowtide/contracts'
import { hex, type RGB } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { fbm } from '../scenes/kit/chance.ts'
import { bayer } from '../scenes/kit/color.ts'
import { tile } from '../ui/kit.ts'

const SIZE = 32
type Tones = readonly [dark: RGB, base: RGB, light: RGB]
type Weave = (x: number, y: number) => 0 | 1 | 2

const TONES: Record<Element, Tones> = {
  tide: ['#4a97dc', '#5aa9ee', '#8cc9fb'], ember: ['#e8602c', '#ff7a45', '#ffa06a'], bloom: ['#55b045', '#6cc95a', '#8fe07c'],
  gale: ['#8fcac3', '#a9dcd6', '#cff0eb'], stone: ['#a5865f', '#b99a72', '#cfb48e'], spark: ['#f0c22e', '#ffd84a', '#ffe98c'],
  frost: ['#b2dcee', '#cdeefb', '#effbff'], venom: ['#83439f', '#9550b6', '#a764c6'], gloom: ['#3d3760', '#4b4470', '#5b5384'], lumen: ['#f7e28a', '#fff0a8', '#fffad6'],
} satisfies Record<Element, readonly string[]> as never

const turn = (value: number) => (value / SIZE) * Math.PI * 2
const grain = (x: number, y: number, seed: number) => fbm(x / 8, y / 8, seed, 4)

// What each banner is made of
const WEAVES: Record<Element, Weave> = {
  tide: (x, y) => { const at = (y + Math.round(Math.sin(turn(x) * 2) * 1.6) + 32) % 8; return at === 0 ? 2 : at === 4 ? 0 : 1 },
  ember: (x, y) => { const heat = grain(x, y * 0.6, 3) + (31 - y) / 90; return heat > 0.68 ? 2 : heat < 0.42 ? 0 : 1 },
  bloom: (x, y) => { const [u, v] = [(x + (y >> 3) * 4) % 8, y % 8]; return u === v || u + v === 7 ? 0 : v < 3 && u > 2 && u < 6 ? 2 : 1 },
  gale: (x, y) => (y % 6 === 0 && (x + y * 5) % 32 < 20 ? 2 : y % 6 === 3 && (x + y * 3) % 32 < 9 ? 0 : 1),
  stone: (x, y) => { const row = y >> 3; const joint = (x + (row % 2) * 8) % 16; return y % 8 === 7 || joint === 0 ? 0 : y % 8 === 0 || joint === 1 ? 2 : 1 },
  spark: (x, y) => { const at = (x + (y % 16 < 8 ? y % 8 : 8 - (y % 8)) + 32) % 16; return at < 2 ? 2 : at === 8 ? 0 : 1 },
  frost: (x, y) => { const facet = (x * 2 + y) % 32; const cross = (x - y * 2 + 96) % 32; return facet < 2 ? 2 : cross < 2 ? 0 : 1 },
  venom: (x, y) => { const cell = Math.hypot((x % 16) - 5, (y % 16) - 6); const small = Math.hypot((x % 16) - 12, (y % 16) - 13); return Math.abs(cell - 4) < 0.6 || Math.abs(small - 2) < 0.6 ? 2 : cell < 3 ? 0 : 1 },
  gloom: (x, y) => { const fog = grain(x * 0.7, y, 8); return fog > 0.56 + bayer(x, y) * 0.12 ? 2 : fog < 0.36 ? 0 : 1 },
  lumen: (x, y) => { const ray = (x + y * 2) % 32; return ray < 5 ? 2 : ray === 16 ? 0 : 1 },
}

const weave = (element: Element) => (): Canvas => {
  const tones = TONES[element].map((tone) => (typeof tone === 'string' ? hex(tone) : tone)) as unknown as Tones
  return tile(SIZE, SIZE, (x, y) => tones[WEAVES[element](x, y)])
}
export const PATTERNS = Object.fromEntries(Object.keys(WEAVES).map((element) => [`weave-${element}`, weave(element as Element)]))
