import type { CreatureView } from '@hollowtide/contracts'
import { resourceIcon, rungIcon } from '../../../../lib/art'
import { Button } from '../../../../ui/Button'
import { Icon } from '../../../../ui/Icon'

interface Props { creature: CreatureView; shards: number | undefined; onOpen: () => void }

// One line on the plate, the rest stands on a sheet
export const StarUp = ({ creature: { starNext: next, maxStar }, shards, onOpen }: Props) => (
  <div className="roost-star-up">
    <Button tone="dark" onClick={onOpen} data-testid="open-star">
      {next ? <>Next star<span className="roost-price"><Icon src={resourceIcon('shard')} /> {next.shards}</span></> : <><Icon src={rungIcon('radiant')} />Its stars</>}
    </Button>
    <p>{next ? shards !== undefined && `You have ${shards} shards` : `All ${maxStar} stars are lit.`}</p>
  </div>
)
