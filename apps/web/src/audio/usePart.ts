import { useEffect } from 'react'
import { audio, type GamePart } from './AudioManager.ts'

/** Renders the sounds of a part while its screen opens. */
export function usePart(part: GamePart | null) {
  useEffect(() => { if (part) audio.prepareFor(part) }, [part])
}
