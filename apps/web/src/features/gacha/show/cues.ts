import type { EncounterView, Role } from '@hollowtide/contracts'
import type { JingleName, SoundName } from '../../../audio/AudioManager'
import { LOOKS } from '../../../stage/looks'
import { soloOf } from '../scene/solos'
import { BREATH, closeUps, gradeOf, themeAt, type Entrance, type Grade, type Script } from './script'
import { GIVES, type Throw } from './throwing'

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

function entranceCues({ grade, leap, land }: Entrance, { species: { sprite, role, elements } }: EncounterView): Cue[] {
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
  const { grade, told, turned, entrances } = script
  const omen = OMENS[grade]
  if (!omen) return []
  const last = entrances.at(-1)!
  const cues: Cue[] = [{ at: told, sound: omen, long: true }]
  if (grade === 6) {
    const during = (share: number) => told + (turned - told) * share
    return [...cues, { at: during(BREATH.lift), sound: 'breath', long: true }, { at: during(BREATH.rings), sound: 'drop', long: true }]
  }
  if (grade < 4) return cues
  for (const at of closeUps(script).flatMap(({ beats }) => beats)) cues.push({ at, sound: 'heart', long: true })
  const room = last.leap - told
  // Squeezed to crest with the leap, but never into a squeak
  if (room > 1.4) cues.push({ at: Math.max(told, last.leap - RISES), sound: 'riser', pitch: Math.max(1, RISES / room), level: 0.7, long: true })
  return cues
}

export function revealCues(script: Script, cast: readonly EncounterView[]): Cue[] {
  const { grade, climb, told, entrances, named } = script
  const steps = climb.flatMap((at, i): Cue[] => (i > 0 && at === climb[i - 1] ? [] : [{ at, sound: 'climb', pitch: SCALE[i]! }]))
  const welcome = grade < 3 ? named : grade < 6 ? entrances.at(-1)!.leap : themeAt(script)
  return [
    { at: 0, hush: LISTENS, seconds: 0.4 },
    { at: told, hush: HUSH[grade], seconds: grade === 6 ? 0.15 : 0.4 },
    ...steps,
    ...omenCues(script),
    ...entrances.flatMap((entrance) => entranceCues(entrance, cast.find(({ id }) => id === entrance.id)!)),
    { ...welcomeOf(grade), at: welcome },
    { at: named, hush: 1, seconds: 1.5 },
    { at: named, sound: grade === 6 ? 'boardTide' : grade >= 4 ? 'boardBrass' : grade >= 3 ? 'boardNight' : 'boardWood' },
  ].sort((a, b) => a.at - b.at) as Cue[]
}

export const CALL_CUES: readonly Cue[] = [
  { at: 0, sound: 'summon' }, { at: 0, hush: LISTENS },
  // Long enough for a slow server
  ...Array.from({ length: 12 }, (_, i): Cue => ({ at: 0.18 + i * 0.72, sound: 'reeds', pitch: 0.92 + (i % 3) * 0.08, long: true })),
]

export const offerCues = ({ flight, beats, beat }: Throw): Cue[] => [
  { at: 0, sound: 'charmThrow' },
  ...Array.from({ length: beats }, (_, i): Cue => ({ at: flight + i * beat, sound: 'charmShake', pitch: 1.06 + i * 0.06 })),
]

export const joinedCues = (kind: 'new' | 'star' | 'shards', { tier, elements }: EncounterView['species']): Cue[] => [
  { at: 0, sound: 'caught' }, { at: 0, jingle: 'caught' },
  ...(gradeOf(tier) >= 3 ? [{ at: GIVES, sound: LOOKS[elements[0]!].land } satisfies Cue] : []),
  ...(kind === 'star' ? [{ at: 0.9, sound: 'starFly' } satisfies Cue] : kind === 'shards' ? [{ at: 0.9, sound: 'shards' } satisfies Cue] : []),
]
export const REFUSED_CUES: readonly Cue[] = [{ at: 0, sound: 'escape' }]
