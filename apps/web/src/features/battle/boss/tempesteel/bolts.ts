import type { BattleView, BossMark } from '@hollowtide/contracts'
import type { Frame } from '../../frame'
import { foesOf } from '../figure'

export const LIGHTNING = 'lightning'
const marksOf = ({ boss }: BattleView): BossMark[] => boss?.sleeper?.marks ?? []
const placesOf = (battle: BattleView) => marksOf(battle).flatMap(({ icon, place }) => (icon === 'bolt' && place !== undefined ? [place] : []))

export interface Bolt {
  place: number
  // Whoever has that turn
  unit: string
  // Whose turns come after it, up to the eel. One Guard each
  way: string[]
}

// Places it has already struck, for as long as nobody tells of new ones
export interface Spent { marks: BossMark[]; places: number[] }
export const NONE: Spent = { marks: [], places: [] }
export function spentAfter(spent: Spent, battle: BattleView, frame?: Frame): Spent {
  const marks = battle.boss?.sleeper?.marks ?? NONE.marks
  const known = spent.marks === marks ? spent : { marks, places: [] }
  const { action } = frame ?? {}
  if (action?.skillId !== LIGHTNING || action.phase === 'ready') return known
  const found = action.targets.includes(foesOf(battle)[0]?.id ?? '')
  const places = found ? placesOf(battle) : [battle.order.indexOf(action.targets[0] ?? '')]
  return places.every((place) => known.places.includes(place)) ? known : { marks, places: [...known.places, ...places] }
}

// Every bolt still to come, and how far it is from the eel
export function boltsOf(battle: BattleView, { places }: Spent = NONE): Bolt[] {
  const { order, activeUnit } = battle
  const now = Math.max(0, order.indexOf(activeUnit ?? ''))
  const own = order.indexOf(foesOf(battle)[0]?.id ?? '')
  return placesOf(battle).filter((place) => place >= now && place < order.length && !places.includes(place)).map((place) => ({ place, unit: order[place]!, way: order.slice(place + 1, own + 1) }))
}
