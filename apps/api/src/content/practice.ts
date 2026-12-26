import type { CommandId, Feature, PracticeId, WeatherId } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';
import type { HeadStart } from '../engine/battle.js';

// Fixed teams, so every player sees the same lesson
export interface PracticeFight { team: string[]; foes: string[]; level: number; foeLevel: number; commands?: CommandId[]; ahead?: HeadStart; weather?: WeatherId }
export interface Lesson { id: PracticeId; title: string; text: string; feature: Feature; reward: Amounts; fight?: PracticeFight }

export const LESSONS: Lesson[] = [
  {
    id: 'turns', title: 'Taking Turns', text: 'Attack, hold your ground, and use a skill.', feature: 'harbour', reward: { reed: 2, dust: 15 },
    fight: { team: ['Brinepup', 'Thimbloom'], foes: ['Cairnlet'], level: 10, foeLevel: 9 },
  },
  {
    id: 'elements', title: 'The Soft Spot', text: 'Find what a foe is weak to, and break its Guard.', feature: 'harbour', reward: { reed: 2, dust: 15 },
    fight: { team: ['Buccanotter', 'Kitelet'], foes: ['Cinderkid', 'Mangrave'], level: 12, foeLevel: 7 },
  },
  {
    id: 'together', title: 'One After Another', text: 'Leave a status, set it off, and build a Chain.', feature: 'encounter', reward: { shell: 1, dust: 20 },
    fight: { team: ['Cinderkid', 'Kitelet', 'Thimbloom'], foes: ['Cairnlet', 'Quarrat'], level: 14, foeLevel: 12 },
  },
  {
    id: 'ultimates', title: 'The Big Moment', text: 'Fill the Momentum bar, and choose whose moment it is.', feature: 'encounter', reward: { shell: 1, dust: 20 },
    fight: { team: ['Kitelet', 'Brinepup', 'Lullamoth'], foes: ['Kilnadillo', 'Snuffox'], level: 16, foeLevel: 14, ahead: { momentum: 70 } },
  },
  {
    id: 'captain', title: 'Your Word', text: 'Read what a foe is about to do, and answer with a command.', feature: 'captain', reward: { shell: 1, dust: 20 },
    fight: { team: ['Buccanotter', 'Brinepup', 'Thimbloom'], foes: ['Hopfuse', 'Coilossus'], level: 16, foeLevel: 16, commands: ['press', 'brace', 'mend', 'gap'] },
  },
  {
    id: 'weather', title: 'Under a Changing Sky', text: 'See what weather does, and make it work for you.', feature: 'arena', reward: { shell: 1, dust: 20 },
    fight: { team: ['Kettlewren', 'Kitelet', 'Brinepup'], foes: ['Cinderkid', 'Slagbuck'], level: 18, foeLevel: 16, weather: 'kilnHeat' },
  },
  { id: 'evolution', title: 'Growing Up', text: 'See what a Familiar waits for, and what changes when it is ready.', feature: 'evolution', reward: { shell: 1, dust: 25 } },
  { id: 'catching', title: 'Gently Does It', text: 'Practise the approach with no bait and nobody to lose.', feature: 'encounter', reward: { reed: 3, dust: 15 } },
];
export const PRACTICE_IDS = LESSONS.map(({ id }) => id);
export const getLesson = (id: PracticeId): Lesson => LESSONS.find((lesson) => lesson.id === id)!;
