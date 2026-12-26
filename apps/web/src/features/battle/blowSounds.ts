import type { Element } from '@hollowtide/contracts'
import type { SoundName } from '../../audio/AudioManager'
import type { Heft } from './blow'
import type { SoundCue } from './frame'

const BODY: Record<Heft, SoundName> = { graze: 'blowGraze', solid: 'blowSolid', heavy: 'blowHeavy', crushing: 'blowCrush' }
const LEVEL: Record<Heft, number> = { graze: 0.6, solid: 0.8, heavy: 0.95, crushing: 1 }
const LATER = 14
const [CLIMB, MOST_STEPS] = [1.06, 6]
const SIDEWAYS = 0.22

export const strikeSound = (element: Element) => `strike${element.charAt(0).toUpperCase()}${element.slice(1)}` as SoundName
const pitchOf = (mass: number, nth: number) => mass ** -0.32 * CLIMB ** Math.min(nth, MOST_STEPS)

interface Struck {
  heft: Heft
  element?: Element
  // See mass.ts, large ones sound deep
  mass: number
  // Blows of the same move before this one
  nth: number
  side: 0 | 1
  // Only the barrier was touched
  stopped: boolean
  resisted: boolean
}

// What it weighs, then what it is made of
export function blowSounds({ heft, element, mass, nth, side, stopped, resisted }: Struck): SoundCue[] {
  const shared = { pan: side === 0 ? -SIDEWAYS : SIDEWAYS, pitch: pitchOf(mass, nth) }
  if (stopped) return [{ ...shared, name: 'ward' }]
  const flavour = element && !resisted ? [{ ...shared, name: strikeSound(element), level: LEVEL[heft], delay: LATER, pitch: CLIMB ** Math.min(nth, MOST_STEPS) }] : []
  return [{ ...shared, name: BODY[heft] }, ...flavour]
}
