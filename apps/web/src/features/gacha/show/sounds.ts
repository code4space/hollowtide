import type { PlaceId } from '@hollowtide/contracts'
import { HOLLOWS, type HollowSounds } from '../../../audio/hollows'

// STAND-IN: the orrery borrows from the glade until its scene is done
export const SOUNDS_OF: Readonly<Record<PlaceId, HollowSounds>> = { ...HOLLOWS, orrery: HOLLOWS.glade }
