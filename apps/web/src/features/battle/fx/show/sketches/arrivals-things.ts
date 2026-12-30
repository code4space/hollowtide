import type { Point } from '../../elements'
import type { Brush } from '../brush'
import { luck, range } from '../kit'
import { DARK, lit, mapped, shaped } from './drawn'

const CRUST = ['#6b3416', '#96501f', '#c2762f', '#e09a48', '#f7c876'] as const
const CRUMB = ['#e9bd7c', '#f8dda8', '#fff0cf'] as const

// Where a loaf tears, a little further left or right in every row
const tear = (y: number) => 25 + [0, 2, 1, 3, 1, -1, 1, 0, -2, 0, 2, 1][y % 12]!
function loafAt(x: number, y: number) {
  const [u, v] = [(x - 24.5) / 24.5, (y - 17) / (y < 17 ? 17 : 11)]
  if (Math.abs(u) ** 2.2 + Math.abs(v) ** 2.2 > 1) return null
  // Three cuts across the top, floured
  const cut = [-0.5, 0, 0.5].some((way) => Math.abs(u - way - v * 0.22) < 0.05 && v < 0.05)
  const lip = [-0.5, 0, 0.5].some((way) => Math.abs(u - way - v * 0.22) < 0.11 && v < 0.12)
  if (cut) return '#ffdf8f'
  return lip ? '#fff3d6' : lit(CRUST, u, v)
}
export const LOAF = shaped(50, 29, loafAt)
const half = (way: 1 | -1) => shaped(50, 29, (x, y) => {
  const inside = (x - tear(y)) * way
  const crust = inside < 0 ? null : loafAt(x, y)
  if (!crust || inside > 6) return crust
  return inside < 1 ? CRUMB[0] : CRUMB[luck(x * 3 + y * 7) > 0.8 ? 0 : inside > 4 ? 1 : 2]
})
export const TORN = [half(-1), half(1)] as const
export const PIECE = mapped([
  '     ddd      ',
  '   ddbbbdd    ',
  '  dbbaabbbdd  ',
  ' dbaaabbbbbcd ',
  ' bbabbbbbbccc ',
  'cbbbbbbwwwwwcc',
  'cbbwwwwwwowwwc',
  'cwwwowwwwwwwwc',
  ' cwwwwwwowwcc ',
  '  ccccccccc   ',
], { a: CRUST[4], b: CRUST[3], c: CRUST[1], d: CRUST[2], w: CRUMB[2], o: CRUMB[0] })

export const MATCH = shaped(7, 46, (x, y) => {
  if (y < 11) return ((x - 3) / 3.6) ** 2 + ((y - 5) / 5.8) ** 2 <= 1 ? (x < 3 && y < 6 ? '#ff9a7a' : x > 4 ? '#a82a2a' : '#dc4a3a') : null
  return x < 1 || x > 5 ? null : ['', '#f7dca4', '#f7dca4', '#e3bd7c', '#e3bd7c', '#b98a50'][x]!
})

export const CLOVER = mapped([
  '  gg   gg  ',
  ' gllg gllg ',
  'gllllgllllg',
  'glldlgldllg',
  ' gglddglgg ',
  '   gdddg   ',
  ' gglddglgg ',
  'glldlgldllg',
  'gllllgllllg',
  ' gllg gllg ',
  '  gg s gg  ',
  '     s     ',
  '     ss    ',
  '      ss   ',
], { g: '#4fae4a', l: '#93dc6a', d: '#2f7a3a', s: '#3a8a40' })
const GRASS = ['#2c6e3a', '#3f9148', '#5fb552', '#93dc6a'] as const
export const MOUND = shaped(48, 21, (x, y) => {
  const u = (x - 23.5) / 24
  const top = 19 * (1 - u * u) ** 0.6 + luck(x) * 2.4
  const high = 20 - y
  if (high > top || Math.abs(u) > 1) return null
  if (high < 4 - Math.abs(u) * 3) return luck(x + y * 9) > 0.7 ? '#8a5a34' : '#6b4226'
  return luck(x * 5 + y * 11) > 0.93 ? '#fff6dd' : lit(GRASS, u, -high / 19 + 0.25)
})

// Letters of ice, bright above and hung with icicles below
const LETTERS = {
  B: ['#### ', '#   #', '#### ', '#   #', '#   #', '#### '],
  R: ['#### ', '#   #', '#### ', '# #  ', '#  # ', '#   #'],
}
const ICE = ['#ffffff', '#eafaff', '#c5ecfa', '#98d6f0', '#66b3dc', '#4d8fc4'] as const
const icy = (rows: readonly string[]) => shaped(15, 24, (x, y) => {
  const [column, row] = [Math.floor(x / 3), Math.floor(y / 3)]
  if (row < 6) return rows[row]![column] === '#' ? ICE[row] : null
  const long = [5, 2, 0, 3, 6][column]!
  return rows[5]![column] === '#' && x % 3 === 1 && y - 18 < long ? ICE[2] : null
}, '#1f3f78')
export const COLD = { B: icy(LETTERS.B), R: icy(LETTERS.R) }

const LINEN = ['#8f86c4', '#b9b0e0', '#ddd7f4', '#f6f3ff'] as const
export const PILLOW = shaped(46, 32, (x, y) => {
  const [u, v] = [(x - 22.5) / 23, (y - 15.5) / 16]
  // Drawn in along the sides, out at the corners
  const [side, end] = [1 - 0.16 * (1 - u * u), 1 - 0.12 * (1 - v * v)]
  if (Math.abs(v) > side || Math.abs(u) > end) return null
  if (Math.abs(v) > side - 0.12 || Math.abs(u) > end - 0.08) return u * 0.3 + v > 0.2 ? '#1f6a78' : '#3a9aa4'
  return (u + v * 0.4 + 2) % 0.5 < 0.12 ? '#c9b8ee' : lit(LINEN, u * 0.9, v * 0.9)
})
export const NIGHTCAP = shaped(34, 28, (x, y) => {
  if (Math.hypot(x - 29.5, y - 15.5) < 4.2) return Math.hypot(x - 28.4, y - 14.2) < 1.8 ? '#fff3c4' : x > 30 ? '#c98a1a' : '#ffd35c'
  if (y > 21) return x < 1 || x > 23 || (y > 26 && (x < 2 || x > 22)) ? null : y < 24 ? '#ffffff' : '#cfc6ee'
  const up = (21 - y) / 21
  const [middle, wide] = [12 + up ** 2 * 11, 10.6 * (1 - up ** 1.5) + 1.4]
  const tail = x > 21 && y < 13 && Math.hypot(x - 21, y - 11) < 10 && Math.hypot(x - 20, y - 12) > 5.4
  if (Math.abs(x - middle) > wide && !tail) return null
  const stripe = Math.floor((x * 0.35 + y) / 4) % 2
  return x - middle > wide * 0.45 ? (stripe ? '#5b4f9e' : '#a79bd8') : stripe ? '#7b6cc4' : '#ece6ff'
})
export const FEATHER = mapped([
  '      wwww  ',
  '   wwwwwwww ',
  ' wwwwwllwwww',
  'wwwlllwwwl w',
  ' slwwwwll   ',
  's  llll     ',
], { w: '#ffffff', l: '#cfd6f2', s: '#9aa2cc' }, '#5b5f94')

// Patches of a quilt, each dark, main and light
const PATCHES = [['#1d5a68', '#2f8a92', '#7ccfcb'], ['#6a5aa8', '#9b8ad6', '#cdc2f2'], ['#b08a3a', '#ecc765', '#fff0b8']] as const
function patchAt(across: number, down: number) {
  const [p, q] = [(across + down) / 17, (across - down) / 17]
  const [patch, u, v] = [Math.floor(p) + Math.floor(q) * 2, p - Math.floor(p), q - Math.floor(q)]
  const [dark, main, light] = PATCHES[((patch % 3) + 3) % 3]!
  if (u < 0.13 || v < 0.13) return dark
  return u < 0.55 && v > 0.5 ? light : main
}
// Rounded where it is tucked under, with a white hem on top
export function quilt(b: Brush, { x, y }: Point, wide: number, tall: number, alpha: number) {
  if (tall < 14) return
  const half = Math.round(wide / 2)
  const top = (at: number) => y + Math.abs(at / half) ** 3 * 12 + Math.sin(at * 0.24)
  const low = (at: number) => y + tall - Math.abs(at / half) ** 6 * 7 + Math.sin(at * 0.45) * 1.6
  const along = range(25).map((i) => (i / 12 - 1) * half)
  b.poly([...along.map((at) => ({ x: x + at * (1 + 2 / half), y: top(at) - 2 })), ...along.reverse().map((at) => ({ x: x + at * (1 + 2 / half), y: low(at) + 2 }))], DARK, alpha)
  for (let at = -half; at < half; at += 2) {
    const start = Math.round(top(at))
    for (let row = start; row < low(at); row += 2) b.rect(x + at, row, 2, 2, row < start + 7 ? '#ffffff' : row < start + 9 ? '#b9b0e0' : patchAt(at, row - y), alpha)
  }
}

export const HANDSET = shaped(40, 19, (x, y) => {
  const u = Math.abs(x - 19.5)
  const cup = u > 9.5 && u < 19.5 && y > 7 + (u < 11 ? 1 : 0)
  if (cup && y > 15) return x > 19 && u > 16 ? '#8a5a14' : '#ffd35c'
  const [out, within] = [(u / 20) ** 2 + ((y - 14) / 14) ** 2, (u / 13) ** 2 + ((y - 15) / 9) ** 2]
  if (!cup && !(out <= 1 && within > 1 && y < 14)) return null
  return y < 3 || (y < 6 && x < 15) ? '#ff9a7a' : u > 16 || y > 12 ? '#a82a2a' : '#dc4a3a'
})
const TIMBER = ['#5a3a2a', '#83583a', '#a87850'] as const
export const POLE = shaped(33, 78, (x, y) => {
  const cap = (at: number) => Math.abs(x - at) < 3 && y < 7
  if ([4, 28].some(cap)) return y < 2 ? '#e4fff8' : y % 3 === 2 ? '#2f8f8a' : x % 12 < 5 ? '#7fe6d6' : '#4fc0b4'
  if (y > 7 && y < 12) return x < 1 || x > 31 ? null : y < 9 ? TIMBER[2] : y > 10 ? TIMBER[0] : TIMBER[1]
  if (y >= 12 && y < 24 && Math.abs(Math.abs(x - 16) - (24 - y)) < 1.2) return '#5f7f86'
  return Math.abs(x - 16) < 3 && y > 4 ? TIMBER[x < 15 ? 2 : x < 18 ? 1 : 0]! : null
})

const quaver = (light: string, main: string, dark: string) => mapped([
  '        aa     ',
  '        aaa    ',
  '        ababb  ',
  '        ab bbb ',
  '        ab  bbb',
  '        ab   bb',
  '        ab   cb',
  '        ab   b ',
  '        ab  c  ',
  '        ab     ',
  '        ab     ',
  '   aaaa ab     ',
  ' aawwaabab     ',
  ' awwaaabbb     ',
  'aawaaabbbc     ',
  'aaaaabbbbc     ',
  ' bbbbbbbc      ',
  '  bbbbcc       ',
], { w: '#ffffff', a: light, b: main, c: dark })
export const NOTES = [quaver('#b9f2c4', '#5cc98a', '#2c7a5a'), quaver('#fff3a8', '#ffcf4a', '#b57a1a'), quaver('#ffd0dc', '#ff7fa0', '#b53a68')] as const

export const UMBRELLA = shaped(62, 60, (x, y) => {
  const u = (x - 30.5) / 31
  const dome = 29 * Math.sqrt(Math.max(0, 1 - u * u))
  const hem = 30 - Math.abs(Math.sin(((u + 1) / 2) * Math.PI * 5)) * 5
  if (Math.abs(x - 30.5) < 1.5 && y < 4) return '#ffd35c'
  if (y >= 31 - dome && y < hem + 1 && Math.abs(u) <= 1) {
    // Ribs meet at the tip
    const across = u / Math.max(0.12, Math.sqrt(1 - ((31 - y) / 29) ** 2))
    const span = Math.floor(((Math.max(-0.99, Math.min(0.99, across)) + 1) / 2) * 5)
    const shade = across > 0.35 || y > 24 ? 1 : 0
    return span % 2 ? (shade ? '#e8c25a' : '#ffe08a') : shade ? '#23727e' : '#3f9ba3'
  }
  if (Math.abs(x - 30.5) < 1.5 && y > 24 && y < 54) return x < 30.5 ? '#c98f58' : '#83583a'
  const hook = Math.hypot(x - 35.5, y - 53.5)
  return y >= 53 && hook > 3.4 && hook < 6.4 ? (x < 35 ? '#dc4a3a' : '#a82a2a') : null
})

export const BLOCK = shaped(24, 24, (x, y) => {
  if (x < 0) return null
  const bolt = ['    ##', '   ## ', '  ##  ', ' #####', '   ## ', '  ##  ', ' ##   ', ' #    '][y - 8]?.[x - 9]
  if (bolt === '#') return '#ffe27a'
  if (x < 3 || y < 3) return y < 3 && x > 20 ? '#a58aa6' : '#c6aec4'
  if (x > 20 || y > 20) return '#54405f'
  if (y === 11 || y === 12) return x < 8 || x > 15 ? '#2fa39a' : '#7d6484'
  return luck(x * 3 + y * 17) > 0.86 ? '#6d5676' : '#8f7594'
})

const GLOVE = { w: '#ffffff', l: '#e6ddf8', d: '#a99acb', g: '#ffd35c', o: '#c98a1a' }
export const OPEN_HAND = mapped([
  '             www ',
  '            wwlll',
  '  gg   wwwwwwlld ',
  ' gggg wwwwwwwd   ',
  ' goggwwwwwwwwwwww',
  ' goggwwwwwwwwwlll',
  ' goggwwwwwwwwd   ',
  ' goggwwwwwwwwwwll',
  ' goggllwwwwwwwlld',
  ' gggg lllwwwwd   ',
  '  gg   ddllllwwl ',
  '          ddlllld',
], GLOVE)
export const SHUT_HAND = mapped([
  '  gg   wwww    ',
  ' gggg wwwwwwww ',
  ' goggwwwwwwdwww',
  ' goggwwwwwwwwwl',
  ' goggwwwwwwdwww',
  ' goggwwwwwwwwwl',
  ' goggllwwwwdwww',
  ' gggg llllwwwll',
  '  gg   dddllld ',
], GLOVE)
export const LANTERN = mapped([
  '    bbb    ',
  '   b   b   ',
  '    bbb    ',
  '  bbbbbbb  ',
  ' oooooooob ',
  '  yywwyyo  ',
  ' yywwwwyyo ',
  ' ywwwwwwyo ',
  ' ywwwwwwyo ',
  ' yywwwwyyo ',
  '  yywwyyo  ',
  ' bbbbbbbbo ',
  '  ooooooo  ',
], { b: '#ffd35c', o: '#b5701a', y: '#ffc04a', w: '#fffbe0' })

export const BOOT = shaped(27, 27, (x, y) => {
  if (y < 5) return x < 4 || x > 16 ? null : x < 9 ? '#ffffff' : '#d5cfe8'
  if (y > 23) return x < 3 || x > 26 ? null : '#3a2440'
  const toe = y > 13 && ((x - 16) / 10) ** 2 + ((y - 23) / 9) ** 2 <= 1
  if (!(x > 3 && x < 17) && !toe) return null
  return x < 7 || (toe && x > 17 && y < 18) ? '#ff8a7a' : x > 14 && y < 15 ? '#97282f' : y > 21 ? '#97282f' : '#d63a42'
})

// Comes down from above
export const BEAR_PAW = shaped(42, 62, (x, y) => {
  const u = (x - 20.5) / 20
  if (y < 26) return Math.abs(u) > 0.62 ? null : u < -0.3 ? '#4fa3a0' : u > 0.32 ? '#1d4f58' : y % 9 === 5 ? '#1d4f58' : '#2c7a80'
  if (y < 33) return Math.abs(u) > 0.74 ? null : u < -0.3 ? '#fff0b0' : u > 0.35 ? '#a3691a' : '#e6a83a'
  const palm = ((x - 20.5) / 20) ** 2 + ((y - 43) / 14) ** 2 <= 1
  const toe = [4.5, 15, 26, 36.5].find((at, i) => Math.hypot(x - at, y - (i % 3 ? 55 : 51)) < 5.4)
  if (toe !== undefined && Math.abs(x - toe) < 1.6 && y > 54) return '#f3e4c8'
  return palm || toe !== undefined ? lit(['#4a2a1c', '#6b3f28', '#8f5a38', '#b57a4c'], u, (y - 44) / 17) : null
})

// What it nearly said, and what it says instead
export function speech(b: Brush, { x, y }: Point, open: number, way: number, alpha = 1) {
  const [w, h] = [Math.round(25 * open), Math.round(14 * open)]
  if (h < 3) return
  for (const [grow, color] of [[2, DARK], [0, '#fff9ea']] as const) {
    b.rect(x - w - grow + 3, y - h - grow, (w + grow) * 2 - 6, (h + grow) * 2, color, alpha)
    b.rect(x - w - grow, y - h - grow + 3, (w + grow) * 2, (h + grow) * 2 - 6, color, alpha)
    b.poly([{ x: x - way * (3 - grow), y: y + h - 1 }, { x: x - way * (13 + grow), y: y + h - 1 }, { x: x - way * (14 + grow), y: y + h + 9 + grow * 1.5 }], color, alpha)
  }
}

export function zed(b: Brush, x: number, y: number, size: number, color: string, alpha = 1) {
  const thick = Math.max(2, Math.round(size / 4))
  for (const [grow, ink] of [[2, DARK], [0, color]] as const) {
    b.rect(x - size / 2 - grow / 2, y - size / 2 - grow / 2, size + grow, thick + grow, ink, alpha)
    b.stroke([{ x: x + size / 2 - thick / 2, y: y - size / 2 + thick }, { x: x - size / 2 + thick / 2, y: y + size / 2 - thick / 2 }], ink, thick + grow, thick + grow, alpha)
    b.rect(x - size / 2 - grow / 2, y + size / 2 - thick - grow / 2, size + grow, thick + grow, ink, alpha)
  }
}

// How full the battery is
export function gauge(b: Brush, { x, y }: Point, bars: number, size: number, alpha = 1) {
  const [w, h] = [Math.round(11 * size), Math.round(16 * size)]
  if (w < 4) return
  b.rect(x - 5, y - h - 6, 10, 6, DARK, alpha)
  b.rect(x - 3, y - h - 4, 6, 4, '#c98a1a', alpha)
  b.rect(x - w - 2, y - h - 2, w * 2 + 4, h * 2 + 4, DARK, alpha)
  b.rect(x - w, y - h, w * 2, h * 2, '#41345a', alpha)
  const tall = Math.floor((h * 2 - 4) / 3)
  range(bars).forEach((i) => {
    b.rect(x - w + 2, y + h - 2 - (i + 1) * tall + 1, w * 2 - 4, tall - 1, '#ffcf2e', alpha)
    b.rect(x - w + 2, y + h - 2 - (i + 1) * tall + 1, w * 2 - 4, 2, '#fff6a8', alpha)
  })
  b.rect(x - w + 2, y - h + 2, 2, h * 2 - 4, '#ffffff', alpha * 0.6)
}
