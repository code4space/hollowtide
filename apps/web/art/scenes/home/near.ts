import { noise, spot } from '../kit/chance.ts'
import { mix, pick } from '../kit/color.ts'
import { curve, type Layer } from '../kit/layer.ts'
import { boat, bunting } from '../kit/built.ts'
import { sash } from './cottage.ts'
import { coil, cord, grain, pile, sprite } from './kit.ts'
import type { Mood } from './moods.ts'

const [W, H, WALL] = [170, 160, 62]
const CAT = { x: 116, y: 78, width: 26, height: 24 }

// The harbour master's house, close enough to knock
const house = sprite('house', W, H, [0, H - 2], (layer, mood) => {
  const [walls, tiles] = [mood.wallB, mood.roofA]
  layer.rect(0, WALL, 158, H - WALL - 2, (x, y) => {
    const row = Math.floor((y - WALL) / 8)
    const seam = (y - WALL) % 8 === 7
    return grain(walls, 0.72 - (seam ? 0.3 : 0) - (y < WALL + 12 ? 0.26 : 0) + (spot(row, Math.floor((x + row * 41) / 67), 3) - 0.5) * 0.1 - (y > 140 ? 0.1 : 0), x + row * 77, y, 81)
  })
  layer.rect(0, H - 16, 158, 14, (x, y) => pick(mood.stone, 0.66 + (spot(Math.floor((x + Math.floor((y - H + 16) / 7) * 9) / 18), Math.floor((y - H + 16) / 7), 5) - 0.5) * 0.3 - ((y - H + 16) % 7 === 0 ? 0.24 : 0)))
  layer.rect(153, WALL, 5, H - WALL - 2, (x) => pick(mood.cream, 0.8 - (x - 153) * 0.12))
  // Roof falls towards us
  layer.poly([[-2, 4], [146, 4], [168, WALL + 2], [-2, WALL + 2]], (x, y) => {
    const row = Math.floor((y - 4) / 7)
    const lean = ((y - 4) / 60) * 22 * (x / 160)
    const tile = Math.floor((x - lean + (row % 2) * 5) / 10)
    const [u, v] = [((x - lean + (row % 2) * 5) % 10) / 10, ((y - 4) % 7) / 7]
    const lip = v > 0.8 || (v > 0.55 && Math.abs(u - 0.5) > 0.36)
    return pick(tiles, 0.7 - (lip ? 0.3 : 0) + (spot(tile, row, 17) - 0.5) * 0.26 - (u > 0.8 ? 0.1 : 0))
  })
  layer.rect(-2, WALL + 1, 171, 4, (x, y) => pick(mood.wood, 0.7 - (y - WALL) * 0.14 + (x % 23 === 0 ? -0.2 : 0)))
  layer.rect(-2, 2, 149, 3, tiles.at(-1)!)
  // Window with somebody in it
  layer.rect(CAT.x - 4, CAT.y - 5, CAT.width + 8, CAT.height + 9, mood.cream[1]!)
  sash(layer, CAT, mood.window, mood.cream[4]!)
  for (const x of [CAT.x - 13, CAT.x + CAT.width + 4]) layer.rect(x, CAT.y - 4, 8, CAT.height + 7, (px, py) => pick(mood.coral, px === x || px === x + 7 ? 0.75 : py % 3 ? 0.5 : 0.2))
  layer.rect(CAT.x - 8, CAT.y + CAT.height + 4, CAT.width + 16, 6, (x, y) => grain(mood.wood, 0.6, x, y, 9))
  for (let x = CAT.x - 7; x < CAT.x + CAT.width + 8; x += 3) {
    const tall = 3 + spot(x, 1, 4) * 5
    layer.line([[x, CAT.y + CAT.height + 4], [x + (spot(x, 2, 4) - 0.5) * 4, CAT.y + CAT.height + 4 - tall]], mood.weed[3]!, 1)
    if (x % 2) layer.ellipse(x, CAT.y + CAT.height + 3 - tall, 1.4, 1.3, mood[x % 3 ? 'coral' : 'gold'][4]!)
  }
  // Door
  layer.rect(44, 78, 38, 66, mood.cream[1]!)
  layer.rect(47, 81, 32, 63, (x, y) => grain(mood.teal, (x - 47) % 8 === 7 ? 0.12 : 0.46, y, x, 12))
  layer.rect(54, 88, 18, 14, mood.ink)
  sash(layer, { x: 55, y: 89, width: 16, height: 12 }, mood.window, mood.teal[4]!)
  layer.ellipse(74, 116, 2, 2, mood.gold[3]!)
  layer.rect(40, 144, 46, 6, mood.stone.at(-1)!)
}, { panes: [[CAT.x, CAT.y - H + 2], [CAT.width, CAT.height], [55, 89 - H + 2], [16, 12]], cat: [[CAT.x + 15, CAT.y + CAT.height - H + 2]] })

const stranded = sprite('stranded', 92, 74, [44, 70], (layer, mood) => {
  boat(layer, { x: 44, y: 70, length: 66, turn: -8, hull: mood.teal, trim: mood.cream[4]!, inside: mood.wood[1]!, mast: 62, stripe: mood.cream[4]!, flip: true })
})
const dinghy = sprite('dinghy', 48, 22, [24, 19], (layer, mood) => boat(layer, { x: 24, y: 19, length: 38, turn: 8, hull: mood.coral, trim: mood.cream[3]!, inside: mood.wood[1]!, stripe: mood.cream[2]! }))

// Arena marked out on the wet sand
const ring = sprite('ring', 96, 48, [48, 42], (layer, mood) => {
  for (const back of [true, false]) {
    const y = back ? 30 : 42
    const xs = back ? [18, 78] : [6, 90]
    for (const x of xs) {
      layer.rect(x, y - (back ? 13 : 15), 3, back ? 14 : 16, (px) => pick(mood.wood, 0.85 - (px - x) * 0.25))
      layer.rect(x, y - (back ? 14 : 16), 3, 2, mood.gold[3]!)
    }
    for (const h of [4, 9]) layer.line(curve([[xs[0]! + 1, y - h], [48, y - h + 2], [xs[1]! + 1, y - h]], 10), mood[h === 4 ? 'coral' : 'cream'][back ? 2 : 3]!, 1)
  }
  for (const [ax, ay, bx, by] of [[18, 30, 6, 42], [79, 30, 91, 42]] as const) for (const h of [5, 10]) layer.line([[ax + 1, ay - h], [bx + 1, by - h]], mood[h === 5 ? 'coral' : 'cream'][2]!, 1)
}, { flags: [[-29, -26], [31, -26]] })
const flag = sprite('flag', 20, 24, [2, 22], (layer, mood) => {
  layer.rect(1, 0, 2, 23, mood.wood[3]!)
  layer.poly([[3, 1], [18, 6], [3, 12]], (_x, y) => pick(mood.coral, y > 6 ? 0.4 : 0.66))
})
const signals = sprite('signals', 34, 66, [6, 64], (layer, mood) => {
  layer.rect(4, 2, 3, 62, (x) => pick(mood.wood, 0.9 - (x - 4) * 0.24))
  layer.ellipse(5, 2, 2, 2, mood.gold[3]!)
  for (const [y, name] of [[8, 'gold'], [24, 'teal']] as const) layer.poly([[7, y], [30, y + 1], [23, y + 6], [30, y + 12], [7, y + 12]], (x, py) => pick(x < 16 ? mood[name] : mood.cream, 0.72 - (py > y + 7 ? 0.2 : 0)))
})

const blades = (layer: Layer, mood: Mood, count: number, base: number, tall: number, seed: number, heads: boolean, ramp = mood.reed) => {
  for (let i = 0; i < count; i++) {
    const [luck, sway] = [spot(i, 1, seed), spot(i, 2, seed) - 0.5]
    const x = 3 + (i / (count - 1)) * (layer.width - 7)
    const high = tall * (0.55 + luck * 0.45) * (0.72 + 0.28 * Math.sin((i / count) * Math.PI))
    const path = curve([[x, base], [x + sway * 4, base - high * 0.6], [x + sway * 15, base - high]], 8)
    layer.line(path, pick(ramp, 0.2 + spot(i, 3, seed) * 0.56), (t) => (t < 0.6 && tall > 40 ? 2 : 1))
    if (heads && i % 3 === 0) {
      const [hx, hy] = path.at(-1)!
      layer.line([[hx, hy], [hx - sway * 3, hy + 7]], pick(mood.wood, 0.5 + luck * 0.2), 2.5)
    }
  }
}
const reeds = sprite('reeds', 76, 42, [38, 40], (layer, mood) => {
  blades(layer, mood, 34, 39, 36, 5, false, mood.reed.slice(0, 4))
  blades(layer, mood, 30, 41, 30, 6, true)
}, { eyes: [[-8, -12], [17, -10]] })
const oldPosts = sprite('old-posts', 58, 30, [28, 28], (layer, mood) => {
  for (const [x, top, w] of [[4, 8, 5], [24, 3, 6], [47, 11, 5]] as const) {
    pile(layer, x, top, 28, w, mood.wood, x)
    layer.fill(x, 18, x + w - 1, 27, (px, py) => (noise(px / 2, py / 3, 3) > 0.4 ? mix(layer.color(px, py), mood.weed[2]!, 0.6) : undefined))
  }
}, { perch: [[-22, -20], [-1, -25], [21, -17]] })

const gullRows: Record<string, string[]> = {
  'gull-up': ['w.......w', 'ww.....ww', '.gw...wg.', '..gwbwg..', '...wbbo..', '....w....'],
  'gull-flat': ['.........', '.........', 'gwww.wwwg', '..gwbwg..', '...wbbo..', '....w....'],
  'gull-down': ['.........', '.........', '....w....', '...wbbo..', '.gwwbwwg.', 'gw.....wg'],
  'gull-stand': ['...bbb..', '..bibbo.', '...bbb..', '.wwbbb..', 'wgwwbb..', '.gggb...', '...o.o..'],
}
const gulls = Object.entries(gullRows).map(([name, rows]) => sprite(name, rows[0]!.length, rows.length, [4, rows.length], (layer, mood) => layer.sprite(rows, { w: mood.cream[4]!, b: mood.cream[5]!, g: mood.iron[4]!, o: mood.gold[2]!, i: mood.ink }, 0, 0)))
const catRows = ['.k......k...', '.kk....kk...', '.kkkkkkkk...', '.kykkkykk...', '.kkkkkkkk...', '..kkkkkkk...', '..kkkkkkkk..', '.kkkkkkkkk..', '.kkkkkkkkkk.', '.kkkkkkkkkk.', '.kkkkkkkkkkk']
const cats = [catRows, catRows.map((row, i) => (i === 3 ? row.replaceAll('y', 'k') : row))].map((rows, i) => sprite(i ? 'cat-blink' : 'cat', 12, 11, [6, 11], (layer, mood) => layer.sprite(rows, { k: mood.iron[0]!, y: mood.gold[3]! }, 0, 0)))

const sleeper = ['.....bbbbbb......', '...bbbbbbbbbb....', '..bbbbbbbbbbbbb..', '.obbkkbbbbwwwwww.', 'oobbbbbbwwwwwwwww', '..bbbbbwwwgwwgwww', '..bbbbbbwwwwgwwwg', '...bbbbbbwwwwwwg.', '....bbbbbbbbbbg..', '......o....o.....']
// Out of the way, close to the lens
const nearPost = sprite('near-post', 128, 190, [64, 190], (layer, mood) => {
  const wood = mood.wood.slice(0, 5)
  pile(layer, 46, 22, 190, 34, wood, 96)
  for (const [x, y, long] of [[54, 40, 60], [66, 74, 50], [72, 34, 36]] as const) layer.line(curve([[x, y], [x + 1, y + long / 2], [x, y + long]], 6), wood[0]!, 1)
  for (let i = 0; i < 4; i++) cord(layer, [[43, 62 + i * 6], [63, 66 + i * 6], [83, 61 + i * 6]], mood.sand.slice(0, 4), 5)
  cord(layer, [[44, 74], [22, 122], [-6, 146]], mood.sand.slice(0, 4), 5)
  layer.sprite(sleeper, { b: mood.cream[4]!, w: mood.iron[4]!, g: mood.iron[3]!, o: mood.gold[2]!, k: mood.ink }, 54, 12)
  layer.fill(0, 0, 127, 189, (x, y) => (layer.has(x, y) && y > 30 ? mix(layer.color(x, y), mood.shade, 0.34) : undefined))
}, { sleeper: [[6, -176]] })
const nearReeds = sprite('near-reeds', 118, 132, [59, 132], (layer, mood) => {
  const dark = mood.reed.slice(0, 4).map((color) => mix(color, mood.shade, 0.5))
  blades(layer, mood, 19, 132, 118, 15, true, dark)
  blades(layer, mood, 15, 132, 84, 16, false, dark.slice(0, 3))
})
const nearCoil = sprite('near-coil', 96, 60, [48, 58], (layer, mood) => {
  coil(layer, 48, 44, 40, mood.sand.slice(0, 4).map((color) => mix(color, mood.shade, 0.3)), 6)
})

// Flags over the quay, one loop
const flags = sprite('bunting', 170, 34, [0, 2], (layer, mood) => {
  bunting(layer, [0, 2], [169, 6], 24, mood.ink, [mood.coral.slice(2, 5), mood.gold.slice(1, 4), mood.teal.slice(1, 5), mood.cream.slice(1)], 7, 11)
})

export const NEAR = [house, stranded, dinghy, ring, flag, signals, reeds, oldPosts, ...gulls, ...cats, nearPost, nearReeds, nearCoil, flags]
