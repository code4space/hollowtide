import { percentOf } from '../../../lib/game'
import { ULTIMATE_COST } from '../commands'

export function EnemyMomentum({ value }: { value: number }) {
  return (
    <div className="foe-wave" data-full={value >= ULTIMATE_COST}>
      <span aria-hidden>{value >= ULTIMATE_COST ? 'Ultimate ready!' : 'Their Momentum'}</span>
      <div role="meter" aria-label="Enemy momentum" aria-valuemin={0} aria-valuemax={ULTIMATE_COST} aria-valuenow={value}>
        <i style={{ transform: `scaleX(${percentOf(value, ULTIMATE_COST) / 100})` }} />
      </div>
    </div>
  )
}
