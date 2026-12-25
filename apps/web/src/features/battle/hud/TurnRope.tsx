import type { BattleView, UnitView } from '@hollowtide/contracts'
import { iconOf } from '../../../lib/art'

const Bead = ({ unit, active }: { unit: UnitView; active: boolean }) => (
  <li className="bead" data-side={unit.side} data-boss={unit.boss} data-resting={unit.broken || unit.status?.kind === 'sleep'} aria-current={active ? 'true' : undefined} title={unit.name}>
    <img src={iconOf(unit.sprite)} alt={`${unit.side === 1 ? 'Enemy ' : ''}${unit.name}`} width={48} height={48} />
  </li>
)

// A knot parts this round from the next
export function TurnRope({ battle }: { battle: BattleView }) {
  const start = Math.max(0, battle.order.indexOf(battle.activeUnit ?? ''))
  const standing = (ids: string[]) => ids.map((id) => battle.units.find((unit) => unit.id === id)).filter((unit): unit is UnitView => Boolean(unit && unit.hp > 0))
  const [now, next] = [standing(battle.order.slice(start)), standing(battle.order.slice(0, start))]
  return (
    <ol className="turn-rope" aria-label="Turn order" data-guide="turn-order">
      {now.map((unit) => <Bead key={unit.id} unit={unit} active={unit.id === battle.activeUnit} />)}
      <li className="rope-knot" title={`Round ${battle.round + 1}`}>
        <span className="sr-only">Next round, </span>
        <b aria-hidden>{battle.round + 1}</b>
      </li>
      {next.map((unit) => <Bead key={unit.id} unit={unit} active={false} />)}
    </ol>
  )
}
