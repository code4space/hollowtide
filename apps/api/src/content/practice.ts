import type { Feature, PracticeId } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';
import { DRILLS } from './drills/index.js';

export interface Lesson { id: PracticeId; title: string; text: string; teaches: string[]; feature: Feature; reward: Amounts }
const lesson = (id: PracticeId, title: string, text: string, feature: Feature, reward: Amounts, teaches = DRILLS[id]?.teaches ?? []): Lesson => ({ id, title, text, teaches, feature, reward });

// The guide leads through the first four, the others are extra
export const LESSONS: Lesson[] = [
  lesson('turns', 'Taking Turns', 'Read the order and the signs, and hit where it hurts.', 'harbour', { reed: 2, dust: 15 }),
  lesson('captain', 'Your Word', 'Somebody is nearly down, and something big is coming. Say something.', 'captain', { shell: 1, dust: 20 }),
  lesson('together', 'One After Another', 'Three who fit together, and one foe that has to be stopped.', 'encounter', { shell: 1, dust: 20 }),
  lesson('weather', 'Under a Changing Sky', 'Stand in the wrong weather, and then bring the right one.', 'arena', { shell: 1, dust: 20 }),
  lesson('elements', 'The Soft Spot', 'What beats what, twice over, and the other way round.', 'harbour', { reed: 2, dust: 15 }),
  lesson('ultimates', 'The Big Moment', 'Fill the bar, and use it before they use theirs.', 'encounter', { shell: 1, dust: 20 }),
  lesson('evolution', 'Growing Up', 'See what a Familiar waits for, and what changes when it is ready.', 'evolution', { shell: 1, dust: 25 }, ['What each one waits for', 'What stays the same']),
  lesson('catching', 'Gently Does It', 'Practise the approach with no bait and nobody to lose.', 'encounter', { reed: 3, dust: 15 }, ['Touching the ring in time']),
];
export const PRACTICE_IDS = LESSONS.map(({ id }) => id);
export const getLesson = (id: PracticeId): Lesson => LESSONS.find((one) => one.id === id)!;
