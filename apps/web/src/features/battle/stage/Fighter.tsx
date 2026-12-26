import type { BattleView, ForecastView, UnitView } from '@hollowtide/contracts'
import type { Frame } from '../frame'
import { Actor } from './Actor'
import { conditionOf } from './condition'
import type { Placement } from './layout'
import { Plate } from './Plate'
import type { Staging } from './staging'
import { UnitButton, type Mark } from './UnitButton'

interface Props {
  battle: BattleView
  unit: UnitView
  frame?: Frame
  place: Placement
  staging: Staging
  fieldHeight: number
  preview?: ForecastView
  mark: Mark
  friendly: boolean
  looked: boolean
  lit: boolean
  missing: boolean
  onPress: () => void
  onHold: () => void
  onPoint: (by: 'focus' | 'hover') => void
  onLeave: () => void
}

const outlookOf = (row: ForecastView | undefined) =>
  row ? `, ${row.damage} damage${row.effect === 'weak' ? ', weak' : row.effect === 'resist' ? ', resists' : ''}${row.breaks ? ', breaks guard' : ''}${row.fells ? ', fells' : ''}${row.holds ? ', cannot fall yet' : ''}` : ''

// One creature with its plate and its button
export function Fighter({ battle, unit, frame, place, staging, fieldHeight, preview, mark, friendly, looked, lit, missing, onPress, onHold, onPoint, onLeave }: Props) {
  const active = unit.id === battle.activeUnit
  const { body } = place
  return (
    <li className="unit" data-testid={`unit-${unit.id}`} data-active={active} data-fainted={unit.hp <= 0} data-side={unit.side} aria-current={active ? 'true' : undefined}>
      <Actor unit={unit} place={place} staging={staging} index={battle.units.indexOf(unit)} active={active} lit={lit} missing={missing} cracked={frame?.crack === unit.id} condition={conditionOf(battle, unit, staging.pose, frame?.fall?.unit)} />
      <Plate battle={battle} unit={unit} place={place} fieldHeight={fieldHeight} preview={preview} aimed={mark === 'main'} looked={looked} playing={Boolean(frame)} onClick={onPress} />
      {unit.hp > 0 && (
        <UnitButton
          unit={unit}
          place={place}
          mark={mark}
          looked={looked}
          friendly={friendly}
          outlook={outlookOf(preview)}
          onPress={onPress}
          onHold={onHold}
          onPoint={onPoint}
          onLeave={onLeave}
        />
      )}
      {frame?.tag?.unit === unit.id && (
        <p className="trait-tag" style={{ left: body.x + body.w / 2 + staging.dx, top: body.y + body.h * 0.3 + staging.dy }} aria-hidden>{frame.tag.text}</p>
      )}
    </li>
  )
}
