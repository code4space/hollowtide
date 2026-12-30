import type { BattleView, UnitView } from '@hollowtide/contracts'
import type { ActName } from '../../../life/acts'
import type { Reaction } from '../../../life/reactions'
import { STAGED, type StagedPose } from '../../../life/staged'
import type { Scene } from '../../../life/temper'

const [TIRED, NEEDS_HELP] = [0.3, 0.35]
const below = ({ hp, maxHp }: UnitView, share: number) => hp > 0 && hp < maxHp * share

export interface Condition { scene: Scene; hold: ActName | null; react: Reaction | null; fallen?: string }

// What a fighter shows between two blows, and once it is over
export function conditionOf({ units, winner }: Pick<BattleView, 'units' | 'winner'>, unit: UnitView, pose: StagedPose, fallen?: string): Condition {
  const hold = pose === 'idle' && unit.status?.kind === 'sleep' ? 'slumber' : STAGED[pose]
  if (winner !== null && unit.hp > 0) {
    const won = winner === unit.side
    return { scene: { place: 'result', outcome: won ? 'won' : 'lost' }, hold, react: pose !== 'idle' ? null : won ? 'win' : 'lose' }
  }
  const friendLow = units.some((other) => other.id !== unit.id && other.side === unit.side && below(other, NEEDS_HELP))
  const scene: Scene = { place: 'battle', tired: below(unit, TIRED), friendLow }
  const lost = units.find(({ id }) => id === fallen)
  // Nobody watches this unmoved
  if (lost && lost.id !== unit.id && unit.hp > 0) return { scene, hold, react: lost.side === unit.side ? 'friendFell' : 'foeFell', fallen }
  return { scene, hold, react: null }
}
