import type { BattleView, BossMark } from '@hollowtide/contracts'
import type { Frame, SoundCue } from '../../frame'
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

// Going down in this very frame, all of them when they find the eel
function strikingNow({ order, units }: BattleView, frame?: Frame): (place: number) => boolean {
  const { action } = frame ?? {}
  if (action?.skillId !== LIGHTNING || action.phase === 'ready') return () => false
  const [target] = action.targets
  return units.find(({ id }) => id === target)?.side === 1 ? () => true : (place) => order[place] === target
}

// Every bolt still to come, and how far it is from the eel
export function boltsOf(battle: BattleView, frame?: Frame): Bolt[] {
  const { order, activeUnit } = battle
  const now = Math.max(0, order.indexOf(activeUnit ?? ''))
  const own = order.indexOf(foesOf(battle)[0]?.id ?? '')
  const strikes = strikingNow(battle, frame)
  return placesOf(battle).filter((place) => place >= now && place < order.length && !strikes(place)).map((place) => ({ place, unit: order[place]!, way: order.slice(place + 1, own + 1) }))
}

// Calls when lightning gathers, and hisses when somebody moves it on
export function hears(before: BattleView, after: BattleView): SoundCue[] {
  const [had, has] = [placesOf(before), placesOf(after)]
  if (!has.length || has.length < had.length || String(had) === String(has)) return []
  return [{ name: had.length ? 'tempestMoves' : 'tempestCalls' }]
}
