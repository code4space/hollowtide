import type { BattleView, UnitView } from '@hollowtide/contracts'
import { bodyOf, CELL, scaleFor, stageLayout, WIDE_FROM, type Placement, type Places } from '../stage/layout'
import { figureOf, foesOf, lookOf } from './figure'
import type { Figure, Point, SleeperShow } from './types'

// The team moves closer together, so arms have room
const HUDDLE = 0.8
const HUDDLED_PLATE = 5
const PART_PLATE = { wide: 176, narrow: 0 }

function huddled(places: Places): Places {
  const entries = Object.entries(places).sort(([, a], [, b]) => a.body.x - b.body.x)
  const first = entries[0]?.[1]
  if (!first) return places
  const middle = ({ body }: Placement) => body.x + body.w / 2
  const gap = entries[1] ? (middle(entries[1][1]) - middle(first)) * HUDDLE : Infinity
  return Object.fromEntries(entries.map(([id, place]) => {
    const by = Math.round((middle(first) - middle(place)) * (1 - HUDDLE))
    const w = Math.min(place.plate.w, Math.floor(gap) - HUDDLED_PLATE)
    return [id, { ...place, x: place.x + by, body: { ...place.body, x: place.body.x + by }, plate: { x: Math.max(4, Math.round(middle(place) + by - w / 2)), w } }]
  }))
}

const plateAt = (x: number, width: number, w: number) => ({ x: Math.round(Math.max(4, Math.min(width - w - 4, x - w / 2))), w })

function placed(figure: Figure, unit: UnitView, [x, feet]: Point, scale: number, width: number): Placement {
  const giant = figure.kind === 'giant' ? figure : null
  const plate = plateAt(x + (giant?.root ?? 0) * scale, width, width >= WIDE_FROM ? PART_PLATE.wide : PART_PLATE.narrow)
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

const headsOf = (places: Places) => Math.min(...Object.values(places).map(({ body }) => body.y))
// Largest size at which its face is still in sight
function teamOn({ stands: { narrow } }: SleeperShow, units: UnitView[], width: number, height: number, density: number): Places {
  const steps = Math.max(1, Math.round(density))
  let scale = scaleFor(width, height, density)
  let places = stageLayout(width, height, units, density, scale)
  while (width < WIDE_FROM && scale > 1 && headsOf(places) < (narrow.face - narrow.sink) * scale) {
    scale -= 1 / steps
    places = stageLayout(width, height, units, density, scale)
  }
  return places
}

// Above the team on phones, beside it on wide screens
export function bossLayout(show: SleeperShow, battle: BattleView, width: number, height: number, density = 1): Places {
  const wide = width >= WIDE_FROM
  const team = teamOn(show, battle.units.filter(({ side }) => side === 0), width, height, density)
  const { scale } = Object.values(team)[0]!
  const places = wide ? huddled(team) : team
  const { stands } = show
  const spot: Point = wide ? [Math.round(width * stands.wide.share), height - stands.wide.lift * scale] : [Math.round(width * stands.narrow.share), Math.round(headsOf(team) + stands.narrow.sink * scale)]
  for (const unit of foesOf(battle)) {
    const figure = figureOf(show, battle, unit)
    if (!figure) continue
    const [dx, dy] = figure.at(lookOf(battle, unit, wide))
    places[unit.id] = placed(figure, unit, [Math.round(spot[0] + dx * scale), Math.round(spot[1] + dy * scale)], scale, width)
  }
  return places
}
// Where the arena is anchored, whatever the lead does
export const spotOf = (show: SleeperShow, places: Places, battle: BattleView, wide: boolean, scale: number): Point => {
  const [lead] = foesOf(battle)
  const [dx, dy] = show.figures[0]!.at(lookOf(battle, lead!, wide))
  const { x, feet } = places[lead!.id]!
  return [x - dx * scale, feet - dy * scale]
}
