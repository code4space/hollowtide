import type { FamiliarityLevel, GoalKind, GoalTopic } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';
import type { Counter } from '../modules/journal/counters.js';
import { LADDERS } from './goals/ladders.js';
import { DAILY, DAILY_EASY, WEEKLY, WEEKLY_BIG } from './goals/rotating.js';
import { SIDE } from './goals/side.js';
import { STORY } from './goals/story.js';
import type { Species } from './species.js';
import type { TitleId } from './titles.js';

// What a goal can look at besides counters
export interface Facts {
  // Kin was befriended once, met includes Warden beasts
  kin: Species[]; owned: Species[]; met: ReadonlySet<number>; familiarity: (species: Species) => FamiliarityLevel;
  topLevel: number; topStar: number; topSignature: number; towerBest: number; secrets: number;
  places: (islandId: string) => number; camps: (islandId: string) => number; finished: (islandId: string) => boolean;
}
// Counters follow the period of the goal
export type Measure = Counter | ((facts: Facts) => number);
export interface Goal {
  id: string; kind: GoalKind; topic: GoalTopic; title: string; text: string; target: number; reward: Amounts; measure: Measure;
  // Hidden until this goal is claimed
  needs?: string;
  titleReward?: TitleId; step?: { at: number; of: number };
}

export const LASTING: Goal[] = [...STORY, ...SIDE, ...LADDERS];
export const GOALS: Goal[] = [...LASTING, ...DAILY_EASY, ...DAILY, ...WEEKLY_BIG, ...WEEKLY];
const byId = new Map(GOALS.map((goal) => [goal.id, goal]));
export const findGoal = (id: string) => byId.get(id);
