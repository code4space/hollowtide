import type { CornerId, NatureId } from '@hollowtide/contracts'
import type { Lamp } from '../hub/scene/layouts'
import { POOLS, type Point } from './land'

// Everything that stands, lies or shines in the Cove
export interface Thing {
  sprite: string
  x: number
  y: number
  flip?: boolean
  // Half sizes of its soft shadow, and of the ground nobody walks on
  shade?: Point
  solid?: Point
  // Stems that move with the wind and with whoever walks by
  bend?: boolean
  // Only while a corner is closed, or once it is open
  closed?: CornerId
  open?: CornerId
}
const thing = (sprite: string, x: number, y: number, more: Omit<Thing, 'sprite' | 'x' | 'y'> = {}): Thing => ({ sprite, x, y, ...more })
const row = (sprite: string, from: number, to: number, step: number, y: (i: number) => number, more: Omit<Thing, 'sprite' | 'x' | 'y'> = {}) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => thing(sprite, from + i * step, y(i), { flip: i % 2 === 1, ...more }))

export const RING = { x: 156, y: 372, rx: 66, ry: 27 }
const stones = Array.from({ length: 7 }, (_, i): Thing => {
  const angle = (i / 7) * Math.PI * 2 + 0.3
  return thing(`menhir-${i % 3}`, Math.round(RING.x + Math.cos(angle) * RING.rx), Math.round(RING.y + Math.sin(angle) * RING.ry), { solid: [7, 3], shade: [13, 3], flip: i % 2 === 0 })
})
// Grown in no order at all
const thicketWall = [290, 306, 324, 340, 358, 374, 392, 408, 426, 440, 454].flatMap((y, i) => {
  const drift = [6, -22, 14, -8, 24, -30, 4, -14, 20, -26, -4][i]!
  return [thing('thicket', 738 - drift, y, { bend: true, flip: i % 2 === 0, closed: 'grove' }), thing(i % 3 ? 'thicket' : 'sedge', 790 + drift, y + 5, { bend: true, flip: i % 2 === 1, closed: 'grove' })]
}).concat([[826, 316], [838, 352], [822, 388], [842, 420], [818, 450]].map(([x, y], i) => thing(i % 2 ? 'sedge' : 'beach-grass', x!, y!, { bend: true, flip: i % 2 === 0, closed: 'grove' })))

export const STONES = stones
export const THINGS: readonly Thing[] = [
  // The Reed Grove
  ...row('thicket', -6, 720, 66, (i) => 276 + (i % 3) * 3, { bend: true }),
  thing('tree-a', 64, 288, { solid: [10, 4], shade: [40, 6] }), thing('tree-b', 452, 284, { solid: [8, 3], shade: [30, 5] }), thing('tree-a', 700, 290, { flip: true, solid: [10, 4], shade: [40, 6] }),
  thing('hollow-tree', 316, 312, { solid: [40, 8], shade: [62, 8] }), thing('plum', 576, 304, { solid: [14, 5], shade: [34, 6] }),
  ...stones,
  thing('bush', 662, 306, { solid: [28, 5], shade: [34, 5] }), thing('bush', 34, 446, { solid: [28, 5], shade: [34, 5], flip: true }), thing('fern', 234, 300), thing('fern', 402, 318, { flip: true }), thing('fern', 506, 448), thing('fern', 118, 306),
  thing('mushrooms', 380, 326), thing('mushrooms', 516, 312, { flip: true }), thing('mushrooms', 76, 418), thing('flowers', 612, 340), thing('flowers', 266, 430), thing('flowers', 440, 330),
  thing('sedge', 470, 418, { bend: true }), thing('sedge', 500, 430, { bend: true, flip: true }), thing('sedge', 446, 436, { bend: true, flip: true }), thing('sedge', 686, 428, { bend: true }), thing('sedge', 716, 440, { bend: true, flip: true }),
  ...thicketWall,
  thing('sign', 876, 360, { solid: [8, 3], closed: 'grove', flip: true }),
  // The Shore
  thing('sedge', 812, 292, { bend: true }), thing('beach-grass', 846, 298, { bend: true }), thing('beach-grass', 786, 440, { bend: true }), thing('beach-grass', 1142, 322, { bend: true }),
  thing('beach-grass', 1306, 452, { bend: true, flip: true }), thing('beach-grass', 1654, 330, { bend: true }), thing('beach-grass', 1010, 452, { bend: true }),
  thing('shelf', 898, 312, { solid: [43, 5], shade: [46, 5] }), thing('boat', 1024, 322, { solid: [68, 8], shade: [74, 7] }), thing('bedroll', 872, 402, { shade: [34, 5] }),
  thing('hearth', 950, 384, { solid: [22, 6], shade: [28, 6] }), thing('log', 954, 420, { solid: [36, 4], shade: [38, 4] }), thing('barrel', 1118, 322, { solid: [13, 5], shade: [17, 5] }),
  thing('driftwood', 1236, 332, { solid: [56, 7], shade: [62, 7] }), thing('castle', 1338, 316, { solid: [18, 4], shade: [20, 4] }), thing('boulder-2', 1166, 306, { solid: [13, 4], shade: [17, 4] }),
  thing('bell', 1402, 372, { solid: [18, 5], shade: [24, 5] }), thing('oldnet', 1462, 326, { solid: [44, 7], shade: [48, 6] }), thing('mudflat', 1580, 326, { solid: [20, 4] }),
  thing('boulder-1', 1486, 452, { solid: [22, 5], shade: [26, 6] }), thing('boulder-0', 1690, 448, { solid: [33, 7], shade: [38, 7] }), thing('boulder-1', 1694, 312, { solid: [22, 6], shade: [26, 6], flip: true }),
  thing('starfish', 1206, 408), thing('starfish', 1622, 384, { flip: true }),
  thing('sign', 1668, 372, { solid: [8, 3], closed: 'cave' }),
  // The Tide Cave
  thing('crystal-b', 1772, 318, { solid: [15, 4] }), thing('glass-shelf', 1878, 324, { solid: [60, 7] }), thing('crystal-a', 2140, 322, { solid: [20, 5] }), thing('crystal-c', 2184, 318, { solid: [10, 4] }),
  thing('crystal-c', 1980, 316, { solid: [10, 4], flip: true }), thing('crystal-b', 2254, 322, { solid: [15, 4], flip: true }), thing('crystal-c', 1796, 446, { solid: [10, 3] }), thing('crystal-a', 2196, 448, { solid: [20, 4], flip: true }),
  thing('boulder-2', 1926, 442, { solid: [13, 4] }), thing('boulder-1', 2292, 446, { solid: [22, 5] }),
  thing('sign', 2286, 372, { solid: [8, 3], closed: 'jetty' }),
  // The Long Jetty
  ...[2378, 2510, 2642, 2774].map((x) => thing('jetty-post', x, 325, { solid: [5, 3], open: 'jetty' })),
  thing('barrel', 2872, 318, { solid: [13, 5], shade: [17, 5], open: 'jetty' }), thing('crab-pot', 2930, 322, { solid: [25, 6], shade: [28, 5], open: 'jetty' }), thing('lantern-post', 3022, 324, { solid: [6, 4], open: 'jetty' }),
  thing('coil', 2990, 412, { solid: [15, 5], shade: [17, 5], open: 'jetty' }), thing('crate', 3034, 416, { solid: [20, 7], shade: [24, 6], open: 'jetty' }),
]
export const FLAT: readonly Thing[] = [thing('prints', 1300, 420), thing('burrow', 1254, 402), thing('burrow', 1438, 398), thing('burrow', 1630, 416), thing('rock-pool', POOLS.rock.x, POOLS.rock.y), thing('echo-pool', POOLS.echo.x, POOLS.echo.y)]

export const DECK = { left: 2310, tiles: 4, y: 318, head: 2838, headY: 296 }
export const LOOSE_BOARD = { x: DECK.left + 132 * 2 + 36, y: DECK.y }
// Nobody floats across what is missing
export const POOL_WALL = { x: POOLS.rock.x, y: POOLS.rock.y, halfX: 38, halfY: 11 }
export const START: Point = [1010, 356]
export const HEARTH = { x: 950, y: 384 }

export interface Place { x: number; y: number; stand: Point; drawn: readonly Thing[] }
// Every place stands on the same x as its picture
const at = (x: number, y: number, stand: Point, ...sprites: string[]): Place => ({ x, y, stand, drawn: [...THINGS, ...FLAT].filter((one) => one.x === x && sprites.includes(one.sprite)) })
export const SPOTS: Record<string, Place> = {
  rockpool: at(1096, 388, [1096, 422], 'rock-pool'), driftwood: at(1236, 318, [1212, 350], 'driftwood'), oldnet: at(1462, 316, [1452, 346], 'oldnet'), mudflat: at(1580, 316, [1566, 344], 'mudflat'),
  hollowtree: at(316, 296, [322, 332], 'hollow-tree'), bush: at(576, 290, [582, 322], 'plum'), stonering: { ...at(156, 372, [160, 374]), drawn: STONES },
  echopool: at(2030, 390, [2030, 418], 'echo-pool'), crystals: at(1878, 304, [1884, 344], 'glass-shelf'), crabpot: at(2930, 312, [2930, 342], 'crab-pot'), lanternpost: at(3022, 310, [3004, 338], 'lantern-post'),
}
export const LANDMARKS: Record<string, Place> = {
  boat: at(1024, 306, [1016, 344], 'boat'), bell: at(1402, 358, [1376, 388], 'bell'), prints: at(1300, 414, [1238, 430], 'prints'), bottle: { ...at(1180, 346, [1196, 364]), drawn: [thing('bottle', 1180, 352)] },
}
export const SIGNS: Partial<Record<CornerId, Place>> = { grove: at(876, 340, [898, 368], 'sign'), cave: at(1668, 352, [1646, 384], 'sign'), jetty: at(2286, 352, [2264, 384], 'sign') }
export const SHELF: Place = at(898, 296, [898, 332], 'shelf')
export const STALL: Place = { ...at(1300, 378, [1300, 402]), drawn: [thing('stall', 1300, 364), thing('counter', 1300, 378)] }
// Counter and the person behind it
export const STALL_SOLID = { x: 1300, y: 365, halfX: 66, halfY: 18 }

// Where somebody lies down, and what draws which nature
export interface Haunt { id: string; x: number; y: number; likes: readonly NatureId[]; does: 'sleep' | 'sit' | 'look' | 'nibble' | 'splash' | 'quirk' | 'hide'; side?: 1 | -1
  // Until somebody comes for it
  stays?: boolean
}
const haunt = (id: string, x: number, y: number, does: Haunt['does'], likes: string, side: 1 | -1 = 1): Haunt => ({ id, x, y, does, likes: likes.split(' ') as NatureId[], side })
export const HAUNTS: readonly Haunt[] = [
  haunt('bedroll', 872, 408, 'sleep', 'sleepy affectionate'), haunt('fire left', 906, 390, 'sit', 'affectionate sleepy protective'), haunt('fire right', 996, 392, 'sit', 'affectionate shy', -1),
  haunt('behind driftwood', 1250, 316, 'hide', 'shy'), haunt('behind boat', 1080, 304, 'hide', 'shy mischievous'), haunt('rock pool', 1046, 398, 'look', 'curious playful'), haunt('castle', 1312, 330, 'nibble', 'mischievous playful'),
  haunt('bell', 1432, 384, 'look', 'curious protective', -1), haunt('net', 1500, 346, 'nibble', 'mischievous curious', -1), haunt('mud', 1610, 350, 'splash', 'playful mischievous'), haunt('shore watch', 1370, 302, 'look', 'protective shy'),
  haunt('tree root', 372, 340, 'sleep', 'sleepy shy'), haunt('plum shade', 610, 330, 'nibble', 'mischievous sleepy', -1), haunt('ring', 170, 384, 'quirk', 'curious playful'), haunt('sedge', 478, 428, 'hide', 'shy playful'), haunt('grove gate', 700, 366, 'look', 'protective'),
  haunt('echo', 1954, 402, 'look', 'curious shy'), haunt('echo splash', 2040, 398, 'splash', 'playful'), haunt('glass', 1930, 348, 'quirk', 'curious mischievous', -1), haunt('window', 2150, 352, 'sit', 'sleepy affectionate protective'),
  haunt('jetty end', 3006, 380, 'look', 'protective curious'), haunt('crab pot', 2968, 342, 'nibble', 'mischievous curious', -1), haunt('sun boards', 2700, 372, 'sleep', 'sleepy'), haunt('jetty head', 2890, 400, 'quirk', 'playful affectionate'),
]

// Where the three wait on the first morning, boldest first
export const STRANDED: readonly Haunt[] = [
  { ...haunt('runs up', 1150, 410, 'sit', 'playful'), stays: false }, { ...haunt('peeks', 1262, 318, 'hide', 'shy', -1), stays: true }, { ...haunt('lies there', 1312, 436, 'sleep', 'sleepy', -1), stays: true },
]

export const LAMPS: readonly Lamp[] = [
  { x: HEARTH.x, y: HEARTH.y - 8, reach: 176, power: 1, kind: 'fire' },
  { x: 3040, y: 236, reach: 150, power: 0.85, kind: 'lamp' },
]
export const CRYSTALS = THINGS.filter(({ sprite }) => sprite.startsWith('crystal'))
export const SHELLS = Array.from({ length: 7 }, (_, i) => ({ x: 1476 + i * 24, y: 416 + Math.round(Math.sin(i * 1.3) * 6), sprite: `shell-${i % 4}` }))
