import type { Charm, EncounterView, OfferResult, PlaceId, Role, Tier } from '@hollowtide/contracts'
import type { JingleName, SoundName } from '../../../audio/AudioManager'
import { LOOKS } from '../../../stage/looks'
import { BEATS, CRACKS, EYES, momentOf, PULLS, STAR_COUNT, starAt, STARS, type JoinScript } from '../join/joinScript'
import { PART, wordsAfter } from '../join/partScript'
import { arrivalOf } from '../scene/arrivals'
import type { Act } from './Director'
import { HOLDS_FROM, LAID, type Doubt, type Plan } from './deciding'
import { BREATH, closeUpOf, themeAt, type Grade, type Script } from './script'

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
// The sound of the glade changes before a single light does
const HINTS: Partial<Record<Grade, SoundName>> = { 3: 'hintRare', 4: 'hintEpic', 5: 'hintLegend', 6: 'hintLast' }
const HOLDS_BREATH = 0.12

// Everybody lands with a sound, the rare with a theme
export function welcomeOf(grade: Grade): Cue {
  const jingle = JINGLES[grade]
  return jingle ? { at: 0, jingle } : { at: 0, sound: grade === 2 ? 'helloFine' : 'helloPlain' }
}

function entranceCues({ grade, entrance: { leap, land } }: Script, { place, nature, grown, species: { sprite, role, tier, elements } }: EncounterView): Cue[] {
  const { call, land: blow } = LOOKS[elements[0]!]
  const { cues } = arrivalOf(place, { sprite, role, tier, elements, nature, grown: grown !== null })
  if (cues) return cues(land - leap).map((cue) => ({ ...cue, at: leap + cue.at }))
  return [
    { at: leap, sound: call, pitch: grade < 3 ? 1.25 : 1 },
    { at: land, ...WEIGHT[role] },
    ...(grade >= 3 ? [{ at: land, sound: blow, pitch: 0.95 } satisfies Cue] : []),
    // Louder than everything that led up to it
    ...(grade >= 4 ? [{ at: land, sound: 'quake', ...(role === 'Tanker' ? { pitch: 0.9 } : { pitch: 1.1, level: 0.6 }) } satisfies Cue] : []),
  ]
}

// Everything holds still while the reflection looks up
const mirrorCues = ({ mirror, entrance: { shape, leap } }: Script): Cue[] => (mirror === null ? [] : [
  { at: mirror, hush: 0, seconds: 0.3 }, { at: mirror, sound: 'drop', pitch: 0.7, long: true }, { at: mirror + 0.3, sound: 'eyesOpen', pitch: 0.8, long: true },
  ...[0.35, 0.6, 0.82].map((share, i): Cue => ({ at: mirror + (shape - mirror) * share, sound: 'heart', pitch: 0.8 + i * 0.06, long: true })), { at: Math.max(mirror, leap - 1), sound: 'joinRise', long: true },
])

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
  const hint = HINTS[grade]
  const steps = climb.flatMap((at, i): Cue[] => (i > 0 && at === climb[i - 1] ? [] : [{ at, sound: 'climb', pitch: SCALE[i]! }]))
  const welcome = grade < 3 ? named : grade < 6 ? entrance.leap : themeAt(script)
  return [
    { at: 0, hush: hint ? HOLDS_BREATH : LISTENS, seconds: 0.4 },
    ...(hint ? [{ at: 0.05, sound: hint, long: true } satisfies Cue] : []),
    { at: told, hush: HUSH[grade], seconds: grade === 6 ? 0.15 : 0.4 },
    ...steps,
    // Prints in the grass, before anybody knows whose
    ...(guest.trail ? [{ at: told, sound: 'trailFound', long: true } satisfies Cue] : []),
    ...omenCues(script), ...mirrorCues(script),
    ...entranceCues(script, guest),
    { ...welcomeOf(grade), at: welcome },
    { at: named, hush: 1, seconds: 1.5 },
    { at: named, sound: grade === 6 ? 'boardTide' : grade >= 4 ? 'boardBrass' : grade >= 3 ? 'boardNight' : 'boardWood' },
  ].sort((a, b) => a.at - b.at) as Cue[]
}

interface Searching { begins: SoundName; goesOn: SoundName; from: number; every: number; pitch: (i: number) => number }
const REEDS: Searching = { begins: 'summon', goesOn: 'reeds', from: 0.18, every: 0.72, pitch: (i) => 0.92 + (i % 3) * 0.08 }
// A lamp goes down the stair, and every lamp it passes answers from further away
const LAMPS: Searching = { begins: 'splash', goesOn: 'lamp', from: 0.36, every: 0.3, pitch: (i) => 1.3 * 0.94 ** (i % 12) }
// The rings are wound up, tooth by tooth
const CLICKS: Searching = { begins: 'wind', goesOn: 'tick', from: 0.2, every: 0.24, pitch: (i) => 0.62 + (i % 8) * 0.07 }
const SEARCHES: Record<PlaceId, Searching> = { glade: REEDS, stair: LAMPS, orrery: CLICKS }
// Long enough for a slow server
const SEARCHED = 8.6
const SCATTERS = 0.32
export function callCues(lure: Charm | null, place: PlaceId = 'glade'): Cue[] {
  const { begins, goesOn, from, every, pitch } = SEARCHES[place]
  return [
    { at: 0, sound: lure ? 'lure' : begins }, { at: 0, hush: LISTENS },
    ...Array.from({ length: Math.floor(SEARCHED / every) + 1 }, (_, i): Cue => ({ at: from + (lure ? SCATTERS : 0) + i * every, sound: goesOn, pitch: pitch(i), long: true })),
  ]
}

export const BAIT_CUES: readonly Cue[] = [{ at: 0, sound: 'charmThrow' }, { at: LAID, sound: 'baitDown' }, { at: LAID, hush: 0.45, seconds: 0.5 }]

const PULSE_UP = 0.05
const DOUBTS: Partial<Record<Doubt, SoundName>> = { sniffs: 'sniffs', closer: 'grassStep', back: 'grassStep' }
export function decideCues({ thoughts, end }: Plan, grade: Grade): Cue[] {
  const last = thoughts.at(-1)
  return [
    { at: 0, hush: grade >= HOLDS_FROM ? 0.1 : 0.4, seconds: 0.3 },
    // Nerves, for as long as it takes
    ...(grade > HOLDS_FROM ? [{ at: 0.1, sound: 'waiting', pitch: Math.min(1.25, Math.max(0.8, 2.3 / end)), long: true } satisfies Cue] : []),
    ...thoughts.flatMap(({ doubt, at }, i): Cue[] => {
      const sound = DOUBTS[doubt]
      return [{ at, sound: grade >= HOLDS_FROM ? 'heart' : 'charmShake', pitch: 1 + i * PULSE_UP, long: true }, ...(sound ? [{ at: at + 0.04, sound, pitch: doubt === 'back' ? 0.9 : 1 }] : [])]
    }),
    // The last look has no sound at all
    ...(last && grade >= HOLDS_FROM ? [{ at: last.at + 0.1, hush: 0, seconds: 0.2 } satisfies Cue] : []),
  ]
}

// Everybody who joins is greeted, each rarity by other instruments
const GREETINGS: Record<Tier, { sound: SoundName } | { jingle: JingleName }> = {
  1: { sound: 'joinSmall' }, 2: { sound: 'joinSmall' }, 3: { sound: 'joinFine' }, 4: { sound: 'joinBright' }, 5: { sound: 'joinRare' }, 6: { jingle: 'joinStars' }, 7: { jingle: 'joinMoon' }, 8: { jingle: 'joinTide' },
}
export const joinWelcomeOf = ({ tier }: JoinScript): Cue => ({ at: 0, ...GREETINGS[tier] })

const steps = (join: JoinScript, shares: readonly number[], cue: (i: number) => { sound: SoundName; pitch?: number; level?: number }): Cue[] => shares.map((share, i) => ({ at: momentOf(join, share), long: true, ...cue(i) }))
// Seconds from its beginning to its crest
const CRESTS = 1.4
const STORIES: Record<JoinScript['idea'], (join: JoinScript) => Cue[]> = {
  hop: () => [],
  element: ({ cut, reveal }) => [{ at: Math.max(0, reveal - 0.9), sound: 'joinRise', pitch: Math.max(1, 0.9 / (reveal - cut)), long: true }, { at: reveal, sound: 'joinBurst' }],
  stars: (join) => [
    ...steps(join, Array.from({ length: STAR_COUNT }, (_, i) => starAt(i, STAR_COUNT)), (i) => ({ sound: 'starFall', pitch: SCALE[i % SCALE.length]! * (i < SCALE.length ? 1 : 2) })),
    ...steps(join, [STARS.to + 0.02], () => ({ sound: 'ringWhole' })), { at: join.reveal - 0.9, sound: 'joinRise', long: true }, { at: join.reveal, sound: 'joinBurst' },
  ],
  moon: (join) => [
    { at: join.cut, sound: 'moonRise', long: true },
    ...steps(join, [0.4, 0.46, 0.52, 0.58], () => ({ sound: 'step', pitch: 0.7, level: 0.8 })),
    ...steps(join, CRACKS, (i) => ({ sound: 'starSet', pitch: 0.7 + i * 0.12 })), { at: join.reveal, sound: 'moonBreak' },
  ],
  eyes: (join) => [
    ...steps(join, BEATS, () => ({ sound: 'heart', pitch: 0.8 })), ...steps(join, [EYES.open], () => ({ sound: 'eyesOpen' })),
    ...steps(join, PULLS, (i) => ({ sound: 'heart', pitch: 0.9 + i * 0.06 })), { at: join.reveal - CRESTS, sound: 'tideReturn', long: true },
  ],
}

// Seconds after the plate has come down
export const PLATE = { gems: 0.24, apart: 0.075, news: 0.35 } as const
const NEWS: Record<'new' | 'star' | 'shards', SoundName> = { new: 'stampNew', star: 'starFly', shards: 'shards' }
const newsOf = ({ duplicate }: Pick<OfferResult, 'duplicate'>) => (!duplicate ? 'new' : duplicate.starGained ? 'star' : 'shards')
const plateCues = ({ plate, tier }: JoinScript, result: Pick<OfferResult, 'duplicate'>): Cue[] => [
  { at: plate + 0.02, sound: 'plateDown' },
  ...Array.from({ length: tier }, (_, i): Cue => ({ at: plate + PLATE.gems + i * PLATE.apart, sound: 'starSet', pitch: SCALE[i]! })),
  { at: plate + PLATE.gems + tier * PLATE.apart + PLATE.news, sound: NEWS[newsOf(result)] },
]

type Answer = Extract<Act, { kind: 'answer' }>
export function answerCues({ result, join, guest: { nature, species: { elements } } }: Pick<Answer, 'result' | 'join' | 'guest'>): Cue[] {
  if (result.escaped) return [{ at: 0, hush: 0.15, seconds: 0.6 }, { at: 0.1, sound: 'slipAway', level: 0.6 }, { at: PART.turns, sound: 'partSoft' }, { at: PART.trail, sound: 'trailFound', level: 0.7 }, { at: wordsAfter(nature), hush: 1, seconds: 2.5 }]
  if (!join) return [{ at: 0, hush: 1, seconds: 0.8 }, { at: 0, sound: 'escape' }]
  const { grade, reveal, plate } = join
  return [
    { at: 0, hush: grade >= 4 ? 0 : grade > 1 ? 0.25 : 0.7, seconds: 0.25 }, { at: 0, sound: 'caught' },
    ...STORIES[join.idea](join),
    { ...joinWelcomeOf(join), at: reveal },
    ...(grade > 1 ? [{ at: reveal, sound: LOOKS[elements[0]!].land } satisfies Cue] : []),
    { at: plate, hush: 1, seconds: 2 },
    ...plateCues(join, result),
  ].sort((a, b) => a.at - b.at) as Cue[]
}
