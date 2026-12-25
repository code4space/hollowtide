import { percentOf } from '../../../lib/game'
import { FINISHER_COST } from '../commands'

export function EnemyMomentum({ value }: { value: number }) {
  return (
    <div className="foe-wave" data-full={value >= FINISHER_COST}>
      <span aria-hidden>{value >= FINISHER_COST ? 'Finisher ready!' : 'Their Momentum'}</span>
      <div role="meter" aria-label="Enemy momentum" aria-valuemin={0} aria-valuemax={FINISHER_COST} aria-valuenow={value}>
        <i style={{ transform: `scaleX(${percentOf(value, FINISHER_COST) / 100})` }} />
      </div>
    </div>
  )
}
