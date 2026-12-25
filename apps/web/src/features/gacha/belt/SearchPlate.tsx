import type { LureView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { resourceIcon } from '../../../lib/art'
import { formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'

interface Props {
  draws: number
  // Guests of an old party are already paid for
  waiting: number
  // A small one stands in the corner while somebody is here
  small?: boolean
  onPress: () => void
}

// A window into the reeds. Whoever sits there looks back
export function SearchPlate({ draws, waiting, small = false, onPress }: Props) {
  const short = draws < 1 && !waiting
  const price = waiting ? 'free' : '1 search'
  return (
    <Button
      weight={small ? 'normal' : 'primary'} tone="orange" className="search-plate" hint="r" disabled={short} onClick={onPress}
      aria-label={`${waiting ? 'Meet the next guest' : 'Search'}, costs ${waiting ? 'nothing' : price}${short ? ', none left' : ''}`}
      data-guide={!small && !short ? 'draw' : undefined} data-small={small || undefined} data-focus-first={(!small && !short) || undefined} data-testid="draw-next"
    >
      <i className="peep" aria-hidden />
      <span className="plate-words">
        <strong>{waiting ? 'Next guest' : 'Search'}</strong>
        <span className="plate-price">{waiting ? `${waiting} waiting` : short ? 'None left' : <><Icon src={resourceIcon('draw')} />1</>}</span>
      </span>
    </Button>
  )
}

const whole = (chance: number) => `${Math.round(chance)}%`

interface LureProps { lure: LureView; index: number; stock: number; onPress: () => void }

// Bait that calls instead of a search
export function LurePlate({ lure: { charm, cost, text, shift }, index, stock, onPress }: LureProps) {
  const short = stock < cost
  const name = RESOURCE_NAMES[charm].replace(' Charm', '')
  const change = shift && `${formatChance(shift.to)} instead of ${formatChance(shift.from)}`
  return (
    <button
      type="button" className="lure-plate" disabled={short} onClick={() => { audio.play('click'); onPress() }} aria-keyshortcuts={String(index + 1)} data-testid={`lure-${charm}`}
      aria-label={`Scatter ${cost} ${name} Charms. ${text}${change ? `, ${change}` : ''}. You have ${stock}${short ? ', not enough' : ''}`}
    >
      <img src={resourceIcon(charm)} alt="" width={32} height={32} draggable={false} />
      <span className="lure-words">
        <strong>{cost} {name}</strong>
        <span className="lure-text">{text}</span>
        {shift && <span className="lure-shift">{whole(shift.from)} → {whole(shift.to)}</span>}
        {short && <span className="lure-stock">You have {stock}</span>}
      </span>
      <KeyHint name={String(index + 1)} />
    </button>
  )
}
