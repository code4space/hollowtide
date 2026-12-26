import type { BattleView } from '@hollowtide/contracts'
import { foesOf } from '../figure'

// From here on no plan makes up for it
const FAR = 6

// How far the team stood below it, null where that was not the reason
export function levelsBelow({ units, winner }: Pick<BattleView, 'units' | 'winner'>): number | null {
  const [lead] = foesOf({ units })
  const team = units.filter(({ side }) => side === 0)
  if (winner !== 1 || !lead || !team.length) return null
  const gap = lead.level - team.reduce((sum, { level }) => sum + level, 0) / team.length
  return gap >= FAR ? Math.round(gap) : null
}
