import type { BattleView } from '@hollowtide/contracts'
import { foesOf } from '../figure'

const inRounds = (round: number) => `${round} ${round === 1 ? 'round' : 'rounds'}`

// How far it went, in one line
export function sleeperOutcome({ units, round, winner, boss }: BattleView): string {
  const lead = foesOf({ units })[0]!
  if (winner === 0) return `${lead.name} sleeps again, after ${inRounds(round)}`
  const left = Math.max(1, Math.ceil((100 * lead.hp) / lead.maxHp))
  const state = left > 99 ? 'hardly noticed' : `had ${left}% left`
  return `${boss!.sleeper!.phaseName}, ${inRounds(round)}. ${lead.name} ${state}`
}
