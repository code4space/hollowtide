import type { BattleAction, BattleEvent, CommandId, ConditionId, DrillLook, DrillNumber, DrillPage, DrillPlace, DrillResult, Element, ForecastView, WeatherId } from '@hollowtide/contracts';
import type { BattleState, Intent, Unit } from '../../engine/types.js';
import { PEOPLE, say, type PersonId } from '../cast.js';

export interface Fighter {
  name: string; level: number;
  // Share of its health at the start
  health?: number; guard?: number; maxGuard?: number; speed?: number;
  // Times its usual health
  stout?: number;
  // Acts before everybody in the first round
  leads?: boolean;
}
// Does is 'attack', 'defend', 'ultimate' or the id of a skill
export interface Plan { does: string; at?: string; danger?: Intent['danger'] }

// A blow that is ready, and what it would do on average
export interface Blow { card: string; name: string; element: Element; target: string; damage: number; effect: ForecastView['effect'] }
// The fight as it stands
export interface Field {
  state: BattleState;
  unit(id: string): Unit;
  // Whoever acts now
  actor(): Unit;
  // Hardest first, for whoever acts or for somebody else
  blows(by?: string): Blow[];
  forecast(card: string, target: string, by?: string): number;
  // What foes have announced for one of ours, after its barrier. By names a single foe
  threat(id: string, by?: string): number;
  // Right after a move, before anyone answers. Null when it is not allowed
  after(action: BattleAction): Field | null;
}
// One step, from the move to the next choice
export interface Told extends Field {
  action: BattleAction; before: Field; events: BattleEvent[];
  // By the move itself
  dealt(id: string): number; healed(id: string): number;
  // To whatever came after the move
  lost(id: string): number; hit(id: string): number;
  has(kind: BattleEvent['t'], unit?: string): boolean;
  // The same step, had something been different
  had(change: { action?: BattleAction; before?: (state: BattleState) => void }): Told;
  // Kept from one step to the next
  memo: Record<string, number>;
}
export interface Stage {
  momentum(value: number): void; theirMomentum(value: number): void; resolve(value: number): void; refresh(): void;
  // At least so many rounds more of the same sky
  weather(rounds: number): void;
}

export interface Ask {
  task: string;
  // The right move, and whom it may be aimed at
  does: string; to?: string[];
  // Other lit moves and targets, and why they are not the answer
  or?: Record<string, string>; not?: Record<string, string>;
  refusal: string;
  // It teaches how to read a plate, so no forecast gives it away
  unaided?: true;
}
export type Told_<T> = T | ((field: Field) => T);
export interface Beat {
  title: string; pages: Told_<DrillPage[]>; asks: Told_<Ask>;
  result: (told: Told) => DrillResult;
  sets?: (stage: Stage) => void;
  // Where every roll of the step falls
  luck?: number;
  // Foes that may fall in this step
  fells?: string[];
}
export interface Notice {
  when: (told: Told) => boolean; says: (told: Told) => DrillResult;
  // Worth more words than a chance let go
  first?: true;
}
// What the free turns want to see once, however long it takes
export interface Goal {
  task: string; unaided?: true;
  met: Notice;
  // A first half of it, so nothing was let go
  nears?: Notice;
  // What would do it now, or begin it. Null while there is no chance
  way: (field: Field) => Ask | null;
  // Said to whoever had the chance
  missed: (told: Told, way: BattleAction) => DrillResult;
  // Said once it has been let go twice
  hint: DrillPage;
  // Foes that have to stay for it, beside the last one
  keeps?: string[];
  // Moves of the foes in rounds without a plan
  then?: Record<string, Plan>;
  // Before every turn, while it is open
  upkeep?: (stage: Stage) => void;
}
export interface Drill {
  // For the practice page
  teaches: string[];
  team: Fighter[]; foes: Fighter[]; commands?: CommandId[]; weather?: WeatherId;
  momentum?: number; theirMomentum?: number;
  // Moves of the foes by round
  plans: Record<number, Record<string, Plan>>;
  beats: Beat[];
  // Sets works again before each turn past the usual number
  free: { title: string; turns: number; pages: Told_<DrillPage[]>; goal: Goal; sets?: (stage: Stage) => void; luck?: number; notices: Notice[] };
}

export const page = (who: PersonId, text: string, at?: DrillPlace | [DrillPlace, string], compare: DrillNumber[] = []): DrillPage => {
  const look: DrillLook | null = !at ? null : typeof at === 'string' ? { at } : { at: at[0], id: at[1] };
  // Just the name, the title takes a whole line
  return { ...say(who, text), speaker: PEOPLE[who].split(',')[0]!, look, compare };
};
export const came = (title: string, text: string, compare: [label: string, value: number][] = []): DrillResult =>
  ({ title, text, compare: compare.map(([label, value]) => ({ label, value })) });
export const use = (skillId: string, target: string): BattleAction => ({ type: 'skill', skillId, target });
// For a look at the fight without one of its conditions
export const without = (condition: ConditionId) => ({ units }: BattleState) => {
  for (const unit of units) unit.conditions = unit.conditions.filter(({ id }) => id !== condition);
};
export const unmarked = ({ units }: BattleState) => { for (const unit of units) unit.status = null; };
export const under = (weather: BattleState['weather']) => (state: BattleState) => { state.weather = weather; };
export const attack = (target: string): BattleAction => ({ type: 'attack', target });
