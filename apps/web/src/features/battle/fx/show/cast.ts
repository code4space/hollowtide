import type { BattleView, UnitView } from '@hollowtide/contracts'
import type { Landing } from '../../landings'
import type { Dress, Sheets } from '../../../../life/sheets'
import type { Places } from '../../stage/layout'
import type { Point } from '../elements'

// One creature on the stage, in creature pixels
export interface Body extends Point {
  id: string
  side: 0 | 1
  feet: number
  top: number
  w: number
  h: number
  sprite: string
  look: Dress | null
}

export interface Blow { at: number; body: Body }
export interface Cast {
  me: Body
  // Whoever it is aimed at, or the caster
  target: Body
  // Still standing, from the caster's point of view
  foes: Body[]
  team: Body[]
  // Own side, out of the fight
  fallen?: Body[]
  foeMid: Body
  teamMid: Body
  // 1 when the foes stand to the right
  ahead: 1 | -1
  // Foes above on a narrow stage, beside on a wide one
  wide: boolean
  width: number
  height: number
  sheetOf: (body: Pick<Body, 'sprite' | 'look'>) => Sheets | undefined
  // Whom the numbers will show as struck, and when
  blows?: Blow[]
  // Stars, clover, notes or Momentum the caster holds
  held?: number
}

export function bodyOn(unit: UnitView, places: Places, scale: number): Body {
  const { body } = places[unit.id]!
  const [w, h] = [body.w / scale, body.h / scale]
  const [x, top] = [body.x / scale + w / 2, body.y / scale]
  return { id: unit.id, side: unit.side, sprite: unit.sprite, look: unit.look, x, y: top + h * 0.52, top, feet: top + h, w, h }
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
function middleOf(bodies: Body[]): Body {
  const [first] = bodies
  const [left, right] = [Math.min(...bodies.map(({ x, w }) => x - w / 2)), Math.max(...bodies.map(({ x, w }) => x + w / 2))]
  const [top, feet] = [Math.min(...bodies.map((body) => body.top)), mean(bodies.map((body) => body.feet))]
  return { ...first!, id: 'middle', x: (left + right) / 2, y: mean(bodies.map(({ y }) => y)), top, feet, w: right - left, h: feet - top }
}

interface Room { places: Places; scale: number; width: number; height: number; wide: boolean; sheetOf: Cast['sheetOf']; landings?: Landing[] }

export function castOf({ units }: Pick<BattleView, 'units'>, caster: string, target: string | undefined, { places, scale, width, height, wide, sheetOf, landings = [] }: Room): Cast | null {
  const actor = units.find(({ id }) => id === caster)
  if (!actor) return null
  const standing = (side: number) => {
    const all = units.filter((unit) => unit.side === side)
    const up = all.filter(({ hp }) => hp > 0)
    return (up.length ? up : all).map((unit) => bodyOn(unit, places, scale))
  }
  const [team, foes] = [standing(actor.side), standing(1 - actor.side)]
  const fallen = units.filter(({ side, hp }) => side === actor.side && hp <= 0).map((unit) => bodyOn(unit, places, scale))
  const me = bodyOn(actor, places, scale)
  const aimed = units.find(({ id }) => id === target)
  const blows = landings.flatMap(({ unit, at }) => units.filter(({ id }) => id === unit).map((struck) => ({ at, body: bodyOn(struck, places, scale) })))
  return {
    me, team, foes, fallen, target: aimed ? bodyOn(aimed, places, scale) : me, teamMid: middleOf(team), foeMid: middleOf(foes),
    ahead: actor.side === 0 ? 1 : -1, wide, width: width / scale, height: height / scale, sheetOf,
    blows, held: Math.max(0, ...actor.conditions.map(({ stock = 0 }) => stock)),
  }
}
