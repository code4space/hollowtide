import { hex, type RGB } from '../../kit/color.ts'
import { noise } from '../kit/chance.ts'
import { dither, mix, pick, spread } from '../kit/color.ts'
import { curve, type Point } from '../kit/layer.ts'
import { rock } from '../kit/nature.ts'
import { piece } from '../title/sheet.ts'
import { foliage } from './foliage.ts'
import { BARK, GOLD, INK, LEAF, MOSS, REED, STONE, WATER } from './palette.ts'
import { strand } from './strand.ts'

const inks = (...pairs: [string, string][]): Record<string, RGB> => Object.fromEntries(pairs.map(([key, value]) => [key, hex(value)]))

const POOL = { x: 70, y: 22, rx: 62, ry: 16 }
const inPool = (x: number, y: number) => ((x - POOL.x) / POOL.rx) ** 2 + ((y - POOL.y) / POOL.ry) ** 2 + (noise(x / 13, y / 6, 8) - 0.5) * 0.34 < 1
const pool = piece('pool', 140, 46, [POOL.x, POOL.y], (layer) => {
  layer.fill(0, 0, 139, 45, (x, y) => {
    if (!inPool(x, y)) return inPool(x, y - 3) || inPool(x - 2, y) || inPool(x + 2, y) || inPool(x, y + 2) ? pick(STONE, 0.24 + noise(x / 3, y / 2, 3) * 0.5) : undefined
    if (!inPool(x, y - 3)) return mix(INK, WATER[4]!, 0.4)
    const sky = Math.max(0, 1 - Math.hypot((x - 58) / 34, (y - 25) / 8))
    return dither(WATER.slice(0, 6), 0.94 - sky * 0.75 + (noise(x / 9, y * 1.2, 5) - 0.5) * 0.34, x, y)
  })
  foliage(layer, [{ x: 12, y: 26, r: 8, flat: 0.5 }, { x: 128, y: 24, r: 7, flat: 0.5 }, { x: 98, y: 8, r: 6, flat: 0.5 }], MOSS.slice(0, 6), 'pool', { density: 0.2 })
  for (const [x, y, r] of [[92, 27, 6], [104, 22, 4.4], [40, 18, 4]] as const) {
    layer.ellipse(x, y, r, r * 0.4, (px, py) => (px > x && Math.abs(py - y) < (px - x) * 0.3 ? undefined : pick(LEAF, 0.72 - (py - y) * 0.06)))
    if (r > 5) layer.sprite(['.p.p.', 'pPwPp', '.pPp.'], inks(['p', '#f3a6c0'], ['P', '#ffd6dd'], ['w', '#fff6c9']), x - 4, y - 4)
  }
})

const marker = piece('marker', 58, 70, [28, 64], (layer) => {
  rock(layer, [[6, 64], [4, 38], [9, 16], [20, 5], [34, 9], [44, 28], [47, 64]], STONE.slice(0, 6), { seed: 6, grain: 8, tall: 1.5, cap: 0.1, rough: 0.26 })
  const wave: Point[] = curve([[14, 40], [18, 34], [24, 32], [29, 36], [26, 41], [22, 39]], 6)
  for (const [dx, ink] of [[1, STONE[5]!], [0, STONE[0]!]] as const) {
    layer.line(wave.map(([x, y]): Point => [x + dx, y + dx]), ink, dx ? 1 : 1.6)
    layer.line([[13 + dx, 46 + dx], [36 + dx, 46 + dx]], ink, dx ? 1 : 1.6)
  }
  foliage(layer, [{ x: 18, y: 7, r: 8, flat: 0.5 }, { x: 33, y: 12, r: 7, flat: 0.55 }, { x: 10, y: 62, r: 9, flat: 0.5 }, { x: 44, y: 62, r: 9, flat: 0.5 }, { x: 27, y: 65, r: 8, flat: 0.4 }], MOSS.slice(1, 7), 'marker', { density: 0.2 })
})

const log = piece('log', 112, 48, [54, 40], (layer) => {
  strand(layer, { path: [[82, 24], [90, 12], [99, 5]], girth: [5, 4, 2], seed: 33, shade: 0.1 }, BARK, MOSS)
  strand(layer, { path: [[12, 34], [40, 30], [74, 31], [108, 26]], girth: [11, 11, 10, 8], seed: 31, moss: 0.75 }, BARK, MOSS)
  layer.ellipse(12, 34, 6, 11, BARK[1]!)
  layer.ellipse(12, 34, 5, 9.8, (x, y) => pick(BARK, 0.86 - (Math.floor(Math.hypot((x - 12) * 2, y - 34) / 2) % 2) * 0.2))
  foliage(layer, [{ x: 40, y: 42, r: 8, flat: 0.4 }, { x: 78, y: 41, r: 9, flat: 0.4 }], MOSS.slice(0, 6), 'log', { density: 0.2 })
})
const boulder = piece('boulder', 44, 32, [22, 28], (layer) => {
  rock(layer, [[3, 28], [5, 14], [15, 5], [28, 6], [38, 16], [41, 28]], STONE.slice(0, 6), { seed: 9, grain: 6, cap: 0.2 })
  foliage(layer, [{ x: 16, y: 7, r: 7, flat: 0.5 }, { x: 8, y: 28, r: 7, flat: 0.45 }, { x: 36, y: 28, r: 7, flat: 0.45 }], MOSS.slice(1, 7), 'boulder', { density: 0.2 })
})

// What earlier drifters left hanging in the tree
const HANGING: [string, readonly string[], Record<string, RGB>][] = [
  ['hang-reed', ['...r...G..', '..rRr.gG..', '.g.R.gG.G.', '.gG.gG.gG.', '.gGgGgGgG.', '.rrrrrrrr.', '.sssssssss', '.gGgGgGgG.', '..GgGgGg..', '..G.G.G.G.', '....r.....', '...rrr....', '....r.....'], inks(['g', '#eee39a'], ['G', '#9ea257'], ['r', '#e0604f'], ['R', '#ff9a7c'], ['s', '#9c3545'])],
  ['hang-shell', ['....hh....', '...ssss...', '..sSssSs..', '.sSssSssS.', 'sSssSssSss', 'sSssSssSsS', 'sSssSssSsS', '.SssSssSs.', '..SsSsSS..', '...SSSS...', '....hh....', '...h..h...', '..h....h..'], inks(['s', '#ffe2d2'], ['S', '#ea8a78'], ['h', '#a8475a'])],
  ['hang-pearl', ['....dd....', '...pppp...', '..pwwppp..', '.pwwppppp.', '.pwpppppS.', '.pppppppS.', '.ppppppSS.', '..pppSSS..', '...SSSS...', '....dd....', '...dDDd...', '....dd....', '....d.....'], inks(['p', '#e6e2f2'], ['w', '#ffffff'], ['S', '#a397c8'], ['d', '#6f64a4'], ['D', '#b9aee0'])],
  ['hang-moon', ['...mmmm...', '..mmmMM...', '.mmmM.....', '.mmM....w.', 'mmmM...www', 'mmmM....w.', 'mmmM......', '.mmmM...m.', '.MmmmmmmM.', '..MMmmMM..', '....tt....', '...t..t...', '....tt....'], inks(['m', '#ffe9a4'], ['M', '#d39b45'], ['w', '#fffbe0'], ['t', '#b07a48'])],
  ['hang-bell', ['...gg...', '..gGGg..', '..gGGg..', '.gGGGGd.', '.gGGGGd.', 'gGGGGGGd', 'dddddddd', '...kk...', '...kk...'], inks(['g', '#ffe08a'], ['G', '#d99e45'], ['d', '#8a5a3a'], ['k', '#4a3140'])],
  ['hang-bottle', ['...cc...', '...cc...', '..tttt..', '.tTttTt.', '.tTwwtt.', '.tTwwtt.', '.ttwwtt.', '.tttttt.', '..dddd..'], inks(['c', '#b88a60'], ['t', '#4f9a94'], ['T', '#9fe0cc'], ['w', '#fff0a8'], ['d', '#1f5f6c'])],
]
const hangings = HANGING.map(([name, rows, colors]) => piece(name, rows[0]!.length, rows.length, [rows[0]!.length / 2, 0], (layer) => layer.sprite(rows, colors, 0, 0)))

const LEAVES = [['leaf-a', ['.gg', 'gG.', 'G..']], ['leaf-b', ['gg.', '.Gg']], ['leaf-c', ['.g.', 'gGg']]] as const
const falling = LEAVES.map(([name, rows]) => piece(name, 3, rows.length, [1, 1], (layer) => layer.sprite(rows, { g: REED[7]!, G: REED[5]! }, 0, 0)))
// Two beats of a moth
const moth = [['moth-a', ['w...w', 'ww.ww', '.wbw.', '.w.w.']], ['moth-b', ['.....', '.w.w.', '.wbw.', '..b..']]] as const
const moths = moth.map(([name, rows]) => piece(name, 5, 4, [2, 2], (layer) => layer.sprite(rows, { w: mix(GOLD, spread(2, '#ffffff', '#ffffff')[0]!, 0.6), b: BARK[4]! }, 0, 0)))

export const PROPS = [pool, marker, log, boulder, ...hangings, ...falling, ...moths]

