import type { UnitView } from '@hollowtide/contracts'
import { iconOf } from '../../../lib/art'
import type { Threat } from './intentTargets'

// Who aims at one of yours, and what is left of it
export function AimedBy({ unit, threat }: { unit: UnitView; threat: Threat }) {
  const { foes, damage, falls, danger } = threat
  const names = foes.map(({ name }) => name).join(', ')
  return (
    <span className="aimed-by" data-danger={danger} data-falls={falls || undefined} role="img" aria-label={`Targeted by ${names}${damage ? `, about ${damage} damage` : ''}${falls ? `, ${unit.name} would fall` : ''}`}>
      {foes.map(({ id, sprite }) => <img key={id} src={iconOf(sprite)} alt="" width={24} height={24} />)}
      {damage > 0 && <b>{falls ? 'Falls' : `-${damage}`}</b>}
    </span>
  )
}
