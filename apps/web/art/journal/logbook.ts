import { hex, type RGB } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { noise } from '../scenes/kit/chance.ts'
import { mix, pick, tones } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { faded, put, ROPE, tile, type Paint } from '../ui/kit.ts'

const INK = hex('#17142e')
const PAPER = tones('#8a6a3a', '#b89358', '#cdb584', '#eadcb8', '#f8eed6', '#fffdf5')
const CANVAS = tones('#6e5334', '#8c6d46', '#a98a5c', '#c2a574', '#d6bd8d', '#ead7ab')
const HIDE = tones('#3a1a16', '#5f2b1f', '#84402a', '#a75a39', '#c97c52')

// Sailcloth boards, leather on the corners
export function cover(): Canvas {
  const size = 72
  const board = new Layer(size, size + 4)
  const inside = (x: number, y: number) => {
    const [dx, dy] = [Math.min(x, size - 1 - x), Math.min(y, size - 1 - y)]
    return dx >= 0 && dy >= 0 && dx + dy >= 2
  }
  board.fill(0, 0, size - 1, size - 1, (x, y) => {
    if (!inside(x, y)) return undefined
    const [dx, dy] = [Math.min(x, size - 1 - x), Math.min(y, size - 1 - y)]
    const edge = Math.min(dx, dy)
    const lit = Math.min(x, y) <= Math.min(size - 1 - x, size - 1 - y)
    if (edge === 0 || dx + dy === 2) return INK
    const leather = dx + dy < 17
    if (edge === 1) return leather ? HIDE[lit ? 4 : 1]! : CANVAS[lit ? 5 : 1]!
    if (leather) return dx + dy === 16 ? HIDE[0]! : dx + dy === 14 && (x + y * 3) % 4 < 2 ? PAPER[3]! : pick(HIDE, 0.46 + (noise(x / 3, y / 3, 2) - 0.5) * 0.4)
    const weave = ((x % 3 === 0 ? 1 : 0) + (y % 3 === 0 ? 1 : 0)) * -0.07
    if (edge === 4) return (dx < dy ? y : x) % 5 < 3 ? PAPER[5]! : CANVAS[1]!
    return pick(CANVAS, 0.58 + weave + (noise((x % 36) / 5, (y % 36) / 5, 7) - 0.5) * 0.24)
  })
  for (let y = size; y < size + 4; y++) for (let x = 0; x < size; x++) if (inside(x, y - 4)) put(board, x, y, faded(hex('#0b0818'), 0.5))
  return board
}

export const PAGE = { top: 5, outer: 7, bottom: 8, gutter: 16 }
export function page(side: 'left' | 'right' | 'single'): Canvas {
  const [width, height] = [PAGE.outer + 16 + PAGE.gutter, PAGE.top + 16 + PAGE.bottom]
  return tile(width, height, (px, y) => {
    const x = side === 'left' ? px : width - 1 - px
    const [low, high] = [height - 1 - y, y]
    const other = side === 'single' ? width - 1 - x : Infinity
    const leaf = Math.min(x, low, other)
    if (leaf + Math.min(high, low) < 1) return null
    if (high === 0 || leaf === 0) return PAPER[0]!
    if (high === 1) return PAPER[5]!
    if (leaf < 5) return leaf % 2 ? PAPER[3]! : PAPER[1]!
    if (side === 'single') return null
    const deep = x - (width - PAGE.gutter)
    return deep > 0 ? faded(hex('#5a3c2c'), Math.min(0.5, (Math.floor(deep / 3) * 3) / 34)) : null
  })
}

// Rope laced through both halves
export function spine(): Canvas {
  const [width, height] = [22, 40]
  return tile(width, height, (x, y) => {
    const middle = Math.abs(x - 10.5)
    if (y >= 12 && y < 22) {
      const lace = y - 12
      if (middle > 9.5) return null
      if (lace === 0 || lace === 9 || middle > 8.6) return ROPE[0]!
      return ROPE[1 + ((x + lace * 2) % 6 < 2 ? 0 : (x + lace * 2) % 6 < 4 ? 2 : 3)]!
    }
    if (middle < 1) return hex('#2c1a1c')
    if (middle < 3) return hex('#6b4a36')
    return null
  })
}

const CARDS = { story: '#b8362a', side: '#2c5f97', errands: '#e0a435', achievement: '#6a3a9c' } as const
// Index cards that stand out above the pages
export function index(name: keyof typeof CARDS, open: boolean): Canvas {
  const [width, height] = [28, 24]
  const base = hex(CARDS[name])
  const at = (amount: number, to: RGB = hex('#ffffff')) => mix(base, to, amount)
  return tile(width, height, (x, y) => {
    const side = Math.min(x, width - 1 - x)
    if (side + y < 3) return null
    if (side === 0 || y === 0 || side + y === 3) return INK
    if (y === 1) return at(0.5)
    if (side === 1) return x === 1 ? at(0.3) : at(0.34, INK)
    if (y === 4 && side > 3) return at(0.42)
    if (!open && y > height - 6) return at((y - height + 7) * 0.08, INK)
    return base
  })
}

const NOTES = {
  note: ['#8a6a3a', '#fffdf5', '#fbf1d8', '#dcc593'], sky: ['#4c6c80', '#f7fdff', '#ddeef0', '#a4c4cc'], rose: ['#94604e', '#fff8f2', '#fbe0d2', '#dcae98'], leaf: ['#5f7444', '#fcfff2', '#e6efcb', '#b6c78f'],
} as const
export const NOTE_SLICE = { top: 6, side: 6, bottom: 9 }
// Torn from a pad, no two edges alike
export function note(name: keyof typeof NOTES): Canvas {
  const [rim, bright, sheet, shade] = tones(...NOTES[name]) as [RGB, RGB, RGB, RGB]
  const [width, height] = [44, 47]
  const tear = (x: number) => (noise((x % 32) / 2.4, 4, name.length) > 0.54 ? 1 : 0)
  const inside = (x: number, y: number) => x >= 0 && x < width - 2 && y >= 0 && y < height - 4 - tear(x)
  return tile(width, height, (x, y): Paint | null => {
    if (!inside(x, y)) return inside(x - 2, y - 3) ? faded(INK, 0.36) : null
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return rim
    if (x === 1 || y === 1) return bright
    if (!inside(x, y + 2) || x === width - 4) return shade
    return sheet
  })
}

// Oddment's buttons hold everything up
const BUTTONS = { red: ['#6d1a1c', '#c8402f', '#ff9a7c'], blue: ['#1f3a6a', '#3f74b8', '#a5d0f2'], brass: ['#5a3208', '#d8942d', '#ffe08f'], green: ['#1f4a2a', '#4c9a54', '#b5e09a'] } as const
export function button(name: keyof typeof BUTTONS): Canvas {
  const [dark, body, bright] = tones(...BUTTONS[name]) as [RGB, RGB, RGB]
  const layer = new Layer(13, 14)
  for (let y = 0; y < 14; y++) for (let x = 0; x < 13; x++) if ((x - 6.5) ** 2 + (y - 7.5) ** 2 < 30) put(layer, x, y, faded(INK, 0.35))
  layer.ellipse(5, 5, 5.3, 5.3, INK)
  layer.ellipse(5, 5, 4.3, 4.3, body)
  layer.each((color, x, y) => (color === body || (color[0] === body[0] && color[1] === body[1]) ? (x + y < 6 ? bright : x + y > 14 ? dark : undefined) : undefined))
  for (const [x, y] of [[4, 4], [6, 4], [4, 6], [6, 6]] as const) layer.dot(x, y, dark)
  return layer
}

const HEMP = { d: ROPE[0]!, m: ROPE[1]!, l: ROPE[2]!, h: ROPE[4]!, r: hex('#c8402f'), k: INK }
const ROPE_ROWS = ['dddddddddddddd', 'hhllhhllhhllhh', 'llmmllmmllmmll', 'mmddmmddmmddmm', 'dddddddddddddd']
export const KNOT = { width: 14, height: 15 }
export function knot(): Canvas {
  const layer = new Layer(KNOT.width, KNOT.height)
  layer.sprite(ROPE_ROWS, HEMP, 0, 4)
  layer.sprite([
    '...dddddd...',
    '..dhhhhlld..',
    '.dhhlldllmd.',
    'dhhlddhdllmd',
    'dhlddhllddmd',
    'dllhhllmmddd',
    'dllllmmdhlmd',
    '.dmmmdddhlmd',
    '..ddddrdlmd.',
    '.....drrdd..',
    '.....drrd...',
    '......drd...',
    '.......d....',
  ], HEMP, 1, 1)
  return layer
}
// Marks where the next knot goes
export function loop(): Canvas {
  const layer = new Layer(KNOT.width, KNOT.height)
  layer.sprite(ROPE_ROWS, HEMP, 0, 4)
  layer.sprite(['kk', 'ww', 'ww', 'ww', 'ww', 'kk'], { k: INK, w: hex('#fffdf5') }, 6, 3)
  return layer
}

// Drawn in the margin while thinking
export function rose(): Canvas {
  const size = 96
  const layer = new Layer(size, size)
  const ink = hex('#e2cd9c')
  const deep = hex('#d3b984')
  const c = size / 2
  for (const r of [44, 42, 30]) for (let a = 0; a < 720; a++) {
    const t = (a / 360) * Math.PI
    layer.dot(c + Math.cos(t) * r, c + Math.sin(t) * r, ink)
  }
  for (let i = 0; i < 32; i++) {
    const t = (i / 16) * Math.PI
    layer.line([[c + Math.cos(t) * 42, c + Math.sin(t) * 42], [c + Math.cos(t) * (i % 4 ? 38 : 34), c + Math.sin(t) * (i % 4 ? 38 : 34)]], ink)
  }
  const point = (turn: number, reach: number, wide: number) => {
    const [x, y] = [Math.sin(turn), -Math.cos(turn)]
    const tip = [c + x * reach, c + y * reach] as const
    const side = (way: number) => [c + (x - y * way) * wide, c + (y + x * way) * wide] as const
    layer.poly([tip, side(1), [c, c]], deep)
    layer.line([tip, side(1), [c, c], tip, side(-1), [c, c]], deep)
  }
  for (let i = 0; i < 4; i++) point(((i + 0.5) / 2) * Math.PI, 24, 5)
  for (let i = 0; i < 4; i++) point((i / 2) * Math.PI, 40, 7)
  return layer
}

// Oak frame around old deck planks
export function frame(): Canvas {
  const OAK = tones('#3b1f1a', '#5e3423', '#84502f', '#a86c3c', '#c98d4f', '#e3b06a', '#f5d08d')
  const [size, rim] = [80, 10]
  const layer = new Layer(size, size + 3)
  layer.fill(0, 0, size - 1, size - 1, (x, y) => {
    const [dx, dy] = [Math.min(x, size - 1 - x), Math.min(y, size - 1 - y)]
    const edge = Math.min(dx, dy)
    const across = dy <= dx
    const lit = across ? y < rim : x < rim
    if (edge === 0) return INK
    if (edge < rim) {
      if (dx === dy) return OAK[1]!
      if (edge === 1) return OAK[lit ? 6 : 4]!
      if (edge === rim - 1) return INK
      if (edge === rim - 2) return OAK[lit ? 1 : 5]!
      const grain = noise((across ? x % 60 : x) / (across ? 9 : 1.6), (across ? y : y % 60) / (across ? 1.6 : 9), 5)
      return pick(OAK, 0.6 + (grain - 0.5) * 0.36)
    }
    const row = (y - rim) % 20
    if (row === 0) return hex('#241311')
    if (row === 1) return hex('#6b4334')
    const plank = Math.floor((y - rim) / 20)
    if (y < rim + 4) return hex('#33201c')
    return pick(tones('#432a25', '#4c302a', '#553730', '#5f3f36'), 0.5 + (noise(((x - rim) % 60) / 10, row / 1.7 + plank * 7, 11) - 0.5) * 0.9)
  })
  for (const [x, y] of [[4, 4], [size - 6, 4], [4, size - 6], [size - 6, size - 6]] as const) layer.sprite(['hg', 'gd'], { h: hex('#fff0b8'), g: hex('#d8942d'), d: hex('#5a3208') }, x, y)
  for (let y = size; y < size + 3; y++) for (let x = 2; x < size; x++) put(layer, x, y, faded(INK, 0.4))
  return layer
}

// Red ink, pressed unevenly
export function rubber(): Canvas {
  const size = 40
  return tile(size, size, (x, y) => {
    const edge = Math.min(x, y, size - 1 - x, size - 1 - y)
    const corner = Math.min(x, size - 1 - x) + Math.min(y, size - 1 - y)
    if (corner < 2 || (edge > 1 && edge !== 3)) return null
    return noise((x % 24) / 1.7, (y % 24) / 1.7, 21) > 0.7 ? null : hex('#b8362a')
  })
}

export function pouch(): Canvas {
  const layer = new Layer(44, 44)
  const skin = tones('#4a2418', '#74402a', '#9c6040', '#c48a5c')
  layer.ellipse(21, 28, 17, 13, (x, y) => pick(skin, 0.78 - (x - 8) / 44 - (y - 18) / 60 + (noise(x / 4, y / 4, 6) - 0.5) * 0.3))
  layer.poly([[12, 18], [9, 6], [16, 9], [21, 5], [27, 9], [33, 6], [30, 18]], (x) => pick(skin, 0.8 - (x - 9) / 40))
  layer.rect(11, 16, 21, 3, (x) => ROPE[x % 3 ? 3 : 1]!)
  layer.line([[30, 18], [35, 25]], ROPE[2]!, 1.6)
  layer.ellipse(21, 29, 5, 5, hex('#f0ae3c'))
  layer.ellipse(20, 28, 3, 3, hex('#ffe08f'))
  layer.outline(INK)
  return layer
}
