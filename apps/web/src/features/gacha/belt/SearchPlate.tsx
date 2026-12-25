import { resourceIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { countOf } from '../words'

interface Props {
  party: boolean
  price: number
  draws: number
  // Two small ones share a corner while somebody waits
  small?: boolean
  onPress: () => void
}

// A window into the reeds. Whoever sits there looks back
export function SearchPlate({ party, price, draws, small = false, onPress }: Props) {
  const short = draws < price
  const word = party ? `Search for ${countOf(price)}` : 'Search'
  return (
    <Button
      weight={party || small ? 'normal' : 'primary'}
      tone="orange"
      className="search-plate"
      hint={party ? 'f' : 'r'}
      disabled={short}
      onClick={onPress}
      aria-label={`${word}, costs ${price} ${price === 1 ? 'draw' : 'draws'}${short ? ', not enough draws' : ''}`}
      data-guide={!party && !small && !short ? 'draw' : undefined}
      data-small={small || undefined}
      data-focus-first={(!party && !small && !short) || undefined}
      data-testid={party ? 'draw-party' : 'draw-next'}
    >
      <i className="peep" data-party={party || undefined} aria-hidden />
      <span className="plate-words">
        {!small && <strong>{party ? <>Search<span className="plate-more"> for {countOf(price)}</span><span className="plate-few"> x{price}</span></> : 'Search'}</strong>}
        <span className="plate-price">{short && !small ? `Needs ${price} ${price === 1 ? 'draw' : 'draws'}` : <><Icon src={resourceIcon('draw')} />{price}</>}</span>
      </span>
    </Button>
  )
}
