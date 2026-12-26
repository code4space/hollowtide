import type { BattleView, UnitView } from '@hollowtide/contracts'
import type { Aiming } from '../../stage/Stage'
import { foesOf } from '../figure'
import { marksOn } from '../marks'
import { BossBar, BossNotice } from './BossBar'
import { PartChip } from './PartChip'
import { TellSign } from './TellSign'
import './bosshud.css'
import './flat.css'

interface Props {
  battle: BattleView
  aiming: Aiming
  onOpen: () => void
  onPress: (unit: UnitView) => void
}

// Everything there is to read about a Sleeper, in place of the strip of a Warden
export function BossHud({ battle, aiming, onOpen, onPress }: Props) {
  const [lead, ...parts] = foesOf(battle)
  if (!lead || !battle.boss) return null
  const inSight = parts.filter(({ away }) => !away)
  return (
    <div className="boss-hud" data-phase={battle.boss.phase}>
      <BossBar boss={battle.boss} lead={lead} preview={aiming.forecast.get(lead.id)} onOpen={onOpen} />
      {inSight.length > 0 && (
        <div className="part-chips">
          {inSight.map((unit) => <PartChip key={unit.id} unit={unit} marks={marksOn(battle, unit.id)} preview={aiming.forecast.get(unit.id)} aimed={aiming.main === unit.id} onPress={() => onPress(unit)} />)}
        </div>
      )}
      <BossNotice battle={battle} boss={battle.boss} lead={lead} />
      <TellSign battle={battle} onOpen={onOpen} />
    </div>
  )
}
