import type { GamePart, ScoreName, SoundName } from './names.ts'
import { noteUp } from './tuning.ts'

/** What tells one hollow from the other with closed eyes. Omens, themes and greetings are the same everywhere: a rarity is learnt once. */
export interface HollowSounds {
  track: ScoreName
  /** Made ready when the place opens. */
  part: GamePart
  /** The search begins. */
  begins: SoundName
  /** Again and again until somebody comes. */
  goesOn: { sound: SoundName; from: number; every: number; pitch: (i: number) => number }
  /** One step for each tier, played at the pitch of the climb. */
  climb: SoundName
  /** The place knows before the colours do. Grade 3 to 6. */
  hints: Readonly<Record<3 | 4 | 5 | 6, SoundName>>
  /** Under the greeting of whoever joins. */
  joined: SoundName | null
  /** Where somebody who goes is swallowed by the place. */
  gone: SoundName | null
}

export const HOLLOWS = {
  glade: {
    track: 'harbor',
    part: 'catching',
    begins: 'summon',
    goesOn: { sound: 'reeds', from: 0.18, every: 0.72, pitch: (i) => 0.92 + (i % 3) * 0.08 },
    climb: 'climb',
    hints: { 3: 'hintRare', 4: 'hintEpic', 5: 'hintLegend', 6: 'hintLast' },
    joined: null,
    gone: null,
  },
  // each lamp hangs a step lower than the one before
  stair: {
    track: 'stair',
    part: 'stair',
    begins: 'stairCall',
    goesOn: { sound: 'stairLamp', from: 0.36, every: 0.3, pitch: (i) => noteUp(4 - (i % 9)) },
    climb: 'stairStep',
    hints: { 3: 'stairRare', 4: 'stairEpic', 5: 'stairLegend', 6: 'stairLast' },
    joined: 'stairLit',
    gone: 'stairGone',
  },
  // a wheel with five teeth, and it comes round
  orrery: {
    track: 'orrery',
    part: 'orrery',
    begins: 'orreryCall',
    goesOn: { sound: 'orreryGear', from: 0.9, every: 0.55, pitch: (i) => noteUp([0, 3, 1, 4, 2][i % 5]!) },
    climb: 'orreryRing',
    hints: { 3: 'orreryRare', 4: 'orreryEpic', 5: 'orreryLegend', 6: 'orreryLast' },
    joined: 'orreryWhole',
    gone: 'orreryGone',
  },
} as const satisfies Record<string, HollowSounds>
