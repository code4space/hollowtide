import type { Charm, EncounterView } from '@hollowtide/contracts'
import { formatChance, RESOURCE_NAMES } from '../../lib/game'
import { mannerFor, type Manner } from './scene/manners'
import type { Heard } from './show/Director'
import { triesLeft } from './words'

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
  result: Heard
}

export function Refusal({ before, now, charm, result: { chance } }: Props) {
  const [from, to] = [before.chances[charm], now.chances[charm]]
  return (
    <div className="refusal rise" role="status" data-testid="throw-result" data-caught={false}>
      <p>{JOKES[mannerFor(before.id, before.refusals)](before.species.name)}{chance !== null && <span className="refusal-why"> You were at {formatChance(chance)}.</span>}</p>
      <p className="refusal-gain">
        <span className="refusal-why">It stays, and trusts you more. </span>
        {to.best > from.best
          ? <>{RESOURCE_NAMES[charm]}: up to {formatChance(from.best)}, now <strong>{formatChance(to.best)}</strong></>
          : <>{triesLeft(now)}</>}
      </p>
    </div>
  )
}
