import type { AffinityRank, CareAct, Feature, GoalKind, GoalTopic, KnowledgeLevel, PlaceId, PracticeId, SleeperId } from '@hollowtide/contracts';
import type { Amounts } from '../economy/ledger.js';
import type { Counter } from '../modules/journal/counters.js';
import type { FindId } from './finds.js';
import { DEBT_GOALS } from './goals/debts.js';
import { HOLLOW_GOALS } from './goals/hollows.js';
import { LADDERS } from './goals/ladders.js';
import { MISSIONS } from './goals/missions.js';
import { DAILY, DAILY_EASY, WEEKLY, WEEKLY_BIG } from './goals/rotating.js';
import { SIDE } from './goals/side.js';
import { STORY } from './goals/story.js';
import type { Species } from './species.js';
import type { TitleId } from './titles.js';

// What a goal can look at besides counters
export interface Facts {
  // Opened by an administrator
  granted: Feature[];
  // Kin was befriended once, met includes Warden beasts
  kin: Species[]; owned: Species[]; winners: Species[]; met: ReadonlySet<number>; knowledge: (species: Species) => KnowledgeLevel;
  topLevel: number; topStar: number; topSignature: number; towerBest: number; secrets: number;
  // Lifetime counts
  tally: (counter: Counter) => number; cared: (act: CareAct) => number; landmarks: string[]; found: (id: FindId) => boolean;
  // Familiars that have ever been this close
  bonds: (rank: AffinityRank) => number;
  places: (islandId: string) => number; camps: (islandId: string) => number; finished: (islandId: string) => boolean;
  practised: (lesson: PracticeId) => boolean;
  // How deep a Sleeper was beaten, and every feat done against them
  depth: (sleeper: SleeperId) => number; feats: string[];
  // Last forms raised, mastery ranks in all
  raised: number; mastery: number; visited: (place: PlaceId) => boolean;
}
// Counters follow the period of the goal
export type Measure = Counter | ((facts: Facts) => number);
export interface Goal {
  id: string; kind: GoalKind; topic: GoalTopic; title: string; text: string; target: number; reward: Amounts; measure: Measure;
  // Hidden until this goal is claimed
  needs?: string;
  // Pays for each, hides while there is none
  each?: true;
  titleReward?: TitleId; step?: { at: number; of: number };
  // Name of the species that joins when it is claimed
  familiar?: string;
}

export const LASTING: Goal[] = [...STORY, ...MISSIONS, ...SIDE, ...DEBT_GOALS, ...LADDERS, ...HOLLOW_GOALS];
export const GOALS: Goal[] = [...LASTING, ...DAILY_EASY, ...DAILY, ...WEEKLY_BIG, ...WEEKLY];
const byId = new Map(GOALS.map((goal) => [goal.id, goal]));
export const findGoal = (id: string) => byId.get(id);
