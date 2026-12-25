import type { EncounterView } from '@hollowtide/contracts'
import { resourceIcon } from '../../../lib/art'
import { RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'

interface Props {
  guest: EncounterView
  // The touches are known, only the answer is missing
  unheard: boolean
  lead: string | null
  onGoOn: () => void
  onAsk: () => void
  // Only for kinds the lead can speak to
  onEntrust: (() => void) | null
}

// Somebody left in the middle of an approach, and nothing is lost
export function BaitOut({ guest: { species: { name }, approach }, unheard, lead, onGoOn, onAsk, onEntrust }: Props) {
  const charm = approach!.charm
  return (
    <div className="bait-out rise" data-testid="bait-out">
      <img src={resourceIcon(charm)} alt="" width={64} height={64} draggable={false} />
      <p>
        <strong>{unheard ? `${name} has made up its mind` : `Your ${RESOURCE_NAMES[charm]} is still out`}</strong>
        {unheard ? 'The answer got lost on the way. Nothing is spent twice.' : `${name} is waiting beside it. The rings begin from the start.`}
      </p>
      {unheard
        ? <Button weight="primary" onClick={onAsk} data-focus-first data-testid="ask-again">Hear its answer</Button>
        : <Button weight="primary" onClick={onGoOn} data-focus-first data-testid="go-on">Go on</Button>}
      {!unheard && onEntrust && <Button onClick={onEntrust} hint="f" data-testid="entrust">Let {lead} do it</Button>}
    </div>
  )
}
