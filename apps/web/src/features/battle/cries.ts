import type { BattleView } from '@hollowtide/contracts'
import type { Voice } from '../../life/calls'
import { foesOf } from './boss/figure'
import type { Frame } from './frame'

// Yours call from the left, theirs from the right
const PAN = 0.35

function cryOf({ units }: Pick<BattleView, 'units'>, id: string, call: Voice['call']): Voice[] {
  const unit = units.find((one) => one.id === id)
  return unit ? [{ form: unit.sprite, call, pan: unit.side === 0 ? -PAN : PAN, own: unit.look?.voice ?? false }] : []
}

// Who calls out in this beat
export function criesOf({ battle, action, hurt, fall, boss }: Pick<Frame, 'battle' | 'action' | 'hurt' | 'fall' | 'boss'>): Voice[] {
  const acts = action?.phase === 'ready' && action.style !== 'guard'
  const lead = boss?.cry && foesOf(battle)[0]
  return [
    ...(lead ? cryOf(battle, lead.id, boss.cry!) : []),
    ...(acts ? cryOf(battle, action.unit, action.style === 'melee' && !action.signature ? 'attack' : 'skill') : []),
    ...(hurt ? cryOf(battle, hurt, 'hurt') : []),
    ...(fall ? cryOf(battle, fall.unit, 'faint') : []),
  ]
}
