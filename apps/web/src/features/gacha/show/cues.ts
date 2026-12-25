import type { Charm, EncounterView, OfferResult, Role } from '@hollowtide/contracts'
import type { JingleName, SoundName } from '../../../audio/AudioManager'
import { LOOKS } from '../../../stage/looks'
import { soloOf } from '../scene/solos'
import { GIVES, LAID, type Plan } from './deciding'
import { BREATH, closeUpOf, gradeOf, themeAt, type Grade, type Script } from './script'

export type Cue = { at: number } & (
  // A long sound ends when the show is cut short
  | { sound: SoundName; pitch?: number; level?: number; long?: boolean }
  | { jingle: JingleName }
  // Share of the music that stays
  | { hush: number; seconds?: number }
)

// Steps of the scale of D, one for each colour
const SCALE = [0.749, 0.841, 1, 1.122, 1.335, 1.498, 1.682, 2]
const OMENS: Partial<Record<Grade, SoundName>> = { 3: 'omenRare', 4: 'omenEpic', 5: 'omenLegend', 6: 'omenLast' }
const JINGLES: Partial<Record<Grade, JingleName>> = { 3: 'rare', 4: 'epic', 5: 'legend', 6: 'ancient' }
// The same for everybody until the tier is told
const LISTENS = 0.55
const HUSH: Record<Grade, number> = { 1: 0.7, 2: 0.6, 3: 0.4, 4: 0.2, 5: 0.1, 6: 0 }
const WEIGHT: Record<Role, { sound: SoundName; pitch: number }> = {
  Tanker: { sound: 'step', pitch: 0.6 }, Combat: { sound: 'step', pitch: 1.15 }, Support: { sound: 'step', pitch: 1.5 },
}

const RISES = 2.4

// Everybody lands with a sound, the rare with a theme
export function welcomeOf(grade: Grade): Cue {
  const jingle = JINGLES[grade]
  return jingle ? { at: 0, jingle } : { at: 0, sound: grade === 2 ? 'helloFine' : 'helloPlain' }
}

function entranceCues({ grade, entrance: { leap, land } }: Script, { species: { sprite, role, elements } }: EncounterView): Cue[] {
  const { call, land: blow } = LOOKS[elements[0]!]
  const solo = soloOf(sprite)
  if (solo) return solo.cues(land - leap).map((cue) => ({ ...cue, at: leap + cue.at }))
  return [
    { at: leap, sound: call, pitch: grade < 3 ? 1.25 : 1 },
    { at: land, ...WEIGHT[role] },
    ...(grade >= 3 ? [{ at: land, sound: blow, pitch: 0.95 } satisfies Cue] : []),
    // Louder than everything that led up to it
    ...(grade >= 4 ? [{ at: land, sound: 'quake', ...(role === 'Tanker' ? { pitch: 0.9 } : { pitch: 1.1, level: 0.6 }) } satisfies Cue] : []),
  ]
}

function omenCues(script: Script): Cue[] {
  const { grade, told, turned, entrance } = script
  const omen = OMENS[grade]
  if (!omen) return []
  const cues: Cue[] = [{ at: told, sound: omen, long: true }]
  if (grade === 6) {
    const during = (share: number) => told + (turned - told) * share
    return [...cues, { at: during(BREATH.lift), sound: 'breath', long: true }, { at: during(BREATH.rings), sound: 'drop', long: true }]
  }
  if (grade < 4) return cues
  for (const at of closeUpOf(script)?.beats ?? []) cues.push({ at, sound: 'heart', long: true })
  const room = entrance.leap - told
  // Squeezed to crest with the leap, but never into a squeak
  if (room > 1.4) cues.push({ at: Math.max(told, entrance.leap - RISES), sound: 'riser', pitch: Math.max(1, RISES / room), level: 0.7, long: true })
  return cues
}

export function revealCues(script: Script, guest: EncounterView): Cue[] {
  const { grade, climb, told, entrance, named } = script
  const steps = climb.flatMap((at, i): Cue[] => (i > 0 && at === climb[i - 1] ? [] : [{ at, sound: 'climb', pitch: SCALE[i]! }]))
  const welcome = grade < 3 ? named : grade < 6 ? entrance.leap : themeAt(script)
  return [
    { at: 0, hush: LISTENS, seconds: 0.4 },
    { at: told, hush: HUSH[grade], seconds: grade === 6 ? 0.15 : 0.4 },
    ...steps,
    // Prints in the grass, before anybody knows whose
    ...(guest.trail ? [{ at: told, sound: 'trailFound', long: true } satisfies Cue] : []),
    ...omenCues(script),
    ...entranceCues(script, guest),
    { ...welcomeOf(grade), at: welcome },
    { at: named, hush: 1, seconds: 1.5 },
    { at: named, sound: grade === 6 ? 'boardTide' : grade >= 4 ? 'boardBrass' : grade >= 3 ? 'boardNight' : 'boardWood' },
  ].sort((a, b) => a.at - b.at) as Cue[]
}

export const callCues = (lure: Charm | null): Cue[] => [
  { at: 0, sound: lure ? 'lure' : 'summon' }, { at: 0, hush: LISTENS },
  // Long enough for a slow server
  ...Array.from({ length: 12 }, (_, i): Cue => ({ at: (lure ? 0.5 : 0.18) + i * 0.72, sound: 'reeds', pitch: 0.92 + (i % 3) * 0.08, long: true })),
]

export const BAIT_CUES: readonly Cue[] = [{ at: 0, sound: 'charmThrow' }, { at: LAID, sound: 'baitDown' }, { at: LAID, hush: 0.45, seconds: 0.5 }]

const PULSE_UP = 0.05
export const decideCues = ({ beats, beat }: Plan, grade: Grade): Cue[] => [
  { at: 0, hush: grade >= 4 ? 0.1 : 0.4, seconds: 0.3 },
  ...Array.from({ length: beats }, (_, i): Cue => ({ at: i * beat, sound: grade >= 4 ? 'heart' : 'charmShake', pitch: 1 + i * PULSE_UP, long: true })),
]

const CAUGHT: Record<'new' | 'star' | 'shards', Cue[]> = { new: [], star: [{ at: 0.9, sound: 'starFly' }], shards: [{ at: 0.9, sound: 'shards' }] }
const newsOf = ({ duplicate }: Pick<OfferResult, 'duplicate'>) => (!duplicate ? 'new' : duplicate.starGained ? 'star' : 'shards')
// The greatest get their own theme once more
const FEASTS: Partial<Record<Grade, Cue[]>> = {
  4: [{ at: 1, sound: 'climb', pitch: 1 }, { at: 1.16, sound: 'climb', pitch: 1.26 }, { at: 1.32, sound: 'climb', pitch: 1.5 }, { at: 1.48, sound: 'climb', pitch: 2 }],
  5: [0.9, 1.4, 1.75, 2.2, 2.5].map((at, i) => ({ at, sound: 'bell', pitch: [1, 1.26, 1.5, 1.68, 2][i]!, level: 0.8 })),
  6: [{ at: 0.8, sound: 'breath' }, { at: 1.6, sound: 'castLumen', pitch: 0.7 }, { at: 1.6, sound: 'quake', pitch: 0.7, level: 0.7 }],
}

export function answerCues({ caught, escaped, duplicate }: Pick<OfferResult, 'caught' | 'escaped' | 'duplicate'>, { species: { tier, elements } }: EncounterView): Cue[] {
  if (escaped) return [{ at: 0, hush: 1, seconds: 1.5 }, { at: 0, sound: 'escape' }, { at: 0.5, sound: 'slipAway' }, { at: 1.5, sound: 'trailFound', level: 0.8 }]
  if (!caught) return [{ at: 0, hush: 1, seconds: 0.8 }, { at: 0, sound: 'escape' }]
  const grade = gradeOf(tier)
  return [
    { at: 0, hush: 1, seconds: 2 }, { at: 0, sound: 'caught' }, { at: 0, jingle: grade === 6 ? 'ancient' : grade === 5 ? 'legend' : 'caught' },
    ...(grade >= 3 ? [{ at: GIVES, sound: LOOKS[elements[0]!].land } satisfies Cue] : []),
    ...(FEASTS[grade] ?? []),
    ...CAUGHT[newsOf({ duplicate })],
  ]
}
