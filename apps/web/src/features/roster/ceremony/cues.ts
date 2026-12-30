import type { JingleName, SoundName } from '../../../audio/AudioManager'
import type { ElementLook } from '../../../stage/looks'
import { PROLOGUE } from './prologue'
import { BEATS, CALM, FIRST_NEWS, NAMED, SWAPS } from './timeline'

export type Cue = { at: number } & ({ sound: SoundName; pitch?: number } | { jingle: JingleName })

// Each last form is heard once like nobody else
const FINALES: Record<string, Cue> = {
  breadnought: { at: BEATS.land + 0.1, sound: 'riteBreadnought' },
  telescopard: { at: BEATS.swap + 0.21, sound: 'riteTelescopard' },
  nyumbra: { at: BEATS.swap + 1.1, sound: 'riteNyumbra' },
}
const WATER = 0.15
export const themeOf = (great: boolean): JingleName => (great ? 'evolvedGreat' : 'evolved')

// Still water, somebody who stands up, and steps
const prologueCues: readonly Cue[] = [
  { at: WATER, sound: 'stillWater' },
  { at: PROLOGUE.rise, sound: 'reflection' },
  { at: PROLOGUE.walk, sound: 'riser' },
  ...[0, 0.5, 1].map((after, index): Cue => ({ at: PROLOGUE.walk + after, sound: 'step', pitch: 0.7 + index * 0.1 })),
]

type Look = Pick<ElementLook, 'call' | 'land'>
function riteCues({ call, land }: Look, news: number, great: boolean): Cue[] {
  return [
    { at: 0.1, sound: call, pitch: 0.8 },
    { at: BEATS.light, sound: great ? 'greatLight' : 'evolve' },
    ...SWAPS.map((at, index): Cue => ({ at, sound: 'step', pitch: 0.6 + index * 0.08 })),
    { at: BEATS.land, sound: land, pitch: 0.9 },
    great ? { at: BEATS.land, sound: 'greatLand' } : { at: BEATS.land, sound: 'hit', pitch: 0.7 },
    { at: NAMED, jingle: themeOf(great) },
    { at: BEATS.land + 1, sound: 'roar' },
    ...Array.from({ length: news }, (_, index): Cue => ({ at: FIRST_NEWS + index * 0.42, sound: 'select', pitch: 1 + index * 0.12 })),
  ]
}

interface Change { sprite: string; look: Look; news: number; great: boolean; calm: boolean; begins: number }

// What is heard, and when. Begins is where the rite follows the prologue
export function cuesOf({ sprite, look, news, great, calm, begins }: Change): Cue[] {
  if (calm) return [...(great ? prologueCues.slice(0, 1) : []), { at: begins + CALM.fade, jingle: themeOf(great) }]
  const finale = FINALES[sprite]
  const rite = [...riteCues(look, news, great), ...(finale ? [finale] : [])]
  return [...(great ? prologueCues : []), ...rite.map((cue) => ({ ...cue, at: cue.at + begins })).sort((a, b) => a.at - b.at)]
}
