import type { ForecastView, UnitView } from '@hollowtide/contracts'
import { iconOf } from '../../../../lib/art'
import { GuardPips } from '../../stage/GuardPips'
import { HpBar } from '../../stage/HpBar'
import { isRaised } from '../figure'

interface Props { unit: UnitView; preview?: ForecastView; aimed: boolean; onPress: () => void }

// On phones a plate at an arm would hide the boss
export function PartChip({ unit, preview, aimed, onPress }: Props) {
  const down = unit.hp <= 0
  return (
    <button type="button" className="part-chip" data-aimed={aimed} data-down={down} data-raised={isRaised(unit)} onClick={onPress} data-testid={`part-chip-${unit.id}`}>
      <img src={iconOf(unit.sprite)} alt="" width={48} height={48} />
      <span>
        <span className="part-chip-name"><span>{unit.name}</span>{!down && <GuardPips unit={unit} breaks={Boolean(preview?.breaks)} />}</span>
        {down ? <small>Down for now</small> : <HpBar unit={unit} preview={preview} />}
      </span>
    </button>
  )
}
