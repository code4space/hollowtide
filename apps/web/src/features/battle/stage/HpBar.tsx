import type { ForecastView, UnitView } from '@hollowtide/contracts'
import { percentOf } from '../../../lib/game'

// The blinking part is the forecast loss
export function HpBar({ unit, preview }: { unit: UnitView; preview?: ForecastView }) {
  const share = percentOf(unit.hp, unit.maxHp)
  const left = preview ? percentOf(unit.hp - Math.max(0, preview.damage - unit.barrier), unit.maxHp) : share
  const level = share <= 25 ? 'low' : share <= 50 ? 'mid' : 'high'
  const reach = (percent: number) => ({ transform: `scaleX(${percent / 100})` })
  return (
    <div className="hp" role="meter" aria-label={`${unit.name} HP`} aria-valuemin={0} aria-valuemax={unit.maxHp} aria-valuenow={unit.hp}>
      <span className="hp-chip" style={reach(share)} />
      {preview && <span className="hp-loss" style={reach(share)} />}
      <span className="hp-fill" data-level={level} style={reach(left)} />
      <span className="hp-barrier" style={reach(percentOf(unit.barrier, unit.maxHp))} />
    </div>
  )
}
