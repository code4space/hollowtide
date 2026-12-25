import type { SoundName } from '../../audio/AudioManager'
import { rgbOf, type RGB } from '../canvas'
import type { Air, Ink } from '../strokes'

// The three tones of a body made of light
export interface Glow { core: RGB; edge: RGB; rim: RGB }

// How an element gathers around somebody, and bursts when they land
export interface ElementLook {
  // Colours of the body made of light
  glow: Glow
  halo: RGB
  // What the world sinks into
  dusk: RGB
  // Rings that run out from the landing
  waves: { inks: readonly Ink[]; reach: number }
  // Large and bright, so a dark shape has to stand before it
  backdrop?: (air: Air) => void
  behind: (air: Air) => void
  before: (air: Air) => void
  // The voice of the element, then the sound of the landing
  call: SoundName
  land: SoundName
}

export const glowOf = (core: string, edge: string, rim: string): Glow => ({ core: rgbOf(core), edge: rgbOf(edge), rim: rgbOf(rim) })
