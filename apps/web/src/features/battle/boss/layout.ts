import type { BattleView, BossPhase, UnitView } from '@hollowtide/contracts'
import { bodyOf, CELL, scaleFor, stageLayout, WIDE_FROM, type Placement, type Places } from '../stage/layout'
import { figureOf, foesOf, lookOf } from './figure'
import type { Figure, Point, SleeperShow } from './types'

type Shape = 'wide' | 'flat' | 'narrow'
// A phone on its side has no room above the team
const shapeOf = ({ width, height }: { width: number; height: number }): Shape =>
  (width >= WIDE_FROM ? 'wide' : width >= 640 && height < 300 ? 'flat' : 'narrow')
export const isBeside = (size: { width: number; height: number }) => shapeOf(size) !== 'narrow'

// Its plates are a little shorter there
const FLAT_PLATE = 10

const HOME: Point = [0, 0]

// The team moves closer together, so arms have room
const HUDDLE = { wide: 0.8, flat: 0.72 }
const HUDDLED_PLATE = 5
// Out from under the hint
const FLAT_DROP = 18
const PART_PLATE = { wide: 176, flat: 124, narrow: 0 }

function huddled(places: Places, share: number): Places {
  const entries = Object.entries(places).sort(([, a], [, b]) => a.body.x - b.body.x)
  const first = entries[0]?.[1]
  if (!first) return places
  const middle = ({ body }: Placement) => body.x + body.w / 2
  const gap = entries[1] ? (middle(entries[1][1]) - middle(first)) * share : Infinity
  return Object.fromEntries(entries.map(([id, place]) => {
    const by = Math.round((middle(first) - middle(place)) * (1 - share))
    const w = Math.min(place.plate.w, Math.floor(gap) - HUDDLED_PLATE)
    return [id, { ...place, x: place.x + by, body: { ...place.body, x: place.body.x + by }, plate: { x: Math.max(4, Math.round(middle(place) + by - w / 2)), w } }]
  }))
}

const plateAt = (x: number, width: number, w: number) => ({ x: Math.round(Math.max(4, Math.min(width - w - 4, x - w / 2))), w })

// Never under a plate of the team or of another arm
const pastPlates = (others: Placement[], place: Placement): Placement =>
  ({ ...place, plate: { ...place.plate, x: Math.max(place.plate.x, ...others.map(({ plate }) => plate.x + plate.w + HUDDLED_PLATE)) } })

function placed(figure: Figure, unit: UnitView, [x, feet]: Point, scale: number, width: number, shape: Shape): Placement {
  const giant = figure.kind === 'giant' ? figure : null
  const plate = plateAt(x + (giant?.root ?? 0) * scale, width, PART_PLATE[shape])
  if (giant) {
    const [left, top, w, h] = giant.box
    return { x, feet, size: CELL * scale, scale, body: { x: x + left * scale, y: feet + top * scale, w: w * scale, h: h * scale }, plate }
  }
  const { left, top, right, bottom } = bodyOf(unit.sprite, 1)
  const half = ((right - left) * scale) / 2
  return {
    x: Math.round(x + (CELL / 2 - (left + right) / 2) * scale), feet: feet + (CELL - bottom) * scale, size: CELL * scale, scale, plate,
    body: { x: Math.round(x - half), y: feet - (bottom - top) * scale, w: half * 2, h: (bottom - top) * scale },
  }
}

// On the plate of whoever is held, or next to the team where there is no room
function besidePlate(team: Placement[], { plate, body }: Placement, shape: Shape): Placement['plate'] {
  if (shape === 'wide') return { ...plate, above: Math.round(body.y + body.h) }
  return { x: Math.max(...team.map((mate) => mate.plate.x + mate.plate.w)) + HUDDLED_PLATE, w: PART_PLATE[shape] }
}

// Where narrow stages keep the notice or the sign, as high as in bosshud.css
export const SLOT = 88
const PHASES: BossPhase[] = [1, 2, 3]
const HALF_EYE = 14

// Its highest eye above its feet, in the phases so far
function eyesOf(show: SleeperShow, battle: BattleView): number {
  const [giant] = show.figures
  const [lead] = foesOf(battle)
  if (!lead || giant?.kind !== 'giant') return show.stands.narrow.face
  const look = lookOf(battle, lead, false)
  const heights = PHASES.filter((phase) => phase <= look.phase).flatMap((phase) => {
    const { frames, baseline } = show.sheets[giant.sheet({ ...look, phase, asleep: false })]!
    return (giant.poses.idle?.steps ?? []).flatMap((step) => Object.entries(frames[step] ?? {}).filter(([spot]) => spot.startsWith('eye')).map(([, [, y]]) => baseline - y))
  })
  return heights.length ? Math.max(...heights) : show.stands.narrow.face
}

const headsOf = (places: Places) => Math.min(...Object.values(places).map(({ body }) => body.y))
// Behind the team, but never with its eyes behind the sign
function feetBehind({ stands: { narrow } }: SleeperShow, eyes: number, team: Places, scale: number) {
  return Math.round(Math.max(headsOf(team) + narrow.sink * scale, SLOT + (eyes + HALF_EYE) * scale))
}

// Largest size at which its face, and all it must show, is in sight
function teamOn(show: SleeperShow, eyes: number, units: UnitView[], width: number, height: number, density: number): Places {
  const steps = Math.max(1, Math.round(density))
  let scale = scaleFor(width, height, density)
  let places = stageLayout(width, height, units, density, scale)
  const isHidden = () => headsOf(places) < SLOT + 2 * HALF_EYE * scale || feetBehind(show, eyes, places, scale) < show.stands.narrow.face * scale || (show.stands.narrow.span ?? 0) * scale > width
  while (width < WIDE_FROM && scale > 1 && isHidden()) {
    scale -= 1 / steps
    places = stageLayout(width, height, units, density, scale)
  }
  return places
}

// Above the team on phones, beside it on wide screens
export function bossLayout(show: SleeperShow, battle: BattleView, width: number, height: number, density = 1): Places {
  const shape = shapeOf({ width, height })
  const wide = shape !== 'narrow'
  const eyes = eyesOf(show, battle)
  const team = teamOn(show, eyes, battle.units.filter(({ side }) => side === 0), shape === 'flat' ? WIDE_FROM : width, shape === 'flat' ? height + FLAT_PLATE : height, density)
  const { scale } = Object.values(team)[0]!
  const places = shape === 'narrow' ? team : huddled(team, HUDDLE[shape])
  const mates = Object.values(places)
  const { stands } = show
  const spot: Point = wide ? [Math.round(width * stands.wide.share), height - stands.wide.lift * scale] : [Math.round(width * stands.narrow.share), feetBehind(show, eyes, team, scale)]
  const arms: Placement[] = []
  for (const unit of foesOf(battle)) {
    const figure = figureOf(show, battle, unit)
    if (!figure) continue
    const at = figure.at(lookOf(battle, unit, wide))
    const friend = 'around' in at ? places[at.around]?.body : undefined
    const [dx, dy] = 'around' in at ? at.by ?? HOME : at
    const feet: Point = friend ? [friend.x + friend.w / 2 + dx * scale, friend.y + friend.h + dy * scale + (shape === 'flat' ? FLAT_DROP : 0)] : [spot[0] + dx * scale, spot[1] + dy * scale]
    const place = placed(figure, unit, [Math.round(feet[0]), Math.round(feet[1])], scale, width, shape)
    places[unit.id] = 'around' in at && friend ? { ...place, plate: besidePlate(mates, places[at.around]!, shape) } : wide && !unit.boss ? pastPlates([...mates, ...arms], place) : place
    if (!unit.boss) arms.push(places[unit.id]!)
  }
  return places
}
// Where the arena is anchored, whatever the lead does
export const spotOf = (show: SleeperShow, places: Places, battle: BattleView, wide: boolean, scale: number): Point => {
  const [lead] = foesOf(battle)
  const at = show.figures[0]!.at(lookOf(battle, lead!, wide))
  const [dx, dy] = 'around' in at ? HOME : at
  const { x, feet } = places[lead!.id]!
  return [x - dx * scale, feet - dy * scale]
}
