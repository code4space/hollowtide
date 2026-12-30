import BODIES from './bodies.json'

export interface Box { x: number; y: number; w: number; h: number }

export interface Placement {
  // Sprite cell, feet at the drawn body
  x: number
  feet: number
  size: number
  scale: number
  // Drawn body on the stage
  body: Box
  // Above: its lower edge, for one that rests on another
  plate: { x: number; w: number; above?: number }
}

export interface Fighter { id: string; side: 0 | 1; boss: boolean; sprite: string }
export type Places = Record<string, Placement>

export const CELL = 96
export const WIDE_FROM = 1000
// A phone on its side, too low for one team above the other
const LOW_FROM = 700
const LOW = 0.45
const LARGE_FROM = 2200
const TYPICAL_BODY = 72
const MAX_SCALE = 6
const MAX_NARROW = 3
const EDGE = 4
const UNKNOWN_BODY = [14, 14, 82, 90]

// Depth of each column in creature pixels
const RANKS = { ally: [[2], [0, 9], [0, 13, 4]], enemy: [[4], [9, 0], [2, 14, 0]] }
const BOSS_RANKS = [[6], [12, 0], [0, 14, 2]]

interface Metrics { enemyPlate: number; allyPlate: number; plate: number }
function metricsOf(width: number): Metrics {
  if (width >= LARGE_FROM) return { enemyPlate: 192, allyPlate: 142, plate: 300 }
  if (width >= WIDE_FROM) return { enemyPlate: 126, allyPlate: 96, plate: 204 }
  return width >= 700 ? { enemyPlate: 126, allyPlate: 96, plate: 216 } : { enemyPlate: 104, allyPlate: 80, plate: 176 }
}

export function bodyOf(sprite: string, side: 0 | 1) {
  const [left, top, right, bottom] = (BODIES as Record<string, number[][]>)[sprite]?.[side === 1 ? 0 : 1] ?? UNKNOWN_BODY
  return { left: left!, top: top!, right: right!, bottom: bottom! }
}
const heightOf = ({ sprite, side }: Fighter) => bodyOf(sprite, side).bottom - bodyOf(sprite, side).top

// The teams stand side by side. A boss needs its own room
export const isWide = (width: number, height: number, units: readonly Pick<Fighter, 'boss'>[] = []) =>
  width >= WIDE_FROM || (width >= LOW_FROM && height < width * LOW && !units.some(({ boss }) => boss))

// Bodies of room for both rows, so foes show behind the team
const ROWS = { tablet: 1.5, phone: 1.65 }

// Largest size that still fits, always in whole screen pixels
export function scaleFor(width: number, height: number, density = 1, wide = width >= WIDE_FROM) {
  const parts = wide ? 1 : Math.max(1, Math.round(density))
  const { enemyPlate, allyPlate } = metricsOf(width)
  for (let part = (wide ? MAX_SCALE : MAX_NARROW) * parts; part > parts; part--) {
    const scale = part / parts
    const row = TYPICAL_BODY * scale * 3
    const across = row <= (wide ? (width / 2) * 1.02 : width * 1.2)
    const down = wide ? enemyPlate + 74 * scale <= height * 0.8 : enemyPlate + allyPlate + 74 * scale * (width >= 700 ? ROWS.tablet : ROWS.phone) <= height
    if (across && down) return scale
  }
  return 1
}

// Keeps faces visible on narrow stages
const SIDESTEP = 0.12
// How much of a half body must stay inside
const INSIDE = 0.94

// The boss takes the middle
function columns(team: Fighter[]) {
  const boss = team.findIndex((unit) => unit.boss)
  if (boss < 0 || team.length < 3) return team
  const rest = team.filter((unit) => !unit.boss)
  return [rest[0]!, team[boss]!, ...rest.slice(1)]
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

// Bosses bring their own size, and stand by width alone
export function stageLayout(width: number, height: number, units: Fighter[], density = 1, own?: number): Places {
  const wide = own ? width >= WIDE_FROM : isWide(width, height, units)
  const scale = own ?? scaleFor(width, height, density, wide)
  const metrics = metricsOf(width)
  const placed: Places = {}

  for (const side of [0, 1] as const) {
    const enemy = side === 1
    const team = columns(units.filter((unit) => unit.side === side))
    const led = team.some((unit) => unit.boss)
    const ranks = led ? BOSS_RANKS : enemy ? RANKS.enemy : RANKS.ally
    const span = wide ? width / 2 : width
    const start = wide && enemy ? width / 2 : 0
    const pitch = Math.min(span / Math.max(team.length, wide ? 2.4 : 2), Math.max(TYPICAL_BODY * scale * 1.12, metrics.plate + 8) * (led && wide ? 1.08 : 1))
    const plateWidth = Math.floor(Math.min(metrics.plate, span / team.length - 6, team.length > 1 ? pitch - 5 : span))
    const lowest = height - (wide ? scale * 6 : metrics.allyPlate + scale * 30)
    const headroom = metrics.enemyPlate + EDGE
    const tallest = (bonus: number) => Math.max(0, ...team.map((unit) => heightOf(unit) * (scale + (unit.boss ? bonus : 0))))
    // A Warden grows only where it fits
    const extra = headroom + tallest(1) <= lowest ? 1 : 0
    const top = headroom + tallest(extra)
    const spare = Math.max(0, height * (wide ? 0.66 : 0.5) - top)
    const line = enemy ? Math.min(top + spare * (wide ? 1 : 0.6), Math.max(top, lowest)) : height - metrics.allyPlate - EDGE

    team.forEach((unit, column) => {
      const own = scale + (unit.boss ? extra : 0)
      const cell = bodyOf(unit.sprite, side)
      const depth = (ranks[team.length - 1]?.[column] ?? 0) * scale
      const middle = Math.round(start + span / 2 + (column - (team.length - 1) / 2) * pitch)
      const half = ((cell.right - cell.left) * own) / 2
      const room = half * INSIDE
      const centre = clamp(wide ? middle : Math.round(middle + pitch * (enemy ? -SIDESTEP : SIDESTEP)), room, width - room)
      const feet = Math.round(line - (enemy && !wide ? depth * 0.5 : depth))
      placed[unit.id] = {
        x: Math.round(centre + (CELL / 2 - (cell.left + cell.right) / 2) * own),
        feet: feet + (CELL - cell.bottom) * own,
        size: CELL * own,
        scale: own,
        body: { x: Math.round(centre - half), y: feet - (cell.bottom - cell.top) * own, w: half * 2, h: (cell.bottom - cell.top) * own },
        plate: { x: Math.round(clamp(middle - plateWidth / 2, EDGE, width - plateWidth - EDGE)), w: plateWidth },
      }
    })
  }
  return placed
}

export const SCENE = { w: 480, h: 270, ground: 145 }
// Enemy feet stand this far onto the ground
const FOOTHOLD = 9

// Whole multiples only, ground under enemy feet
export function sceneBox(width: number, bottom: number, feet: number, scale: number): Box & { scale: number } {
  let size = Math.max(Math.ceil(scale), Math.ceil(width / SCENE.w))
  const top = () => Math.min(0, Math.round(feet - (SCENE.ground + FOOTHOLD) * size))
  while (top() + SCENE.h * size < bottom) size++
  return { x: Math.round((width - SCENE.w * size) / 2), y: top(), w: SCENE.w * size, h: SCENE.h * size, scale: size }
}
