import { Link } from 'react-router-dom'
import type { PlaceId } from '@hollowtide/contracts'
import { placeIcon, uiIcon } from '../../../lib/art'
import { hovered, pressed } from '../../../ui/feel'
import { Icon } from '../../../ui/Icon'
import { useFeature } from '../../bond'
import './door.css'

interface Door { place: Extract<PlaceId, 'stair' | 'orrery'>; name: string; said: string }
const DOORS: Partial<Record<string, Door>> = {
  lanternmire: { place: 'stair', name: 'The Sunken Stair', said: 'Behind the last lamp, and down. Somebody is listening' },
  vane: { place: 'orrery', name: 'The Broken Orrery', said: 'Up through the clouds, to the dome. Somebody is listening' },
}

// The way from an island into its hollow
export function HollowDoor({ islandId, className = '' }: { islandId: string; className?: string }) {
  const door = DOORS[islandId]
  const open = useFeature(door?.place ?? 'stair')
  if (!door || !open) return null
  return (
    <Link className={`pixel night hollow-door ${className}`} to={`/encounter?place=${door.place}`} onPointerEnter={hovered} onClick={pressed} data-testid="hollow-door">
      <img src={placeIcon(door.place, true)} alt="" width={48} height={48} />
      <span><strong>{door.name}</strong><span className="sr-only">. </span>{door.said}</span>
      <Icon src={uiIcon('chevronRight')} />
    </Link>
  )
}
