import type { EncounterView, Resource } from '@hollowtide/contracts'
import { portraitOf, resourceIcon } from '../../../lib/art'
import { formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import type { Heard } from '../show/Director'
import { partedWords } from '../words'

interface Props { guest: EncounterView; result: Heard; more: boolean; onNext: () => void }

// It is gone, and that is not the end of it
export function Escaped({ guest: { species: { name, sprite }, nature }, result: { chance, consolation }, more, onNext }: Props) {
  const comfort = Object.entries(consolation) as [Resource, number][]
  return (
    <div className="pixel joined escaped rise" role="status" data-testid="throw-result" data-caught={false} data-escaped>
      <img src={portraitOf(sprite)} alt="" width={96} height={96} draggable={false} />
      <div className="joined-words">
        <h2>{name} got away</h2>
        <p>{partedWords(nature, name)}{chance !== null && ` It would have stayed ${formatChance(chance)} of the time.`}</p>
        <p className="escaped-trail"><i className="paw" aria-hidden /><span><strong>You will meet again.</strong> Its trail is yours now, and next time it trusts you from the start.</span></p>
        {comfort.length > 0 && (
          <p className="escaped-comfort">
            {comfort.map(([resource, count]) => <span key={resource}><Icon src={resourceIcon(resource)} />{count} {RESOURCE_NAMES[resource]}</span>)}
            <span>for the walk home</span>
          </p>
        )}
      </div>
      {more && <Button weight="primary" onClick={onNext} data-focus-first data-testid="next-guest">Next guest</Button>}
    </div>
  )
}
