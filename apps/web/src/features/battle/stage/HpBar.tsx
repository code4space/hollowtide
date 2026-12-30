import type { ForecastView, UnitView } from '@hollowtide/contracts'
import { percentOf } from '../../../lib/game'

interface Props {
  unit: UnitView
  preview?: ForecastView
  // What foes have announced
  threat?: number
  // What would be left of that behind the chosen card
  sheltered?: number
}

// The blinking part is the forecast loss, the red stripes a threat, the blue ones what a Guard would keep
export function HpBar({ unit, preview, threat = 0, sheltered }: Props) {
  const share = percentOf(unit.hp, unit.maxHp)
  const left = percentOf(Math.max(0, unit.hp - (preview ? Math.max(0, preview.damage - unit.barrier) : threat)), unit.maxHp)
  const level = share <= 25 ? 'low' : share <= 50 ? 'mid' : 'high'
  const reach = (percent: number) => ({ transform: `scaleX(${percent / 100})` })
  return (
    <div className="hp" role="meter" aria-label={`${unit.name} HP`} aria-valuemin={0} aria-valuemax={unit.maxHp} aria-valuenow={unit.hp}>
      <span className="hp-chip" style={reach(share)} />
      {preview && <span className="hp-loss" style={reach(share)} />}
      {!preview && threat > 0 && <span className="hp-threat" style={{ clipPath: `inset(0 ${100 - share}% 0 0)` }} />}
      {!preview && sheltered !== undefined && <span className="hp-kept" style={{ clipPath: `inset(0 ${100 - percentOf(Math.max(0, unit.hp - sheltered), unit.maxHp)}% 0 0)` }} />}
      <span className="hp-fill" data-level={level} style={reach(left)} />
      <span className="hp-barrier" style={reach(percentOf(unit.barrier, unit.maxHp))} />
    </div>
  )
}
