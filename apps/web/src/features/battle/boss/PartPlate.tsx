import type { BattleView, ForecastView, UnitView } from '@hollowtide/contracts'
import { GuardPips } from '../stage/GuardPips'
import { HpBar } from '../stage/HpBar'
import { marksOn } from './marks'
import { Intent } from '../stage/Intent'
import type { Placement } from '../stage/layout'

interface Props {
  battle: BattleView
  unit: UnitView
  place: Placement
  preview?: ForecastView
  aimed: boolean
  looked: boolean
  onClick: () => void
}

// A felled arm says when it returns
export const FelledPlate = ({ unit: { name, backIn }, place: { plate } }: Pick<Props, 'unit' | 'place'>) => (
  <div className="plate part-plate felled-plate" data-side={1} style={{ left: plate.x + plate.w / 2 }}>
    <p className="plate-body"><span>{name}</span><span>back in <b>{backIn}</b></span></p>
  </div>
)

// Smaller than others, so eyes stay on the boss
export function PartPlate({ battle, unit, place: { plate }, preview, aimed, looked, onClick }: Props) {
  return (
    <div className="plate part-plate" data-side={1} data-aimed={aimed} data-looked={looked} style={{ left: plate.x, width: plate.w, ...(plate.above !== undefined && { top: plate.above, bottom: 'auto', translate: '0 -100%' }) }} onClick={onClick}>
      <Intent battle={battle} unit={unit} />
      <div className="plate-body">
        <p className="plate-name"><span className="plate-title">{unit.name}</span><GuardPips unit={unit} breaks={Boolean(preview?.breaks)} /></p>
        <HpBar unit={unit} preview={preview} />
        {marksOn(battle, unit.id).map(({ icon, text }) => <p key={icon} className="part-word">{text}</p>)}
      </div>
    </div>
  )
}
