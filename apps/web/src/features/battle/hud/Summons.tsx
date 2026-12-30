import type { BattleView, SummonView } from '@hollowtide/contracts'
import { summonIcon } from '../../../lib/art'
import { Tooltip } from '../../../ui/Tooltip'
import './summons.css'

const roundsLeft = (rounds: number) => (rounds === 1 ? 'last round' : `${rounds} rounds left`)

function Helper({ summon: { kind, name, description, owner, rounds }, battle }: { summon: SummonView; battle: BattleView }) {
  const caller = battle.units.find(({ id }) => id === owner)?.name
  return (
    <li>
      <Tooltip tip={<><b>{name}</b><br />{description}<br />{caller && `Called by ${caller}, `}{roundsLeft(rounds)}.</>}>
        <button type="button" className="helper" data-last={rounds === 1} aria-label={`${name}, ${roundsLeft(rounds)}`} data-testid={`summon-${kind}`}>
          <img src={summonIcon(kind)} alt="" width={24} height={24} draggable={false} />
          <b>{rounds}</b>
        </button>
      </Tooltip>
    </li>
  )
}

// Who else stands on this side for a while
export function Summons({ battle, side }: { battle: BattleView; side: 0 | 1 }) {
  const helpers = battle.summons.filter((summon) => summon.side === side)
  if (!helpers.length) return null
  return (
    <ul className="helpers" data-side={side} aria-label={side === 0 ? 'Your helpers' : 'Their helpers'}>
      {helpers.map((summon) => <Helper key={summon.id} summon={summon} battle={battle} />)}
    </ul>
  )
}
