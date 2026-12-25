import { rgb, type Rgb } from '../../../diorama/canvas'
import type { SoundName } from '../../../../audio/AudioManager'
import type { Glow } from '../silhouette'
import { SWAPS } from '../timeline'
import type { Air, Ink } from '../strokes'

export interface RiteLook {
  // Colours of the body made of light
  glow: Glow
  halo: Rgb
  // What the world sinks into
  dusk: Rgb
  // Rings that run out from the landing
  waves: { inks: readonly Ink[]; reach: number }
  behind: (air: Air) => void
  before: (air: Air) => void
  // The voice of the element, then the sound of the landing
  call: SoundName
  land: SoundName
}

export const glowOf = (core: string, edge: string, rim: string): Glow => ({ core: rgb(core), edge: rgb(edge), rim: rgb(rim) })
export const sinceSwap = (t: number) => {
  const last = SWAPS.findLast((at) => at <= t)
  return last === undefined ? -1 : t - last
}
