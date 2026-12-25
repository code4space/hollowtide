import { hex, type RGB } from '../kit/color.ts'
import { pick, spread } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { BRASS, INK } from '../ui/kit.ts'

export const GEM = 9
// One outline for each tier, so colour is never needed
const GEMS: readonly (readonly [light: string, middle: string, dark: string, shape: readonly string[]])[] = [
  // Pebble
  ['#f4ead0', '#c9bb9c', '#8d7f68', ['.........', '...iii...', '..iaabi..', '.iaabbbi.', '.iabbbci.', '.ibbbcci.', '..iccci..', '...iii...', '.........']],
  // Shell
  ['#f2fbf6', '#a9c8cc', '#5f8492', ['.........', '..iiiii..', '.iabcbai.', 'iabcabcbi', 'iabcabcbi', '.iabcbci.', '..iabci..', '..icici..', '...iii...']],
  // Drop
  ['#d9f7c0', '#6fb97a', '#2f6d51', ['....i....', '...iai...', '...iabi..', '..iabbi..', '.iaabbci.', '.iabbbci.', '.ibbbcci.', '..iccci..', '...iii...']],
  // Lozenge
  ['#dcecff', '#6c9bee', '#2c4b9c', ['....i....', '...iai...', '..iaabi..', '.iaabbbi.', 'iaabbbcci', '.ibbbcci.', '..ibcci..', '...ici...', '....i....']],
  // Cut stone
  ['#f3e0ff', '#b27fe6', '#603294', ['.........', '.iiiiiii.', 'iaaabbcci', 'iiiiiiiii', '.iabbcci.', '..iabci..', '...ibi...', '....i....', '.........']],
  // Star of four points
  ['#fff4c8', '#f2b444', '#945a18', ['....i....', '...iai...', '...iai...', '.iiabbii.', 'iaaabbcci', '.iibbcii.', '...ici...', '...ici...', '....i....']],
  // Crown
  ['#ffe4d0', '#f07a5c', '#a83236', ['.........', 'i...i...i', 'ai.iai.ia', 'iaiabaici', 'iaabbbcci', 'iabbbbcci', 'iiiiiiiii', '.iabbcci.', '.iiiiiii.']],
  // Star with an eye
  ['#ffffff', '#c6bdff', '#7c71bd', ['i...i...i', 'ai.iai.ia', '.iiaaaii.', '.iabibbi.', 'iaaiiibci', '.ibbibci.', '.iibbcii.', 'ai.ici.ia', 'i...i...i']],
]

export function gems(): Layer {
  const sheet = new Layer(GEM * GEMS.length, GEM)
  GEMS.forEach(([a, b, c, shape], index) => sheet.sprite([...shape], { i: INK, a: hex(a), b: hex(b), c: hex(c) }, index * GEM, 0))
  return sheet
}

export const PENNANT = { width: 17, height: 24 }
const CLOTH = spread(5, '#6b1512', '#8e2219', '#b8362a', '#d2503e', '#ee8468')

// Hangs over a portrait and carries the place in the team
export function pennant(): Layer {
  const { width, height } = PENNANT
  const layer = new Layer(width, height)
  const tail = (x: number) => height - 1 - Math.round((1 - Math.abs(x - (width - 1) / 2) / ((width - 1) / 2)) * 5)
  const cloth = (x: number, y: number): RGB | undefined => {
    if (x < 1 || x > width - 2 || y > tail(x)) return undefined
    if (x === 1 || x === width - 2 || y >= tail(x)) return INK
    if (x === 2 || x === width - 3 || y >= tail(x) - 1) return BRASS[4]!
    return pick(CLOTH, 0.62 - (x - 4) / 34 + (x % 5 === 0 ? -0.14 : 0) - (y < 5 ? 0.16 : 0))
  }
  layer.rect(0, 2, width, height - 2, cloth)
  layer.rect(0, 0, width, 4, INK)
  layer.rect(1, 1, width - 2, 2, (x, y) => (y === 1 ? BRASS[6]! : x % 7 === 0 ? BRASS[2]! : BRASS[4]!))
  return layer
}

const WOOD = { a: hex('#ffcf73'), b: hex('#d8942d'), c: hex('#7d4c10'), l: hex('#cfe4ff'), m: hex('#7fa3e0'), r: hex('#ffc0a8'), s: hex('#d2503e'), i: INK }
// Two pans, one for each Familiar
const SCALES = [
  '..........iiii..........',
  '.........iaabbi.........',
  '..iiii...iabbci...iiii..',
  '.iaaaaiiiiabbciiiiaaaai.',
  '.iabbaaaaaabbcbbbbbbbci.',
  '..iiibbbbbbbbccccccciii.',
  '...iiiiiiiiabciiiiiiii..',
  '...ibii...iabi...iibi...',
  '..ibiibi..iabi..ibiibi..',
  '..ibiibi..iabi..ibiibi..',
  '.ibi..ibi.iabi.ibi..ibi.',
  '.ibi..ibi.iabi.ibi..ibi.',
  'iiiiiiiiiiiabiiiiiiiiiii',
  'illllllllmiabirrrrrrrrsi',
  '.illlmmmi.iabi.irrrsssi.',
  '..iimmii..iabi..iissii..',
  '....ii....iabi....ii....',
  '..........iabi..........',
  '..........iabi..........',
  '.........iaabci.........',
  '........iaabbbci........',
  '......iiaabbbbccii......',
  '.....iaabbbbbbbccci.....',
  '.....iiiiiiiiiiiiii.....',
]
export function scales(): Layer {
  const layer = new Layer(24, 24)
  layer.sprite(SCALES, WOOD, 0, 0)
  return layer
}
