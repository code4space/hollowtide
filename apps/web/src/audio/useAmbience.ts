import { useEffect } from 'react'
import { audio, type Place, type Tide } from './AudioManager.ts'

/** The air of a place, with the tide of the day on top. Fades out on the way out. */
export function useAmbience(place: Place | null, { tide = null }: { tide?: Tide | null } = {}) {
  useEffect(() => audio.visit(place, tide), [place, tide])
}
