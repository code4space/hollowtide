import { hex } from '../kit/color.ts'
import type { Canvas } from '../kit/png.ts'
import { noise, spot } from '../scenes/kit/chance.ts'
import { pick, spread, tones } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { DUSK } from '../scenes/title/palette.ts'
import { BRASS, faded, frame, INK, tile, WOOD } from '../ui/kit.ts'

// Old timbers under the ring, repeats both ways
export function quay(): Layer {
  const [size, row] = [96, 24]
  const layer = new Layer(size, size)
  const ramp = spread(8, '#0d0b22', '#17122e', '#221a3c', '#2f2347', '#3f2e52')
  layer.fill(0, 0, size - 1, size - 1, (x, y) => {
    const beam = Math.floor(y / row)
    const down = y % row
    const joint = (x + beam * 37) % size
    if (down === row - 1 || joint === 0) return ramp[0]!
    const grain = noise(((x + beam * 37) % size) / 8, y / 1.7, 5, 12) - 0.5
    const bolt = down > 9 && down < 14 && (joint === 5 || joint === size - 5)
    if (bolt) return hex('#6b5a7c')
    return pick(ramp, 0.5 + (down === 0 ? 0.3 : down < 3 ? 0.1 : -down * 0.008) + grain * 0.3 + (spot(beam, 1, 3) - 0.5) * 0.12)
  })
  return layer
}

// Bulbs all round, for whoever is wanted
export function sign(lit: boolean): Canvas {
  const bulb = (along: number) => (along + 40) % 8
  return frame({ width: 40, height: 42 }, ({ x, y, depth, side, left, top }) => {
    if (depth === 0) return INK
    if (depth === 1) return BRASS[side === 'top' || side === 'left' ? 5 : 2]!
    if (depth < 6) {
      const along = side === 'top' || side === 'bottom' ? left : top
      const [a, b] = [bulb(along - 4), depth - 2]
      if (b < 3 && a < 3) return (a === 1 || b === 1) ? (a === 1 && b === 1 ? hex(lit ? '#fffdf0' : '#8f86bd') : hex(lit ? '#ffc95c' : '#4d4378')) : hex(lit ? '#7a3a1a' : '#1d1838')
      return hex(lit ? '#5a2a1c' : '#1d1838')
    }
    if (depth === 6) return hex('#0c0920')
    return (x + y) % 2 && depth === 7 ? hex('#1a1540') : hex('#211b4a')
  })
}

// Heavy board on ropes, brass on the corners
export function plate(): Canvas {
  return frame({ width: 56, height: 59, cuts: [3, 3, 3, 3], shadow: 3 }, ({ x, y, depth, side, left, top, right, bottom }) => {
    const corner = Math.min(left, right) + Math.min(top, bottom)
    if (depth === 0) return INK
    if (corner < 15) return corner === 14 ? INK : BRASS[depth === 1 ? (side === 'top' || side === 'left' ? 6 : 2) : corner === 9 && Math.min(left, right) === Math.min(top, bottom) + 1 ? 1 : 4 - (corner % 5 === 0 ? 1 : 0)]!
    if (depth === 1) return WOOD[side === 'top' || side === 'left' ? 6 : 1]!
    if (depth === 5) return WOOD[side === 'top' || side === 'left' ? 1 : 5]!
    const plank = Math.floor((y - 16) / 8)
    if (depth > 5 && (y - 16) % 8 === 7) return WOOD[1]!
    const grain = noise(((x - 16 + 24) % 24) / 6, y / 1.5, plank + 9, 4) - 0.5
    return pick(WOOD.slice(2, 6), 0.5 + grain * 0.7)
  })
}

const LAMPS = { here: ['#7a3a1a', '#f0902f', '#ffd36a', '#fffbe0'], fight: ['#5c1524', '#c8402f', '#ff8a6a', '#ffe6d0'], away: ['#1d1838', '#3b3560', '#575082', '#8f86bd'] } as const
export function shipLamp(name: keyof typeof LAMPS): Layer {
  const layer = new Layer(15, 21)
  const glass = tones(...LAMPS[name])
  layer.line([[4, 4], [7, 1], [10, 4]], BRASS[3]!)
  layer.rect(4, 4, 7, 2, (_x, y) => BRASS[y === 4 ? 5 : 3]!)
  layer.rect(3, 6, 9, 9, (x, y) => glass[Math.max(0, 3 - Math.round(Math.hypot(x - 7, y - 10.5) / 1.5))]!)
  for (const x of [3, 11]) layer.rect(x, 6, 1, 9, BRASS[2]!)
  layer.rect(2, 15, 11, 3, (_x, y) => BRASS[y === 15 ? 5 : y === 16 ? 3 : 1]!)
  layer.outline(DUSK.ink)
  return layer
}

// A paper label with cut corners
export function label(): Canvas {
  const paper = tones('#8a6a3a', '#e6d5ab', '#f8eed6', '#fffdf5')
  return frame({ width: 24, height: 24, cuts: [4, 1, 1, 4], shadow: 2 }, ({ depth, side, bottom }) => {
    if (depth === 0) return paper[0]!
    if (bottom === 1) return paper[1]!
    return paper[depth === 1 && side === 'top' ? 3 : 2]!
  })
}

// Wooden type, one letter each
export function letter(filled: boolean): Canvas {
  return frame({ width: 24, height: 28 }, ({ depth, side }) => {
    if (depth === 0) return INK
    if (!filled) return depth === 1 ? hex('#b89358') : depth === 2 ? hex('#d9c394') : hex('#eadcb8')
    if (depth === 1) return hex(side === 'top' || side === 'left' ? '#fffdf5' : '#cdb584')
    return hex('#fbf1d8')
  })
}

// Ferry ticket, torn along the lower edge
export function ticket(): Canvas {
  const [width, height] = [48, 54]
  const paper = tones('#8a6a3a', '#e6d5ab', '#f8eed6', '#fffdf5')
  const band = spread(3, '#8c2a30', '#b8362a', '#d9583e')
  const inside = (x: number, y: number) => {
    if (x < 0 || y < 0 || x > width - 3) return false
    if (Math.hypot(x, y - 17) < 4 || Math.hypot(x - width + 3, y - 17) < 4) return false
    return y < height - 8 + Math.abs(((x + 4) % 8) - 4)
  }
  return tile(width, height, (x, y) => {
    if (!inside(x, y)) return inside(x - 2, y - 3) ? faded(INK, 0.4) : null
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return INK
    if (y < 17) return y === 16 ? band[0]! : y === 1 ? band[2]! : band[1]!
    if (y === 19) return x % 4 < 2 && x > 6 && x < width - 8 ? paper[0]! : paper[2]!
    return y > height - 11 ? paper[1]! : x === 1 ? paper[3]! : paper[2]!
  })
}

// Painted boards of the harbour office
export function names(): Canvas {
  const paint = spread(6, '#152350', '#1f3a70', '#284b86', '#33609c')
  const trim = tones('#7d6a5c', '#d9c8a4', '#fff3d6')
  return frame({ width: 48, height: 51, shadow: 3 }, ({ x, y, depth, side, left, right }) => {
    if (depth === 0) return INK
    if (depth < 4) return depth === 1 ? trim[side === 'top' || side === 'left' ? 2 : 1]! : depth === 3 ? trim[side === 'top' || side === 'left' ? 0 : 1]! : trim[1]!
    if (depth === 4) return INK
    const board = Math.floor((x - 16) / 8)
    if ((x - 16) % 8 === 7 && left > 5 && right > 5) return paint[0]!
    return pick(paint, 0.55 + (noise(x / 1.6, ((y - 16 + 19) % 19) / 6, board + 4) - 0.5) * 0.5)
  })
}
