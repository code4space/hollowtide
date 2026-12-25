import { hex } from '../../kit/color.ts'
import { spread } from '../../scenes/kit/color.ts'
import { Layer } from '../../scenes/kit/layer.ts'
import * as ARTS from '../../scenes/map/index.ts'
import type { IsleId } from '../ground/isles.ts'
import { CORAL, GOLD, type Pieces } from '../kit.ts'
import { DRYBELL_PLACES } from './drybell.ts'
import { KILN_PLACES } from './kiln.ts'
import { LANTERNMIRE_PLACES } from './lanternmire.ts'
import { arch, banner, basin, boulder, campfire, type Draw, rival, tent } from './parts.ts'
import { STILLWATER_PLACES } from './stillwater.ts'
import { VANE_PLACES } from './vane.ts'

const STONE = spread(6, '#4a4f6e', '#8387a6', '#c7c4d0', '#efeae0')
const cairn: Draw = (layer, x, base) => {
  boulder(layer, x, base, 28, 10, STONE, 3)
  boulder(layer, x, base - 8, 20, 9, STONE, 5)
  boulder(layer, x, base - 15, 12, 8, STONE, 7)
}
// For places no picture was drawn for yet
const PLAIN: Record<string, Draw> = {
  battle: cairn, event: cairn, elite: (layer, x, base) => {
    cairn(layer, x, base)
    banner(layer, x + 12, base - 30, 18, CORAL)
  },
  rival: (layer, x, base) => rival(layer, x, base, CORAL),
  camp: (layer, x, base) => {
    tent(layer, x - 4, base, spread(5, '#8f3a4c', '#dd6a53', '#fcd9a0'))
    campfire(layer, x + 15, base)
  },
  hidden: (layer, x, base) => arch(layer, x, base, 28, 28, STONE, hex('#1c1a38')),
  warden: (layer, x, base) => {
    arch(layer, x, base, 42, 42, STONE, hex('#1c1a38'))
    for (const side of [-18, 18]) banner(layer, x + side, base - 34, 20, GOLD)
  },
  lamp: cairn, vane: cairn, seal: cairn, spring: (layer, x, base) => basin(layer, x, base, 18, STONE, spread(5, '#1f7f9c', '#4fbcc4', '#c9f6ea')),
}

const LIMIT = 70
function cropped(name: string, draw: Draw, ink: string) {
  const rough = new Layer(160, 160)
  draw(rough, 80, 130)
  rough.outline(hex(ink))
  const box = { left: 160, top: 160, right: 0, bottom: 0 }
  rough.each((_color, x, y) => {
    Object.assign(box, { left: Math.min(box.left, x), top: Math.min(box.top, y), right: Math.max(box.right, x), bottom: Math.max(box.bottom, y) })
    return undefined
  })
  // The foot stays in the middle
  const half = Math.max(80 - box.left, box.right - 80) + 1
  const [width, height] = [half * 2, box.bottom - box.top + 1]
  if (width > LIMIT || height > LIMIT) throw new Error(`${name} is too large: ${width} by ${height}`)
  const place = new Layer(width, height)
  rough.each((color, x, y) => {
    place.set(x - 80 + half, y - box.top, color)
    return undefined
  })
  return place
}

const PLACES = { drybell: DRYBELL_PLACES, lanternmire: LANTERNMIRE_PLACES, kiln: KILN_PLACES, vane: VANE_PLACES, stillwater: STILLWATER_PLACES }
const drawn = Object.entries(PLACES).flatMap(([id, places]) => Object.entries(places).map(([node, source]) => {
  const { palette, props } = ARTS[id as IsleId]
  const draw = typeof source === 'string' ? props.find((prop) => prop.name === source)!.draw : source
  return [`place-${id}-${node}`, () => cropped(`${id} ${node}`, draw, palette.ink)] as const
}))
export const LANDMARKS: Pieces = { ...Object.fromEntries(drawn), ...Object.fromEntries(Object.entries(PLAIN).map(([kind, draw]) => [`place-${kind}`, () => cropped(kind, draw, '#2f2a44')])) }
