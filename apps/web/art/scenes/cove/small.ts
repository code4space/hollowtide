import { noise } from '../kit/chance.ts'
import { mix, pick } from '../kit/color.ts'
import { curve } from '../kit/layer.ts'
import { cord, sprite } from '../home/kit.ts'
import type { Layer } from '../kit/layer.ts'
import { rock } from '../kit/nature.ts'
import type { Mood } from '../home/moods.ts'
import { borrowed } from './beach.ts'

const drawn = (name: string, rows: readonly string[], inks: (mood: Mood) => Parameters<Layer['sprite']>[1], foot?: readonly [number, number]) =>
  sprite(name, rows[0]!.length, rows.length, foot ?? [Math.floor(rows[0]!.length / 2), rows.length - 1], (layer, mood) => layer.sprite(rows, inks(mood), 0, 0))

const crabInks = ({ coral, ink, cream }: Mood) => ({ c: coral[3]!, d: coral[1]!, l: coral[4]!, k: ink, w: cream[4]! })
const crabs = [
  ['..k.....k....', 'cc.w...w..cc.', 'dc.k...k..cd.', '.dcclllccccd.', '..cccccccccc.', '.ddccccccdd..', 'd..d.dd.d..d.'],
  ['..k.....k....', '.cc.w.w..cc..', '.dc.k.k..cd..', '.dcclllccccd.', '..cccccccccc.', '..ddccccddd..', '.d.dd..dd.d..'],
  ['.............', '..k.....k....', 'cc.w...w..cc.', 'dccclllccccd.', '.cccccccccc..', '.d.d....d.d..', '.............'],
].map((rows, i) => drawn(`crab-${i}`, rows, crabInks))
const burrow = drawn('burrow', ['...sssss...', '.ssdkkkdss.', 'ssdkkkkkdss', '.sssdddsss.', '...sssss...'], ({ sand, shade, ink }) => ({ s: sand[4]!, d: mix(sand[0]!, shade, 0.4), k: ink }), [5, 2])
const butterflies = [['aa...aa', 'aba.aba', '.aakaa.', '..bkb..', '.b...b.'], ['.a...a.', '.ba.ab.', '..aka..', '..bkb..', '.......']].flatMap((rows, i) => (['gold', 'coral'] as const).map((hue) => drawn(`butterfly-${hue}-${i}`, rows, (mood) => ({ a: mood[hue].at(-1)!, b: mood[hue].at(-2)!, k: mood.ink }))))
const fish = drawn('fish', ['....aaaa....', 't..abbbbaa..', 'tt.bbbbbbkab', '.tabbbbbbbb.', 'tt.cbbbbbc..', 't...cccc....'], ({ teal, ink }) => ({ a: teal[2]!, b: teal[4]!, c: teal.at(-1)!, t: teal[3]!, k: ink }))
const jelly = sprite('jelly', 22, 30, [11, 14], (layer, mood) => {
  layer.ellipse(10.5, 9, 9, 7.6, (x, y) => (y > 12 ? undefined : pick(mood.teal, 0.9 - (y - 2) * 0.05 - (x > 12 ? 0.14 : 0))))
  for (const [x, long] of [[4, 11], [8, 16], [12, 15], [16, 10]] as const) layer.line(curve([[x, 12], [x + 2, 12 + long * 0.5], [x - 1, 12 + long]], 5), mood.teal[3]!, 1)
})

const paper = (name: string, seal: 'coral' | 'teal' | 'plum' | 'gold') => sprite(name, 18, 16, [9, 14], (layer, mood) => {
  layer.poly([[1, 3], [16, 2], [17, 13], [2, 14]], (_x, y) => pick(mood.cream, 0.9 - (y - 2) * 0.02))
  layer.line([[1, 3], [9, 9], [16, 2]], mood.cream[1]!, 1)
  layer.ellipse(9, 9, 2.4, 2.4, mood[seal][2]!)
  layer.dot(8, 8, mood[seal].at(-1)!)
  layer.outline(mood.ink)
})
const finds = [
  paper('find-letterOne', 'coral'), paper('find-letterTwo', 'teal'), paper('find-letterThree', 'plum'), paper('find-letterFour', 'gold'),
  sprite('find-heartPool', 18, 18, [9, 16], (layer, mood) => {
    layer.poly([[8, 15], [2, 8], [3, 4], [6, 3], [8, 6], [11, 3], [14, 4], [15, 8]], (x, y) => pick(mood.coral, 0.92 - (x - 2) * 0.03 - (y - 3) * 0.03))
    layer.dot(5, 6, mood.cream.at(-1)!)
    layer.outline(mood.ink)
  }),
  sprite('find-mudBell', 18, 18, [9, 16], (layer, mood) => {
    layer.poly([[5, 5], [8, 3], [11, 5], [13, 12], [15, 14], [2, 14], [4, 12]], (x) => pick(mood.gold, 0.9 - (x - 2) * 0.05))
    layer.ellipse(8.5, 15, 1.4, 1.4, mood.iron[2]!)
    layer.outline(mood.ink)
  }),
  sprite('find-mudLamp', 18, 20, [9, 18], (layer, mood) => {
    layer.rect(5, 6, 8, 9, (x) => (x === 5 || x === 12 ? mood.iron[2]! : mood.gold.at(-1)!))
    layer.poly([[4, 6], [9, 2], [14, 6]], mood.iron[3]!)
    layer.rect(4, 15, 10, 2, mood.iron[2]!)
    layer.outline(mood.ink)
  }),
  sprite('find-mudRope', 20, 16, [10, 14], (layer, mood) => {
    for (const y of [11, 8, 5]) cord(layer, [[4, y], [10, y + 2], [16, y]], mood.sand, 2)
    layer.outline(mood.ink)
  }),
  sprite('find-missingU', 18, 18, [9, 16], (layer, mood) => {
    layer.line([[4, 3], [4, 11], [8, 14], [13, 11], [13, 3]], mood.gold[1]!, 4)
    layer.line([[4, 3], [4, 11], [8, 13], [13, 10], [13, 3]], mood.gold[3]!, 2)
    layer.outline(mood.ink)
  }),
]

// Close to the lens, out of focus by colour only
const nearRock = sprite('near-rock', 190, 84, [95, 84], (layer, mood) => {
  const back = curve([[0, 84], [12, 52], [44, 30], [84, 34], [112, 14], [150, 28], [178, 60], [190, 84]], 8)
  rock(layer, back, mood.stone.slice(0, 6), { seed: 71, grain: 15, cap: 0.26, rough: 0.24 })
  layer.fill(0, 0, 189, 83, (x, y) => {
    if (!layer.has(x, y)) return undefined
    const wet = y > 62 - noise(x / 13, 1, 71) * 16
    return mix(wet ? mix(layer.color(x, y), mood.weed[1]!, 0.55) : layer.color(x, y), mood.shade, 0.42)
  })
})
const nearFern = sprite('near-leaves', 150, 92, [75, 92], (layer, mood) => {
  const leafy = mood.bush.slice(0, 4).map((color) => mix(color, mood.shade, 0.26))
  const order = [0, 12, 2, 10, 4, 8, 1, 11, 3, 9, 5, 7, 6]
  for (const i of order) {
    const side = (i / 12) * 2 - 1
    const rib = curve([[75 + side * 30, 92], [75 + side * 50, 92 - 52 + Math.abs(side) * 14], [75 + side * 74, 92 - 60 + Math.abs(side) * 44]], 12)
    const tone = 0.34 + ((i * 7) % 5) * 0.13
    layer.line(rib, pick(leafy, tone - 0.3), (t) => 2.5 + Math.sin(t * Math.PI) * 10)
    layer.line(rib, pick(leafy, tone), (t) => 1 + Math.sin(t * Math.PI) * 7.5)
    layer.line(rib, pick(leafy, tone + 0.34), 1)
  }
})

// Big enough to steal lunch
const seagull = (pose: string, rows: readonly string[]) => {
  const [wide, tall] = [rows[0]!.length + 2, rows.length + 2]
  return sprite(`seagull-${pose}`, wide, tall, [Math.floor(wide / 2), tall - 2], (layer, mood) => {
    layer.sprite(rows, { w: mood.cream[4]!, s: mood.cream[2]!, g: mood.stone[3]!, d: mood.stone[0]!, k: mood.ink, y: mood.gold[2]!, o: mood.coral[4]! }, 1, 1)
    layer.outline(mood.ink)
  })
}
const seagulls = [
  seagull('stand', ['...........www..', '..........wwwkw.', '..........wwwwyy', '..........wwww..', '....ggggggwwww..', '..gggggggwwwww..', '.dgggggggwwww...', 'dd.sggggwwwww...', '.....swwwwww....', '.......o..o.....', '.......o..o.....', '......oo.oo.....']),
  seagull('peck', ['................', '................', '................', '....gggggww.....', '..gggggggwww....', '.dgggggggwwwww..', 'dd.sggggwwwwwkw.', '.....swwwwwwwwyy', '.......o..o...y.', '.......o..o.....', '......oo.oo.....']),
  seagull('up', ['...dd..........dd...', '...ggg........ggg...', '....ggg......ggg....', '....gggg....gggg....', '.....gggg.wwggg..ww.', '......gggwwwgg..wwkw', '..wwwwwwwwwwwwwwwwyy', 'wwwwwwwwwwwwwwwww...', '...ssswwwwwwwww.....', '......sssss.........']),
  seagull('flat', ['....................', '....................', '....................', 'ddgggg........ggggdd', '..ggggggg.wwgggggww.', '....ggggwwwwggg.wwkw', '..wwwwwwwwwwwwwwwwyy', 'wwwwwwwwwwwwwwwww...', '...ssswwwwwwwww.....', '......sssss.........']),
  seagull('down', ['....................', '....................', '....................', '....................', '................www.', '...wwwwwwwwwwwwwwwkw', '..wwwwwwwwwwwwwwwwyy', 'wwwgggwwwwwwggg.....', '...ggg.ssss..ggg....', '..ggg.........ggg...', '..dd...........dd...']),
]

const cats = borrowed('cat', 'cat-blink')
export const SMALL = [...crabs, burrow, ...butterflies, fish, jelly, ...finds, ...cats, ...seagulls]
export const CLOSE = [nearRock, nearFern, ...borrowed('near-reeds', 'near-post')]
