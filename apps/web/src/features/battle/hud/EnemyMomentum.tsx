import { percentOf } from '../../../lib/game'
import { ULTIMATE_COST } from '../commands'
import { Resolve } from '../deck/Resolve'

const MOST_RESOLVE = 5

interface Props {
  value: number
  // Only where a captain stands on the other side
  resolve: number | null
}

export function EnemyMomentum({ value, resolve }: Props) {
  return (
    <div className="foe-wave" data-full={value >= ULTIMATE_COST}>
      <span aria-hidden>{value >= ULTIMATE_COST ? 'Ultimate ready!' : 'Their Momentum'}</span>
      <div role="meter" aria-label="Enemy momentum" aria-valuemin={0} aria-valuemax={ULTIMATE_COST} aria-valuenow={value}>
        <i style={{ transform: `scaleX(${percentOf(value, ULTIMATE_COST) / 100})` }} />
      </div>
      {resolve !== null && <Resolve value={resolve} most={MOST_RESOLVE} rival />}
    </div>
  )
}
