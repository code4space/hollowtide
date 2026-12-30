import type { CSSProperties } from 'react'
import { emblemLife, emblemPart, uiIcon, type Place } from '../lib/art'
import { Icon } from './Icon'
import './porthole.css'

interface Props {
  place: Place
  // Shut hides the picture, opens lets it out once
  lid?: 'shut' | 'opens' | null
  locked?: boolean
  // Somebody or something waits here
  waits?: boolean
  // When it is this one's turn to move, none stays still
  turn?: number
}

export const Porthole = ({ place, lid = null, locked = false, waits = false, turn }: Props) => (
  <span className="porthole" data-place={place} data-lid={lid} data-idle={turn !== undefined} style={{ '--turn': turn ?? 0 } as CSSProperties}>
    {waits && <img className="porthole-beacon" src={emblemPart('beacon')} alt="" draggable={false} />}
    <span className="porthole-glass">
      <img src={emblemLife(place)} alt="" draggable={false} />
      <img className="porthole-lit" src={emblemLife(place, true)} alt="" draggable={false} />
      {lid && <img className="porthole-lid" src={emblemPart('lid')} alt="" draggable={false} />}
    </span>
    {locked && <Icon src={uiIcon('lock')} />}
  </span>
)
