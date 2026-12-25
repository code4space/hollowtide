import { hex } from '../../kit/color.ts'
import { spot } from '../kit/chance.ts'
import { mix, tones, type Ramp } from '../kit/color.ts'
import { Layer } from '../kit/layer.ts'
import { saveImage } from '../title/sheet.ts'
import { BARK, REED } from './palette.ts'

const [W, H] = [22, 16]
type Look = 'idle' | 'left' | 'right' | 'shut' | 'dim'
const LOOKS: readonly Look[] = ['idle', 'left', 'right', 'shut', 'dim']

const GLASS = tones('#14112b', '#1a1a3c', '#1f284e', '#27395c')
const DUSK = hex('#0f0c22')
const BRASS = { top: hex('#f0ae3c'), left: hex('#d8942d'), right: hex('#ad701f'), foot: hex('#7d4c10') }
const IRON = { top: hex('#7d6c80'), left: hex('#5b4b66'), right: hex('#3d3150'), foot: hex('#2f2543') }

// Light, white of the eye, lid
const eyes = (light: string, bright: string, lid: string) => ({ light: hex(light), bright: hex(bright), lid: hex(lid) })
const GOLD = eyes('#ffd05e', '#fff3b8', '#a87436')
const MINT = eyes('#8fe8bd', '#dcffe9', '#4b8f7c')
const EMBER = eyes('#ff9468', '#ffd2ad', '#a2523f')
const LILAC = eyes('#c39cff', '#ecdcff', '#6f55a4')
const ICE = eyes('#a9dcff', '#eefaff', '#557fae')

// Rows of a left and a right eye
type Eye = readonly string[]
interface Pair { open: readonly [Eye, Eye]; left?: Eye; right?: Eye; shut: Eye; ink: typeof GOLD; x: number; y: number; gap: number }
const same = (eye: Eye) => [eye, eye] as const

const [TO_LEFT, TO_RIGHT] = [['.bll.', 'bppll', 'lppll', 'lppll', '.lll.'], ['.bll.', 'blppl', 'llppl', 'llppl', '.lll.']]
const ALONE: readonly Pair[] = [
  { open: [TO_RIGHT, TO_LEFT], left: TO_LEFT, right: TO_RIGHT, shut: ['.....', '.....', 'd...d', '.ddd.'], ink: GOLD, x: 5, y: 4, gap: 2 },
]
const [SLY_LEFT, SLY_RIGHT] = [['.bl.', 'bpll', 'lpll', '.ll.'], ['.bl.', 'blpl', 'llpl', '.ll.']]
const CROWD: readonly Pair[] = [
  { open: [SLY_RIGHT, SLY_LEFT], left: SLY_LEFT, right: SLY_RIGHT, shut: ['....', '....', 'd..d', '.dd.'], ink: GOLD, x: 8, y: 5, gap: 1 },
  { open: same(['bl', 'll']), shut: ['..', 'dd'], ink: MINT, x: 3, y: 3, gap: 1 },
  { open: same(['bl', 'll']), shut: ['..', 'dd'], ink: EMBER, x: 13, y: 10, gap: 1 },
  { open: same(['b', 'l']), shut: ['.', 'd'], ink: LILAC, x: 13, y: 2, gap: 2 },
  { open: same(['bl']), shut: ['dd'], ink: ICE, x: 4, y: 10, gap: 1 },
]

function stare(layer: Layer, { open, left, right, shut, ink, x, y, gap }: Pair, look: Look) {
  const asleep = look === 'shut' || look === 'dim'
  const turned = look === 'left' ? left : look === 'right' ? right : undefined
  const shift = { idle: 0, left: -1, right: 1, shut: 0, dim: 0 }[look]
  const pair = asleep ? same(shut) : turned ? same(turned) : open
  const lid = look === 'dim' ? mix(ink.lid, GLASS[1]!, 0.62) : ink.lid
  pair.forEach((rows, i) => layer.sprite(rows, { l: ink.light, b: ink.bright, p: DUSK, d: lid }, x + shift + i * (rows[0]!.length + gap), y))
}

interface Stalk { x: number; tall: number; lean?: number; head?: boolean }
function reeds(layer: Layer, stalks: readonly Stalk[], ramp: Ramp, seed: number) {
  stalks.forEach(({ x, tall, lean = 0, head }, i) => {
    for (let step = 0; step < tall; step++) layer.dot(x + Math.round((step / tall) ** 2 * lean), H - 3 - step, ramp[step > tall * 0.55 ? 1 : 0]!)
    if (!head) return
    const top = H - 2 - tall
    layer.rect(x + lean, top - 2, 1, 3, spot(i, 1, seed) > 0.5 ? BARK[5]! : BARK[4]!)
  })
}

const NEAR: readonly (readonly Stalk[])[] = [
  [{ x: 2, tall: 7 }, { x: 4, tall: 5, lean: -1 }, { x: 7, tall: 3, lean: 1 }, { x: 10, tall: 3, lean: -1 }, { x: 14, tall: 3, lean: 1 }, { x: 17, tall: 4, lean: 1 }, { x: 18, tall: 9, head: true }, { x: 19, tall: 6 }],
  [{ x: 2, tall: 4 }, { x: 4, tall: 3, lean: 1 }, { x: 8, tall: 3, lean: -1 }, { x: 11, tall: 3 }, { x: 15, tall: 2 }, { x: 17, tall: 3, lean: 1 }, { x: 18, tall: 6, head: true }, { x: 19, tall: 4 }],
]

function pane(row: number, look: Look): Layer {
  const layer = new Layer(W, H)
  const off = look === 'dim'
  layer.fill(2, 2, W - 3, H - 3, (x, y) => GLASS[y < 5 ? 0 : y < 8 ? 1 : y === 8 ? 1 + (x % 2) : y < 11 ? 2 : 3])
  const far = [3, 7, 10, 14, 17].map((x, i): Stalk => ({ x: x + row, tall: 5 + ((i * 5 + row) % 4), lean: i % 2 ? 1 : -1 }))
  reeds(layer, far, [mix(GLASS[3]!, DUSK, 0.45), mix(GLASS[2]!, DUSK, 0.4)], 3)
  for (const pair of row ? CROWD : ALONE) stare(layer, pair, look)
  reeds(layer, NEAR[row]!, [REED[1]!, REED[3]!], 5 + row)
  // One slanted light on the glass
  if (!off && !row) for (const [x, y] of [[4, 2], [3, 3], [2, 4], [5, 2], [4, 3]] as const) layer.dot(x, y, mix(GLASS[0]!, hex('#7c71bd'), 0.42))
  if (off) layer.each((color) => mix(color, GLASS[1]!, 0.55))
  const metal = off ? IRON : BRASS
  layer.rect(1, 1, W - 2, 1, metal.top)
  layer.rect(1, 2, 1, H - 4, metal.left)
  layer.rect(W - 2, 2, 1, H - 4, metal.right)
  layer.rect(1, H - 2, W - 2, 1, metal.foot)
  for (const y of [0, H - 1]) layer.rect(1, y, W - 2, 1, DUSK)
  for (const x of [0, W - 1]) layer.rect(x, 1, 1, H - 2, DUSK)
  return layer
}

// One pair of eyes above, five below
export const drawWindow = () => saveImage('glade/window', W * LOOKS.length, H * 2, (layer) => {
  for (const row of [0, 1]) LOOKS.forEach((look, i) => layer.stamp(pane(row, look), i * W, row * H))
})
