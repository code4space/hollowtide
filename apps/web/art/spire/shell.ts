import { hex } from '../kit/color.ts'
import { spot } from '../scenes/kit/chance.ts'
import { mix, pick, type Ramp } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { INK, NIGHT, ROPE, SHELL, WOOD } from './palette.ts'
import { WIDE } from './room.ts'

export const WALL = 7
export const TOWER = WIDE + WALL * 2
const LIP = 3
// Rail that reaches into the room above
export const RAIL = 9
const TREAD = { rise: 3, run: 2 }

type Zone = keyof typeof SHELL
export const ZONES = Object.keys(SHELL) as Zone[]

// Both walls in one tile, middle clear
export function walls(zone: Zone) {
  const layer = new Layer(TOWER, 24)
  const stone: Ramp = SHELL[zone]
  layer.fill(0, 0, TOWER - 1, 23, (x, y) => {
    const right = x >= TOWER - WALL
    if (!right && x >= WALL) return undefined
    const [across, row] = [right ? x - (TOWER - WALL) : x, Math.floor(y / 6)]
    const split = row % 2 ? 2 : 4
    const seam = y % 6 === 5 || (across === split && spot(row, right ? 1 : 0, 3) > 0.25)
    const lit = right ? 0.44 - across * 0.045 : 0.86 - across * 0.06
    if (across === (right ? 0 : WALL - 1)) return INK
    return pick(stone, lit - (seam ? 0.2 : y % 6 === 0 ? -0.08 : 0) + (spot(row, across > split ? 5 : 2, right ? 8 : 6) - 0.5) * 0.22)
  })
  return layer
}

// Floor slab, lip outside the wall
export function slab(zone: Zone) {
  const layer = new Layer(TOWER + LIP * 2, 6)
  const stone: Ramp = SHELL[zone]
  layer.fill(0, 0, layer.width - 1, 5, (x, y) => {
    const outside = x < LIP + WALL - 1 || x >= layer.width - LIP - WALL + 1
    const [near, far] = [Math.min(x, layer.width - 1 - x), x / layer.width]
    if (near < LIP && (y === 0 || y > 3 + (near ? 1 : 0))) return undefined
    if (y === 5) return INK
    const seam = (x + (y > 2 ? 9 : 0)) % 18 === 0
    return pick(stone, (outside ? 0.94 : 0.72) - y * 0.12 - far * 0.26 - (seam ? 0.16 : 0))
  })
  return layer
}

// Joist ends and the shade under them
export function ceiling(lit: boolean) {
  const layer = new Layer(WIDE, 10)
  for (let y = 0; y < 10; y++) for (let x = 0; x < WIDE; x++) layer.set(x, y, INK, [190, 150, 150, 110, 110, 70, 70, 40, 40, 20][y])
  for (let x = 5; x < WIDE; x += 13) layer.rect(x, 0, 5, 4, (px, py) => mix(pick(WOOD, 0.62 - (px - x) * 0.07 - py * 0.1), NIGHT, lit ? 0 : 0.6))
  return layer
}

function flight(layer: Layer, foot: number, base: number, steps: number, way: 1 | -1, wood: Ramp) {
  for (let i = 0; i < steps; i++) {
    const [x, top] = [foot + way * i * TREAD.run, base - (i + 1) * TREAD.rise]
    const left = way > 0 ? x : x - 1
    layer.rect(left, top, 2, 8, (_px, y) => wood[y - top < 3 ? 3 : y - top < 6 ? 2 : 0]!)
    layer.rect(left - (way > 0 ? 1 : 0), top, 3, 1, wood[5]!)
    layer.rect(left, top + 1, 2, 1, wood[4]!)
  }
  const [rise, run] = [steps * TREAD.rise, steps * TREAD.run]
  for (let i = 1; i < steps; i += 4) layer.rect(foot + way * i * TREAD.run, base - (i + 1) * TREAD.rise - 8, 1, 8, wood[3]!)
  layer.line([[foot + way * 2, base - 14], [foot + way * run, base - rise - 9]], ROPE[1]!)
}

// Rises towards the right wall
export function stairs(height: number, lit: boolean) {
  const steps = height / TREAD.rise
  const folded = height > 70
  const width = (folded ? steps / 2 : steps) * TREAD.run + 4
  const layer = new Layer(width, height + RAIL)
  const base = height + RAIL - 2
  layer.rect(width - 13, RAIL - 5, 13, 11, INK)
  if (folded) {
    flight(layer, width - 3, base, steps / 2, -1, WOOD.map((tone) => mix(tone, INK, 0.35)))
    layer.rect(0, base - height / 2, 9, 3, (_x, y) => WOOD[y === base - height / 2 ? 5 : 2]!)
    flight(layer, 3, base - height / 2, steps / 2, 1, WOOD)
  } else flight(layer, 3, base, steps, 1, WOOD)
  if (!lit) layer.each((color) => mix(color, NIGHT, 0.6))
  return layer
}

// Moth, slate in hand
export function moth() {
  const layer = new Layer(20, 27)
  layer.sprite([
    '...hh.......hh....',
    '..hHhh.....hHhh...',
    '.hhhhhhhhhhhhhhh..',
    '..yhhHhhhhhhhhy...',
    '...hhhhhhhhhhhww..',
    '...hhssssssshww...',
    '..hhssssssssshh...',
    '..hseewsseewssh...',
    '..sseokssseokss...',
    '..sssssssssssSs...',
    '...ssscmmmcsss....',
    '....ssssssssS.....',
    '......sssS........',
    '...pppyyyyyppp....',
    '..ppPppyyppPPpp...',
    '.pppPpppppPPPPpp..',
    '.ppbbbbbbbbbPPpp..',
    '.ssbkkkkkkkbPPss..',
    '.ssbkwkwkwkbPss...',
    '..pbkwkwkwkbPP....',
    '..pbkkkkkkkbPP....',
    '..pbbbbbbbbbPP....',
    '...pppppPPPPP.....',
    '....ll....ll......',
    '....ll....ll......',
    '...ooo...ooo......',
  ], {
    h: hex('#33203a'), H: hex('#5a3a55'), y: hex('#e0a33c'), w: hex('#fdf6e0'), s: hex('#8a5140'), S: hex('#693a34'), e: hex('#fdf6e0'), o: hex('#c9822e'), k: hex('#1f2b34'),
    c: hex('#a5604a'), m: hex('#3b1726'), p: hex('#7b559c'), P: hex('#543a78'), b: hex('#a8764c'), l: hex('#3a2742'), a: hex('#e8a06a'),
  }, 1, 0)
  layer.outline(INK)
  return layer
}
