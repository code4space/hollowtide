import { hex } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { noise } from '../scenes/kit/chance.ts'
import { bayer, mix, pick } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { BRASS, cloth, INK, LEATHER, type CLOTH } from './inks.ts'
import { faded, put } from '../ui/kit.ts'

const SIZE = 72
export const COVER_SLICE = 18
const SHADOW = faded(hex('#0b0818'), 0.5)

// Leather boards with brass corners, cut into nine by the browser
export function cover(): Canvas {
  const board = new Layer(SIZE, SIZE + 4)
  const inside = (x: number, y: number) => {
    const [dx, dy] = [Math.min(x, SIZE - 1 - x), Math.min(y, SIZE - 1 - y)]
    return dx >= 0 && dy >= 0 && dx + dy >= 3
  }
  board.fill(0, 0, SIZE - 1, SIZE - 1, (x, y) => {
    if (!inside(x, y)) return undefined
    const [edge, lit] = [Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y), Math.min(x, y) <= Math.min(SIZE - 1 - x, SIZE - 1 - y)]
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return LEATHER[0]!
    if (edge === 1) return LEATHER[lit ? 6 : 2]!
    if (edge === 2) return LEATHER[lit ? 5 : 2]!
    // Stitches of waxed thread
    if (edge === 5 && (Math.abs(x - y) < 1000) && ((x === 5 || x === SIZE - 6 ? y : x) % 6 < 4)) return hex('#d9a066')
    if (edge === 6 && ((x === 6 || x === SIZE - 7 ? y : x) % 6 < 4)) return LEATHER[1]!
    const grain = noise((x % 36) / 2.2, (y % 36) / 2.2, 4) * 0.7 + bayer(x, y) * 0.16
    return pick(LEATHER, 0.3 + (grain - 0.4) * 0.34)
  })
  for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) corner(board, fx, fy)
  for (let y = SIZE; y < SIZE + 4; y++) for (let x = 0; x < SIZE; x++) if (inside(x, y - 4)) put(board, x, y, SHADOW)
  return board
}

function corner(board: Layer, right: number, low: number) {
  const far = 19
  for (let b = 0; b <= far; b++) for (let a = 0; a <= far - b; a++) {
    for (const [u, v] of [[a, b], [b, a]] as const) {
      const [x, y] = [right ? SIZE - 1 - u : u, low ? SIZE - 1 - v : v]
      if (!board.has(x, y) || u + v < 4) continue
      const rim = u + v === far || u === 0 || v === 0
      const shine = (right ? 0.1 : 0.24) + (low ? 0 : 0.24) + noise(u / 3, v / 3, 7) * 0.26 + (u + v) / 80
      board.dot(x, y, rim ? BRASS[0]! : u === 1 || v === 1 ? BRASS[low || right ? 5 : 7]! : pick(BRASS, 0.24 + shine))
    }
  }
  for (const [u, v] of [[6, 6], [12, 3], [3, 12]] as const) {
    const [x, y] = [right ? SIZE - 1 - u : u, low ? SIZE - 1 - v : v]
    board.rect(x - 1, y - 1, 3, 3, BRASS[1]!)
    board.dot(x, y, BRASS[7]!)
    board.dot(x - 1, y - 1, BRASS[6]!)
  }
}

// A cloth tab that stands out above the pages
export function ribbon(name: keyof typeof CLOTH, open: boolean): Canvas {
  const [width, height] = [32, 30]
  const inks = cloth(name)
  const band = new Layer(width, height)
  band.fill(0, 0, width - 1, height - 1, (x, y) => {
    const side = Math.min(x, width - 1 - x)
    if (side + y < 2) return undefined
    if (side === 0 || y === 0) return inks[0]!
    if (side === 1 || y === 1) return x === 1 || y === 1 ? inks[6]! : inks[2]!
    const weave = (x + y) % 2 ? 0.02 : -0.04
    const fold = Math.sin(((x % 14) / 14) * Math.PI * 2) * 0.05
    const low = !open && y > height - 9 ? ((y - height + 9) / 9) * 0.34 : 0
    if ((side === 3 && y > 3 && y % 4 < 2) || (y === 3 && side > 2 && x % 4 < 2)) return mix(inks[6]!, INK, 0.1)
    return pick(inks, (open ? 0.66 : 0.52) + weave + fold - low)
  })
  return band
}

// The marker that hangs out below
export function marker(): Canvas {
  const inks = cloth('secret')
  const tail = new Layer(12, 40)
  tail.fill(0, 0, 11, 39, (x, y) => {
    const cut = y > 32 && y - 32 > Math.abs(x - 5.5) * 1.2 + 0.5
    if (cut) return undefined
    if (x === 0 || x === 11) return inks[0]!
    return pick(inks, 0.62 - x / 26 + Math.sin(y / 5) * 0.08 + (y < 6 ? -0.3 + y * 0.05 : 0))
  })
  return tail
}
