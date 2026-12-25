import type { Charm, EncounterView } from '@hollowtide/contracts'
import { formatChance, RESOURCE_NAMES } from '../../lib/game'
import { mannerFor, type Manner } from './scene/cues'

const JOKES: Record<Manner, (name: string) => string> = {
  kick: (name) => `${name} kicked the charm into the pool. It looks proud.`,
  sneeze: (name) => `${name} sneezed. The charm is gone, ${name} is not.`,
  bite: (name) => `${name} took a bite of the charm. It was not food.`,
}

interface Props {
  before: EncounterView
  // The same guest with the new chances from the server
  now: EncounterView | null
  charm: Charm
}

export function Refusal({ before, now, charm }: Props) {
  const joke = JOKES[mannerFor(before.id, before.failedThrows)](before.species.name)
  const [from, to] = [before.chances[charm], now?.chances[charm]]
  return (
    <div className="pixel night refusal rise" role="status" data-testid="throw-result">
      <p>{joke}</p>
      {to !== undefined && to > from && (
        <p className="refusal-gain">
          It broke free, but knows you better now. {RESOURCE_NAMES[charm]}: {formatChance(from)} to <strong>{formatChance(to)}</strong>
        </p>
      )}
      {(to === undefined || to <= from) && <p className="refusal-gain">It broke free. It is not going anywhere.</p>}
    </div>
  )
}
