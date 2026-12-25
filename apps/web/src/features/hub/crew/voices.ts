import type { SoundName } from '../../../audio/names'
import type { Mark } from './habits'

const VOICES: Record<Mark, readonly [SoundName, number]> = {
  heart: ['select', 1.5], note: ['bell', 1.6], spark: ['castSpark', 1.5], drop: ['castTide', 1.5], leaf: ['castBloom', 1.5],
  snow: ['castFrost', 1.4], puff: ['weak', 1.4], sleep: ['heal', 0.8], steam: ['wind', 1.5], gleam: ['castLumen', 1.5],
}
export const voiceOf = (mark: Mark) => VOICES[mark]
