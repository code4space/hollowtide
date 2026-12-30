import type { CreatureView, RankUpView } from '@hollowtide/contracts'
import { Familiar } from '../../../../life/Familiar'
import { Medal } from '../../../../ui/Medal'
import { GrowthRows } from './GrowthRows'
import { rowsOf } from './ranks'
import { Sparks } from './Sparks'
import { useMoment } from './useMoment'
import './strike.css'

const STRIKE_MS = 1400

interface Props { creature: CreatureView; raised: RankUpView; onEnd: () => void }

// The new rank is struck like a coin. The line of news says it to everybody else
export function Strike({ creature: { id, species, bond }, raised, onEnd }: Props) {
  useMoment(STRIKE_MS, onEnd)
  return (
    <div className="roost-strike" aria-hidden data-testid="strike">
      <div className="roost-strike-head">
        <span className="roost-strike-coin"><Medal kind="star" value={raised.rank} size="big" /><Sparks /></span>
        <strong>Rank {raised.rank}</strong>
        <Familiar form={species.sprite} seed={id} nature={bond.nature} look={bond.look} react={{ kind: 'levelUp', key: raised.rank }} signs={false} />
      </div>
      <GrowthRows rows={rowsOf(raised)} label="What grew" rolls />
    </div>
  )
}
