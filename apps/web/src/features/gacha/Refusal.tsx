import type { Charm, EncounterView } from '@hollowtide/contracts'
import { formatChance, RESOURCE_NAMES } from '../../lib/game'
import { mannerFor, type Manner } from './scene/manners'

const JOKES: Record<Manner, (name: string) => string> = {
  kick: (name) => `${name} kicked the charm into the pool. It looks proud.`,
  sneeze: (name) => `${name} sneezed. The charm is gone, ${name} is not.`,
  bite: (name) => `${name} took a bite of the charm. It was not food.`,
}

interface Props {
  before: EncounterView
  // The same guest with the new chances from the server
  now: EncounterView
  charm: Charm
}

export function Refusal({ before, now, charm }: Props) {
  const [from, to] = [before.chances[charm], now.chances[charm]]
  return (
    <div className="refusal rise" role="status" data-testid="throw-result" data-caught={false}>
      <p>{JOKES[mannerFor(before.id, before.failedThrows)](before.species.name)}</p>
      <p className="refusal-gain">
        {to > from
          ? <><span className="refusal-why">It knows you better now. </span>{RESOURCE_NAMES[charm]}: {formatChance(from)} to <strong>{formatChance(to)}</strong></>
          : 'It is not going anywhere.'}
      </p>
    </div>
  )
}
