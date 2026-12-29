import { LAYOUTS, type Lamp, type Layout } from '../../hub/scene/layouts'
import { AXLE, TALL_LAND, WIDE_LAND, type Land } from './land'

type Spot = readonly [x: number, y: number]
export interface Thing {
  sprite: string
  x: number
  y: number
  // Mill levels at which it stands there
  from?: number
  until?: number
  flip?: boolean
  shade?: readonly [number, number]
  sways?: true
}

// Where everything has its place, once for wide windows and once for tall ones
export interface Plan {
  land: Land
  house: Spot
  beam: { sprite: string; at: Spot; top: number }
  perches: readonly Spot[]
  stools: readonly Spot[]
  lane: { left: number; right: number; rows: readonly number[] }
  // Where the ground ends in a picture of the yard
  porch: number
  moth: Spot
  keeper: Spot
  keeperLooks: 1 | -1
  pulley: Spot
  things: readonly Thing[]
  masts: readonly Spot[]
  // Small flags on a string, by their left end
  strings: readonly { x: number; y: number; from: number }[]
  lamps: readonly Spot[]
}

const WIDE: Plan = {
  land: WIDE_LAND,
  house: [250, 262], beam: { sprite: 'beam-wide', at: [436, 263], top: 167 },
  perches: [[408, 263], [356, 263], [304, 263], [252, 263]],
  stools: [[290, 300], [346, 300], [234, 300], [400, 300]],
  lane: { left: 140, right: 736, rows: [345, 356, 350, 362] },
  porch: 338, moth: [508, 337], keeper: [724, 322], keeperLooks: -1, pulley: [436, 222],
  things: [
    { sprite: 'mill-lamp-old', x: 134, y: 264, until: 1 }, { sprite: 'mill-lamp', x: 134, y: 264, from: 2 },
    { sprite: 'weeds', x: 372, y: 264, until: 3 }, { sprite: 'weeds', x: 122, y: 270, until: 4 }, { sprite: 'weeds', x: 712, y: 262, until: 2 },
    { sprite: 'old-planks', x: 748, y: 292, until: 3, shade: [40, 4] }, { sprite: 'bucket', x: 420, y: 286, shade: [13, 3] },
    { sprite: 'wares', x: 156, y: 292, from: 2, shade: [40, 6] }, { sprite: 'mill-cat', x: 170, y: 264.2, from: 3 },
    { sprite: 'sacks', x: 756, y: 296, from: 4, shade: [38, 5] }, { sprite: 'song-bell', x: 444, y: 263.4, from: 3 },
    { sprite: 'mill-lamp', x: 700, y: 262, from: 4 }, { sprite: 'mill-lamp', x: 812, y: 264, from: 5 },
    { sprite: 'flowerpot', x: 206, y: 272, from: 5, shade: [12, 3] }, { sprite: 'flowerpot', x: 374, y: 274, from: 5, shade: [12, 3] }, { sprite: 'flowerpot', x: 688, y: 282, from: 5, shade: [12, 3] },
  ],
  masts: [[92, 258], [778, 260]], strings: [{ x: 704, y: 180, from: 4 }, { x: 92, y: 178, from: 5 }],
  lamps: [[134, 264], [700, 262], [812, 264]],
}

const TALL: Plan = {
  land: TALL_LAND,
  house: [326, 288], beam: { sprite: 'beam-tall', at: [424, 289], top: 199 },
  perches: [[404, 289], [372, 289], [388, 289], [356, 289]],
  stools: [[414, 364], [368, 364], [460, 364], [506, 364]],
  lane: { left: 344, right: 536, rows: [344, 350, 347, 353] },
  porch: 362, moth: [450, 339], keeper: [384, 322], keeperLooks: 1, pulley: [424, 246],
  things: [
    { sprite: 'mill-lamp-old', x: 358, y: 300, until: 1 }, { sprite: 'mill-lamp', x: 358, y: 300, from: 2 },
    { sprite: 'weeds', x: 404, y: 290, until: 3 }, { sprite: 'bucket', x: 420, y: 316, shade: [13, 3] },
    { sprite: 'wares', x: 346, y: 326, from: 2, shade: [40, 6] }, { sprite: 'song-bell', x: 433, y: 289.4, from: 3 },
    { sprite: 'flowerpot', x: 402, y: 300, from: 5, shade: [12, 3] },
  ],
  masts: [], strings: [],
  lamps: [[358, 300]],
}

export const PLANS = { wide: WIDE, tall: TALL }

export const standsAt = (level: number) => ({ from = 1, until = 9 }: Pick<Thing, 'from' | 'until'>) => level >= from && level <= until
// How much love house and wheel have seen
export const houseCare = (level: number) => (level >= 5 ? 2 : level >= 3 ? 1 : 0)
export const wheelCare = (level: number) => (level >= 5 ? 3 : level >= 4 ? 2 : level >= 2 ? 1 : 0)

const LAMP_TOP = 88
// The harbour's light asks for a layout. Only these parts are read
export function settingOf({ lamps, house, things }: Plan, level: number): Layout {
  const lit = things.filter((thing) => thing.sprite === 'mill-lamp' && standsAt(level)(thing))
  const posts = lamps.filter(([x]) => lit.some((lamp) => lamp.x === x)).map(([x, y]): Lamp => ({ x: x + 10, y: y - LAMP_TOP, reach: 130, power: 0.8, kind: 'lamp' }))
  const door: Lamp = { x: house[0], y: house[1] + 14, reach: 90 + level * 12, power: level > 1 ? 0.8 : 0.3, kind: 'fire' }
  return { ...LAYOUTS.wide, lamps: [door, ...posts], fire: { x: house[0], y: house[1] }, places: [], props: [], beyond: [], flat: [] }
}

// Feet on the wheel: how far round, and which row
const ROUND: Record<Land['name'], readonly (readonly number[])[]> = {
  wide: [[0], [-27, 25], [-36, -2, 32], [-44, -15, 14, 42]], tall: [[-8], [-42, 12], [-52, -16, 18], [-56, -30, -4, 20]],
}
const ROWS = [0.72, 0.3] as const
export function treadOf({ land }: Plan, index: number, count: number): { x: number; y: number; row: number } {
  const { wheel, name } = land
  const angle = ((ROUND[name][Math.min(count, 4) - 1]?.[Math.min(index, 3)] ?? 0) * Math.PI) / 180
  const row = index % 2
  const deep = count === 1 ? 0.5 : ROWS[row]!
  return { x: wheel.x + AXLE.x * deep + Math.sin(angle) * wheel.radius, y: wheel.y + AXLE.y * deep - Math.cos(angle) * wheel.radius, row }
}
