import type { SpeciesView, Stats } from '@hollowtide/contracts'
import { useBack } from '../../../input'
import { Button } from '../../../ui/Button'
import { ErrorAlert } from '../../../ui/states'
import { FriendPage } from '../../starter/FriendPage'
import '../../starter/starter.css'

const bestOf = (options: readonly SpeciesView[]): Stats => {
  const highest = (stat: keyof Stats) => Math.max(...options.map(({ base }) => base[stat]))
  return { hp: highest('hp'), atk: highest('atk'), def: highest('def'), spd: highest('spd') }
}

interface Props { species: SpeciesView; options: readonly SpeciesView[]; manner: string; waiting: boolean; error: unknown; onChoose: () => void; onClose: () => void }

// Who it is, and whether you two belong together
export function StrangerCard({ species, options, manner, waiting, error, onChoose, onClose }: Props) {
  useBack(onClose)
  return (
    <section className="pixel cove-stranger" aria-label={species.name} data-guide="cove-stranger" data-testid="cove-stranger">
      <p className="cove-manner">{manner}</p>
      <FriendPage species={species} best={bestOf(options)} />
      <ErrorAlert error={error} />
      <div className="cove-choice">
        <Button weight="quiet" onClick={onClose} data-testid="cove-stranger-close">Not yet</Button>
        <Button weight="primary" disabled={waiting} autoFocus onClick={onChoose} data-guide="cove-choose" data-testid="cove-choose">
          {waiting ? 'Please wait...' : `Choose ${species.name}`}
        </Button>
      </div>
    </section>
  )
}
