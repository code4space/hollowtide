import type { PlaceId } from '@hollowtide/contracts'
import type { Cue } from '../show/cues'
import type { Guest } from './Company'
import { soloOf } from './solos'
import { fallingOf } from './orrery/arrivals'
import { risingOf } from './stair/arrivals'
import { WAYS, type Way } from './ways'

// How somebody comes into a place, for the eye and for the ear
export interface Arrival extends Way {
  // Its element does not gather around it before the landing
  alone?: boolean
  // Comes from anywhere but the door
  elsewhere?: boolean
  // Sounds of its own, length is the seconds from the leap to the landing
  cues?: (length: number) => Cue[]
}
export type Comer = Pick<Guest, 'sprite' | 'elements' | 'role' | 'tier' | 'nature' | 'grown'>

function throughReeds({ sprite, elements }: Comer): Arrival {
  const solo = soloOf(sprite)
  return solo ? { ...solo, alone: true } : WAYS[elements[0]!]
}

const ARRIVALS: Record<PlaceId, (guest: Comer) => Arrival> = { glade: throughReeds, stair: risingOf, orrery: fallingOf }
export const arrivalOf = (place: PlaceId, guest: Comer): Arrival => ARRIVALS[place](guest)
