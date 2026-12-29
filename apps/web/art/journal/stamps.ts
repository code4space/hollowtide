import path from 'node:path'
import { decode } from '../book/decode.ts'
import { CREATURES } from '../creatures/index.ts'
import { hex, type RGB } from '../kit/color.ts'
import { Canvas } from '../kit/png.ts'
import { renderIcon } from '../kit/render.ts'
import { mix } from '../scenes/kit/color.ts'
import { Layer } from '../scenes/kit/layer.ts'
import { faded, put, SHADOW } from '../ui/kit.ts'

const ICONS = path.join(import.meta.dirname, '../../public/icons')
export const STAMP = { width: 44, height: 52 }

type Ground = 'rays' | 'waves' | 'lattice' | 'bricks'
// Column order is repeated in src/features/journal/journalArt.ts
export const MOTIFS: readonly (readonly [name: string, picture: string, ground: Ground])[] = [
  ['wins', 'ui/trophyGold', 'rays'], ['guards', 'stat/def', 'rays'], ['finishers', 'ui/target', 'rays'],
  ['clean', 'ui/heart', 'rays'], ['stakes', 'ui/skull', 'rays'], ['soup', 'care/feed', 'rays'],
  ['places', 'menu/adventure', 'waves'], ['secrets', 'node/hidden', 'waves'], ['rivals', 'node/rival', 'waves'],
  ['reactions', 'reaction/conduct', 'rays'], ['wardens', 'node/warden', 'waves'], ['kin', 'kin:brinepup', 'lattice'],
  ['stars', 'stat/star', 'lattice'], ['evolve', 'kin:thimbloom', 'lattice'], ['trusted', 'kin:yaklet', 'lattice'],
  ['skills', 'ui/scroll', 'lattice'], ['climb', 'menu/tower', 'bricks'], ['floors', 'node/lamp', 'bricks'],
  ['combat', 'menu/battle', 'rays'], ['explore', 'ui/compass', 'waves'], ['collect', 'ui/paw', 'lattice'], ['tower', 'ui/flag', 'bricks'],
  ['winners', 'menu/team', 'rays'], ['no', 'role/combat', 'rays'], ['one', 'element/ember', 'rays'], ['natures', 'mood/proud', 'rays'],
  ['chains', 'reaction/wildfire', 'rays'], ['all', 'condition/broken', 'rays'], ['habits', 'quirk/hothead', 'rays'],
  ['wishes', 'care/talk', 'waves'], ['close', 'care/pet', 'waves'], ['soulbound', 'feature/bonds', 'waves'], ['errands', 'bond/errand', 'waves'],
  ['raised', 'origin/raised', 'lattice'], ['mastery', 'mastery/5', 'lattice'], ['trials', 'vow/eyesOnIt', 'waves'], ['mill', 'program/wheel', 'bricks'], ['raise', 'resource/amber', 'lattice'],
]

interface Inks { deep: RGB; mid: RGB; soft: RGB; pale: RGB; rim: RGB }
const METALS: readonly Inks[] = [
  { deep: hex('#5e2413'), mid: hex('#a8502a'), soft: hex('#dd9468'), pale: hex('#f6d3b4'), rim: hex('#fff6e6') },
  { deep: hex('#22365c'), mid: hex('#4d6e9e'), soft: hex('#96b2d2'), pale: hex('#dbe8f3'), rim: hex('#fdfdfa') },
  { deep: hex('#5a3705'), mid: hex('#b4780f'), soft: hex('#f3b93a'), pale: hex('#ffe794'), rim: hex('#fffbe6') },
]
const PENCIL = hex('#a98d5e')

const light = ([r, g, b]: RGB) => (r * 0.3 + g * 0.59 + b * 0.11) / 255
const GROUNDS: Record<Ground, (x: number, y: number) => boolean> = {
  rays: (x, y) => Math.floor(((Math.atan2(y - 25, x - 22) + Math.PI) / Math.PI) * 14) % 2 === 0,
  waves: (x, y) => (y + Math.round(Math.sin(x / 2.6) * 1.2) + 40) % 4 === 0,
  lattice: (x, y) => (x + y) % 6 === 0 || (x - y + 60) % 6 === 0,
  bricks: (x, y) => y % 5 === 0 || (x + (Math.floor(y / 5) % 2) * 5) % 10 === 0,
}

function doubled(small: Canvas): Canvas {
  const large = new Canvas(small.width * 2, small.height * 2)
  for (let y = 0; y < large.height; y++) for (let x = 0; x < large.width; x++) {
    const [r, g, b, alpha] = small.get(x >> 1, y >> 1)
    large.set(x, y, [r!, g!, b!], alpha)
  }
  return large
}

function picture(source: string): Canvas {
  if (!source.startsWith('kin:')) {
    const icon = decode(path.join(ICONS, `${source}.png`))
    return icon.width <= 16 ? doubled(icon) : icon
  }
  return renderIcon(CREATURES.find(({ id }) => id === source.slice(4))!, 32)
}

const solid = (canvas: Canvas, x: number, y: number) => x >= 0 && y >= 0 && x < canvas.width && y < canvas.height && canvas.get(x, y)[3]! > 128

// Teeth all around, four pixels apart
const onSheet = (x: number, y: number) => {
  const { width, height } = STAMP
  if (x < 0 || y < 0 || x >= width - 1 || y >= height - 2) return false
  const [right, bottom] = [width - 2 - x, height - 3 - y]
  if (Math.min(x, right) === 0) return y % 4 !== 1 && y % 4 !== 2
  if (Math.min(y, bottom) === 0) return x % 4 !== 1 && x % 4 !== 2
  return true
}

function engraving(art: Canvas, x: number, y: number, { deep, mid, soft, pale }: Inks): RGB | null {
  const [left, top] = [Math.round((STAMP.width - 1 - art.width) / 2), Math.round((STAMP.height - 6 - art.height) / 2)]
  const [px, py] = [x - left, y - top]
  if (!solid(art, px, py)) return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => solid(art, px + dx!, py + dy!)) ? pale : null
  const [r, g, b] = art.get(px, py)
  const tone = light([r, g, b])
  if (tone < 0.26) return deep
  if (tone < 0.45) return (x + y) % 3 ? mid : deep
  if (tone < 0.66) return y % 2 ? soft : mid
  return tone < 0.84 ? (y % 2 ? soft : pale) : pale
}

function stamp(sheet: Layer, column: number, row: number, art: Canvas, ground: Ground) {
  const inks = METALS[row - 1]!
  const [ox, oy] = [column * STAMP.width, row * STAMP.height]
  for (let y = 0; y < STAMP.height; y++) for (let x = 0; x < STAMP.width; x++) {
    if (!onSheet(x, y)) {
      if (onSheet(x - 1, y - 1) || onSheet(x, y - 2)) put(sheet, ox + x, oy + y, SHADOW)
      continue
    }
    const edge = Math.min(x, y, STAMP.width - 2 - x, STAMP.height - 3 - y)
    const band = y > STAMP.height - 13
    const paint = (() => {
      if (edge < 3) return edge === 0 || !onSheet(x - 1, y) || !onSheet(x + 1, y) ? mix(inks.rim, inks.mid, 0.25) : inks.rim
      if (edge === 3) return inks.deep
      if (edge === 4) return inks.pale
      if (band) return y === STAMP.height - 12 ? inks.pale : inks.deep
      return engraving(art, x, y, inks) ?? (GROUNDS[ground](x, y) ? inks.soft : mix(inks.pale, inks.soft, 0.3))
    })()
    sheet.set(ox + x, oy + y, paint)
  }
  // The grade, in the band
  const pips = row
  for (let i = 0; i < pips; i++) {
    const x = ox + 21 + (i * 2 - pips + 1) * 4
    sheet.sprite(['..p..', '.ppp.', 'ppppp', '.ppp.', '..p..'], { p: inks.pale }, x - 2, oy + STAMP.height - 11)
  }
}

// Empty place, only pencilled in
function mount(sheet: Layer, column: number, art: Canvas) {
  const ox = column * STAMP.width
  for (let y = 1; y < STAMP.height - 3; y++) for (let x = 1; x < STAMP.width - 2; x++) {
    const edge = Math.min(x - 1, y - 1, STAMP.width - 3 - x, STAMP.height - 4 - y)
    if (edge === 0 && (x + y) % 4 < 2) put(sheet, ox + x, y, PENCIL)
    else if (edge > 0) {
      const [left, top] = [Math.round((STAMP.width - 1 - art.width) / 2), Math.round((STAMP.height - 3 - art.height) / 2)]
      const [px, py] = [x - left, y - top]
      const dark = solid(art, px, py) && light([...art.get(px, py)].slice(0, 3) as unknown as RGB) < 0.3
      if (dark) put(sheet, ox + x, y, faded(PENCIL, 0.9))
      else if (solid(art, px, py)) put(sheet, ox + x, y, faded(PENCIL, (x + y) % 2 ? 0.34 : 0.12))
      else put(sheet, ox + x, y, faded(hex('#7d4c10'), 0.07))
    }
  }
}

export function stamps(): Canvas {
  const sheet = new Layer(MOTIFS.length * STAMP.width, STAMP.height * 4)
  MOTIFS.forEach(([, source, ground], column) => {
    const art = picture(source)
    mount(sheet, column, art)
    for (const row of [1, 2, 3]) stamp(sheet, column, row, art, ground)
  })
  return sheet
}

