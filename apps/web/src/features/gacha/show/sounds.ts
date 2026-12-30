import type { PlaceId } from '@hollowtide/contracts'
import { HOLLOWS, type HollowSounds } from '../../../audio/hollows'

export const SOUNDS_OF: Readonly<Record<PlaceId, HollowSounds>> = HOLLOWS
