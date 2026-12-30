import type { BattleView, BossMark } from '@hollowtide/contracts'
import { sleeperIcon } from '../../../lib/art'
import type { Places } from '../stage/layout'
import { marksOn } from './marks'

interface Props { battle: BattleView; places: Places; draws?: readonly BossMark['icon'][] }

// Over whoever of the team is marked, unless the Sleeper has something better
export function MarkSigns({ battle, places, draws = [] }: Props) {
  const team = battle.units.filter(({ side, hp }) => side === 0 && hp > 0)
  return team.flatMap(({ id }) => marksOn(battle, id).filter(({ icon }) => !draws.includes(icon)).map(({ icon, text }, i) => {
    const { x, y, w } = places[id]!.body
    return <span key={`${id} ${icon}`} className="mark-sign" style={{ left: x + w / 2 + i * 40, top: y }}><img src={sleeperIcon(icon)} alt={text} width={48} height={48} /></span>
  }))
}
