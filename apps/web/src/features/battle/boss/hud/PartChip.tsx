import type { BossMark, ForecastView, UnitView } from '@hollowtide/contracts'
import { iconOf, sleeperIcon, uiIcon } from '../../../../lib/art'
import { GuardPips } from '../../stage/GuardPips'
import { HpBar } from '../../stage/HpBar'
import { isRaised } from '../figure'

interface Props { unit: UnitView; marks: BossMark[]; preview?: ForecastView; aimed: boolean; onPress: () => void }

const Away = ({ backIn }: Pick<UnitView, 'backIn'>) => (
  <small className="part-back">
    {backIn ? <><img src={uiIcon('clock')} alt="" width={24} height={24} /><span>back in </span><b>{backIn}</b></> : 'Down for now'}
  </small>
)

// On phones a plate at an arm would hide the boss
export function PartChip({ unit, marks, preview, aimed, onPress }: Props) {
  const down = unit.hp <= 0
  return (
    <button type="button" className="part-chip" data-aimed={aimed} data-down={down} data-raised={isRaised(unit)} onClick={onPress} data-testid={`part-chip-${unit.id}`}>
      <img src={iconOf(unit.sprite)} alt="" width={48} height={48} />
      <span>
        <span className="part-chip-name">
          <span>{unit.name}</span>
          {marks.map(({ icon, text }) => <img key={icon} src={sleeperIcon(icon)} alt={text} title={text} width={24} height={24} />)}
          {!down && <GuardPips unit={unit} breaks={Boolean(preview?.breaks)} />}
        </span>
        {down ? <Away backIn={unit.backIn} /> : <HpBar unit={unit} preview={preview} />}
      </span>
    </button>
  )
}
