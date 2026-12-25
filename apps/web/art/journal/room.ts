import { hex } from '../kit/color.ts'
import { noise, random } from '../scenes/kit/chance.ts'
import { bayer, mix, pick, tones } from '../scenes/kit/color.ts'
import { curve, Layer } from '../scenes/kit/layer.ts'
import { faded, put, SHADOW } from '../ui/kit.ts'

const INK = hex('#17142e')
const WALL = tones('#17383f', '#1d474e', '#24575c', '#2b666a', '#327377')
const OAK = tones('#3b1f1a', '#5e3423', '#84502f', '#a86c3c', '#c98d4f', '#e3b06a', '#f5d08d')
const WHITE = tones('#8f8470', '#bdb196', '#ddd2b6', '#f3ead2', '#fffdf5')
const GLASS = tones('#2b5c66', '#4d8f95', '#8cc7c4', '#d4f0e6')
const BRASS = tones('#5a3208', '#ad701f', '#f0ae3c', '#ffe08f')

// Tongue and groove, painted once too often
export function wall(): Layer {
  const layer = new Layer(48, 64)
  layer.fill(0, 0, 47, 63, (x, y) => {
    const across = x % 12
    if (across === 0) return WALL[0]!
    if (across === 1) return WALL[4]!
    const board = Math.floor(x / 12)
    const grain = noise(x / 2, (y % 64) / 16 + board * 9, 5, 0)
    const chip = noise((x % 48) / 3, (y % 64) / 3, 12) > 0.86
    return chip ? WALL[1]! : pick(WALL, 0.52 + (board % 2) * 0.08 + (grain - 0.5) * 0.3)
  })
  return layer
}

// Sash window with nothing behind the panes yet
export function window(): Layer {
  const [width, height] = [132, 108]
  const layer = new Layer(width, height)
  layer.rect(4, 2, width - 8, height - 12, (x, y) => pick(WHITE, 0.78 - (x > width - 10 || y > height - 16 ? 0.3 : 0) - (y < 5 || x < 7 ? -0.18 : 0)))
  layer.outline(INK)
  const panes = [[10, 8, 54, 38], [68, 8, 54, 38], [10, 50, 54, 42], [68, 50, 54, 42]] as const
  for (const [left, top, w, h] of panes) {
    for (let y = top - 1; y <= top + h; y++) for (let x = left - 1; x <= left + w; x++) {
      const inside = x >= left && x < left + w && y >= top && y < top + h
      if (!inside) layer.set(x, y, y < top || x < left ? WHITE[0]! : WHITE[4]!)
      // Old glass keeps a slanted gleam
      else if ((x - left + y - top) % 40 < 4 && bayer(x, y) > 0.35) layer.set(x, y, GLASS[3]!, 110)
      else layer.set(x, y, INK, y - top < 2 ? 70 : 0)
    }
  }
  layer.rect(0, height - 11, width, 6, (_, y) => (y === height - 11 ? WHITE[4]! : y > height - 8 ? WHITE[1]! : WHITE[3]!))
  layer.rect(0, height - 5, width, 1, INK)
  for (let x = 2; x < width - 2; x++) for (let y = height - 4; y < height; y++) put(layer, x, y, faded(INK, 0.28))
  return layer
}

function jar(layer: Layer, x: number, base: number, width: number, height: number, seed: string) {
  const next = random(seed)
  const inks = tones('#d84a3a', '#f0ae3c', '#4fc4b0', '#fffdf5', '#6a5ac0', '#f2795c', '#79c474')
  layer.rect(x, base - height, width, height, GLASS[1]!)
  layer.rect(x + 1, base - height + 1, width - 2, height - 2, mix(GLASS[2]!, GLASS[3]!, 0.4))
  for (let y = base - 2; y > base - height * 0.76; y -= 3) for (let px = x + 1; px < x + width - 2; px += 3) {
    const ink = inks[Math.floor(next() * inks.length)]!
    layer.sprite(['.a', 'ab'], { a: ink, b: mix(ink, INK, 0.4) }, px + Math.floor(next() * 2), y - 1)
  }
  layer.rect(x + 1, base - height + 2, 1, height - 4, GLASS[3]!)
  layer.rect(x + 1, base - height - 3, width - 2, 3, (_, y) => (y === base - height - 3 ? BRASS[3]! : BRASS[1]!))
}

const books = (layer: Layer, x: number, base: number, seed: string, count: number) => {
  const next = random(seed)
  const covers = ['#a8322e', '#2f5f9a', '#3b7a4a', '#c98a2b', '#6a3a7c', '#8a5a3a']
  let at = x
  for (let i = 0; i < count; i++) {
    const [w, h] = [4 + Math.floor(next() * 3), 17 + Math.floor(next() * 7)]
    const ink = hex(covers[Math.floor(next() * covers.length)]!)
    layer.rect(at, base - h, w, h, (px) => (px === at ? mix(ink, WHITE[4]!, 0.3) : px === at + w - 1 ? mix(ink, INK, 0.45) : ink))
    layer.rect(at, base - h + 3, w, 1, BRASS[2]!)
    layer.rect(at, base - 5, w, 1, BRASS[2]!)
    at += w
  }
  return at
}

function rolls(layer: Layer, x: number, base: number) {
  for (const [dx, dy, r] of [[0, 0, 4], [9, 0, 4], [18, 0, 4], [4, -7, 4], [13, -7, 4], [9, -14, 4]] as const) {
    layer.ellipse(x + dx + 4, base - 5 + dy, r, r, WHITE[3]!)
    layer.ellipse(x + dx + 4, base - 5 + dy, 2, 2, WHITE[1]!)
    layer.dot(x + dx + 4, base - 5 + dy, OAK[1]!)
  }
}

function board(layer: Layer, x: number, y: number, width: number) {
  layer.rect(x, y, width, 5, (px, py) => (py === y ? OAK[6]! : py === y + 4 ? OAK[1]! : pick(OAK, 0.6 + (noise(px / 9, py, 3) - 0.5) * 0.3)))
  for (const at of [x + 8, x + width - 12]) layer.poly([[at, y + 5], [at + 4, y + 5], [at + 4, y + 9], [at, y + 15]], OAK[2]!)
}

export function shelf(): Layer {
  const layer = new Layer(140, 96)
  books(layer, 6, 34, 'ledgers', 6)
  jar(layer, 46, 34, 20, 23, 'buttons')
  jar(layer, 70, 34, 14, 15, 'more')
  // Globe from before the tide left
  layer.ellipse(108, 20, 11, 11, (x, y) => (noise(x / 5, y / 5, 8) > 0.52 ? hex('#7fb069') : (x - 104) ** 2 + (y - 16) ** 2 < 14 ? GLASS[3]! : GLASS[1]!))
  layer.line(curve([[108, 7], [121, 12], [121, 27], [108, 33]], 8), BRASS[1]!)
  layer.rect(102, 32, 13, 2, BRASS[2]!)
  board(layer, 0, 34, 136)
  rolls(layer, 8, 78)
  layer.rect(44, 60, 26, 18, (x, y) => ((x - 44) % 13 === 0 || y === 60 || y === 77 ? OAK[1]! : pick(OAK, 0.62)))
  layer.rect(53, 66, 8, 3, BRASS[2]!)
    layer.ellipse(94, 70, 11, 8, (x, y) => (y < 66 && x < 95 ? hex('#ffd0c0') : hex('#d8604a')))
  layer.line(curve([[104, 72], [111, 68], [113, 62]], 6), hex('#d8604a'), 2.2)
  layer.line(curve([[84, 65], [77, 66], [79, 74], [85, 74]], 6), hex('#a83c30'), 1)
  layer.rect(90, 60, 8, 2, hex('#a83c30'))
  layer.rect(93, 58, 2, 2, hex('#a83c30'))
  board(layer, 0, 78, 136)
  layer.outline(INK)
  return drop(layer)
}

// Hanging things leave a wall shadow
function drop(layer: Layer): Layer {
  const out = new Layer(layer.width, layer.height)
  for (let y = 0; y < layer.height; y++) for (let x = 0; x < layer.width; x++) if (layer.has(x - 2, y - 3)) put(out, x, y, faded(INK, 0.34))
  out.stamp(layer)
  return out
}

// Tanker, Combat, Support: three hooks, one always empty
export function hooks(): Layer {
  const layer = new Layer(112, 92)
  layer.rect(2, 4, 106, 9, (x, y) => (y === 4 ? OAK[6]! : y === 12 ? OAK[1]! : pick(OAK, 0.62 + (noise(x / 12, y, 9) - 0.5) * 0.3)))
  const coat = tones('#a1660f', '#d8942d', '#f5bd3f', '#ffdf7a')
  layer.poly(curve([[14, 18], [6, 40], [4, 78], [40, 80], [38, 42], [31, 18]], 6), (x, y) => pick(coat, 0.72 - Math.abs(x - 18) / 46 + (noise(x / 4, y / 14, 3) - 0.5) * 0.7))
  layer.line([[22, 24], [23, 78]], coat[0]!)
  for (const y of [32, 46, 60]) layer.rect(25, y, 2, 2, hex('#5a3208'))
  layer.poly([[13, 18], [22, 26], [31, 18], [26, 13], [18, 13]], coat[1]!)
  const wool = tones('#7a1f2b', '#b8362a', '#e0604a')
  layer.poly([[52, 14], [47, 58], [55, 58], [57, 16]], (x, y) => pick(wool, (y % 10 < 4 ? 0.75 : 0.4) + (x % 3) * 0.05))
  layer.poly([[57, 14], [59, 48], [66, 48], [62, 14]], (x, y) => pick(wool, (y % 10 < 4 ? 0.95 : 0.55) - (x % 3) * 0.05))
  for (const x of [48, 51, 54]) layer.line([[x, 58], [x, 62]], wool[1]!)
  for (const x of [22, 56, 92]) {
    layer.rect(x - 1, 8, 3, 3, BRASS[3]!)
    layer.line(curve([[x, 10], [x, 17], [x + 4, 17], [x + 5, 13]], 6), BRASS[2]!, 1.6)
  }
  layer.sprite(['.o.....', 'wwwwwww', 'wkkwkww', 'wwwwwww', 'wkwkkkw', 'wwwwwww'], { o: OAK[1]!, w: WHITE[3]!, k: OAK[2]! }, 89, 19)
  layer.outline(INK)
  return drop(layer)
}

// Everything is signed for here
export function counter(): Layer {
  const [width, height] = [96, 72]
  const layer = new Layer(width, height)
  layer.fill(0, 0, width - 1, height - 1, (x, y) => {
    if (y === 0) return INK
    if (y < 14) {
      const grain = noise((x % 96) / 17, y / 1.4, 6, 0)
      return y === 1 ? OAK[6]! : pick(OAK, 0.78 + (grain - 0.5) * 0.34 - (y > 11 ? 0.12 : 0))
    }
    if (y < 19) return y === 14 ? OAK[6]! : y === 18 ? INK : OAK[y === 17 ? 2 : 4]!
    if (y < 23) return OAK[0]!
    const across = x % 48
    const [side, low] = [Math.min(across, 47 - across), y - 23]
    if (side < 4) return side === 0 ? OAK[0]! : side === 3 ? OAK[1]! : OAK[2]!
    if (low < 4) return low === 3 ? OAK[0]! : OAK[2]!
    return pick(OAK, 0.24 + (noise(across / 2, y / 40, 4) - 0.5) * 0.16)
  })
  return layer
}

export function inkwell(): Layer {
  const layer = new Layer(34, 44)
  layer.poly([[6, 40], [8, 28], [22, 28], [24, 40]], (x) => (x < 11 ? hex('#7f8fd8') : hex('#2d3a78')))
  layer.rect(10, 24, 10, 4, hex('#42529c'))
  layer.line(curve([[15, 26], [19, 14], [28, 3]], 8), WHITE[4]!, (t) => 1 + Math.sin(t * Math.PI) * 5)
  layer.line(curve([[15, 26], [19, 14], [28, 3]], 8), hex('#8cc7c4'))
  layer.outline(INK)
  return stood(layer)
}

export function buttons(): Layer {
  const layer = new Layer(36, 44)
  jar(layer, 5, 40, 24, 30, 'counter')
  layer.outline(INK)
  return stood(layer)
}

function stood(layer: Layer): Layer {
  const out = new Layer(layer.width, layer.height)
  for (let x = 2; x < layer.width - 1; x++) for (let y = layer.height - 4; y < layer.height; y++) if (layer.has(x - 2, layer.height - 5)) put(out, x, y, SHADOW)
  out.stamp(layer)
  return out
}
