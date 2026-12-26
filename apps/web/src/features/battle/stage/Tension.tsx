import type { BattleView } from '@hollowtide/contracts'
import { isLow } from './low'

// The edges close in while one of yours can hardly stand
export function Tension({ battle }: { battle: BattleView }) {
  const low = battle.winner === null && battle.units.some((unit) => unit.side === 0 && isLow(unit))
  return low ? <div className="tension" aria-hidden /> : null
}
