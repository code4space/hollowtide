import type { ThreatView, UnitView } from '@hollowtide/contracts'
import { conditionIcon, iconOf } from '../../../lib/art'
import type { Threat } from './intentTargets'

const wordsFor = ({ damage, falls }: Pick<ThreatView, 'damage' | 'falls'>) => (falls ? 'Falls' : damage > 0 ? `-${damage}` : '0')

// Who aims at one of yours, and what is left of it
export function AimedBy({ unit, threat, shelter }: { unit: UnitView; threat: Threat; shelter?: ThreatView }) {
  const { foes, danger } = threat
  const { damage, falls } = shelter ?? threat
  const names = foes.map(({ name }) => name).join(', ')
  const words = [`Targeted by ${names}`, shelter && 'with this move', (damage > 0 || shelter) && `about ${damage} damage`, falls && `${unit.name} would fall`]
  return (
    <span className="aimed-by" data-danger={danger} data-falls={falls || undefined} data-sheltered={Boolean(shelter) || undefined} role="img" aria-label={words.filter(Boolean).join(', ')}>
      {foes.map(({ id, sprite }) => <img key={id} src={iconOf(sprite)} alt="" width={24} height={24} />)}
      {shelter && <img className="aimed-shield" src={conditionIcon('guarded')} alt="" width={16} height={16} />}
      {(damage > 0 || shelter) && <b>{wordsFor({ damage, falls })}</b>}
    </span>
  )
}
