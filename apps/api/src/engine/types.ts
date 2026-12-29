import type { BossRuleId } from '../content/bosses.js';
import type { SkillEffect } from '../content/effects.js';
import type { KitId } from '../content/roster.js';
import type { SetUp } from '../content/set-up.js';
import type { AffinityRank, BattleAction, BattleEvent, BossPhase, CommandId, ConditionId, Depth, DrillResult, Element, Look, MoveStyle, PracticeId, QuirkId, Role, SleeperId, StatusKind, Stats, SummonId, Tier, TwistId, VowId, WeatherId } from '@hollowtide/contracts';

export type Side = 0 | 1;
// What stars and family mastery give a player's own, never in a duel
export interface Perks {
  // Shares on top of the role passive and the ultimate
  passive?: number; ultimate?: number;
  // The first wait of its signature is shorter
  radiant?: true;
  crest?: true;
}
export type Grade = 'wild' | 'trainer' | 'elite' | 'boss';
export interface UnitSetup {
  creatureId: string | null; speciesId: number; name: string; level: number; role: Role; elements: Element[]; tier: Tier; kit: KitId; grown: boolean;
  stats: Stats; skillRanks: Record<string, number>; maxGuard?: number;
  health?: number;
  // Only for show
  look?: Look; rank?: AffinityRank;
  // Equal stats need no help for the young
  even?: boolean;
  // Which part of a Sleeper it is, or the whole of it
  part?: string;
  quirk?: QuirkId;
  perks?: Perks;
}
// What a Sleeper does. Winding only raises it
export interface ScriptAction { type: 'script'; move: string; target: string | null; winds?: true }
// A command never ends a turn, so nobody plans one
export type PlainAction = Exclude<BattleAction, { type: 'command' }>;
// Only cowards do
export interface FleeAction { type: 'flee' }
export type TurnAction = PlainAction | ScriptAction | FleeAction;
// Raised, and falls on the next turn. Taken is what an answer has done so far
export interface Tell { move: string; target: string | null; since: number; taken: number }
export interface Intent { action: TurnAction; danger: 'low' | 'medium' | 'high' }
// Since marks the turn it began on, until the unit whose turn ends it
export interface Condition {
  id: ConditionId; turns: number; amount: number; since: number; by?: string; until?: string;
  slows?: boolean; readies?: boolean; keen?: boolean;
  // What it has caught, holds or can still take
  stock?: number;
  // The unit on the other end
  tied?: string;
  // Whoever keeps an eye on it, and since which round
  watch?: { by: string; round: number };
}
// A move that waits for the next turn of its user
export interface LateMove { id?: string; name: string; style: MoveStyle; element: Element; boost: number; target: string; effects: SkillEffect[] }
// Stored for one hit. Power is what it adds
// Seeks finds a weakness whatever the element
// Carries is damage on top, for the first strike only
export interface NextHit { power: number; crit: boolean; guard: number; hits: number; burns?: boolean; seeks?: boolean; carries?: number }
// Count and round mean what the habit needs, heard is the last skill of the other side
export interface Quirk { id: QuirkId; count: number; round: number; heard?: { by: string; skill: string } | null }
export interface Status { kind: StatusKind; turns: number; by?: string; stirred?: boolean; cold?: boolean }
export interface Unit {
  id: string; side: Side; creatureId: string | null; speciesId: number; name: string; level: number; role: Role;
  elements: Element[]; tier: Tier; kit: KitId; grown: boolean; young: boolean; maxHp: number; hp: number; atk: number; def: number; spd: number;
  barrier: number; barrierRound: number; guard: number; maxGuard: number; broken: boolean;
  status: Status | null; sleepWard: number; conditions: Condition[]; fainted: boolean;
  next: NextHit | null; taunting: boolean; anchored: boolean; extraTurn: boolean; hidden: boolean;
  covering: string | null; luredTo: string | null; place: 'first' | 'last' | null; delayedIn: number;
  // For traits and skills that look back
  hitIn: number; wounds: [at: number, amount: number][]; actedAt: number; streak: { target: string; hits: number } | null;
  hurtBy: string | null; spent: string[]; traitShown: boolean; late?: LateMove[];
  look?: Look; rank?: AffinityRank;
  // Only set while a forecast leaves its trait out
  masked?: boolean;
  // Guarded, and has not acted since
  guarding?: boolean;
  // Only for Sleepers: its part, its place in the pattern, and the round it fell
  part?: string; beat?: number; tell?: Tell | null; fellIn?: number;
  // Has not come up yet
  away?: true;
  // Skills of one side that hit it this round, one after another
  chain?: { round: number; side: Side; links: number; last: string };
  lastSkill?: string;
  // The round its mound last took something, and what went wrong last
  buriedIn?: number; mishap?: number;
  quirk?: Quirk;
  perks?: Perks;
  skills: { id: string; rank: number; cooldown: number; shown?: boolean }[]; intent: Intent | null;
}
export interface Omen { rounds: number }
// Count and flipped mean what the rule needs, wait counts down to the omen
export interface BossState { rule: BossRuleId; lead: string; phase: 1 | 2; count: number; flipped: boolean; pushed: boolean; wait: number; omen: Omen | null }
export interface SleeperState {
  id: SleeperId; lead: string; depth: Depth; twist: TwistId | null; phase: BossPhase;
  // Counts that only its own rule understands
  memo: Record<string, number>;
  kept: Record<string, string>;
  // Health the team lost to each move, and what it did right
  toll: Record<string, number>; done: Record<string, number>;
}
export interface UnitFeats {
  dealt: number; taken: number; healed: number; shielded: number; knockouts: number; guards: number; struck: number;
  poisoned: number; slept: number; chilled: number; reactions: number; falls: number;
}
// Units only holds the player's side
export interface Feats {
  guardsBroken: number; weaknessHits: number; healed: number; shielded: number; finishers: number; units?: Record<string, UnitFeats>;
  chainRounds?: number; allBroken?: number; habitsAnswered?: number;
  // Only to notice a chain
  thisRound?: number;
}
export interface Captain {
  resolve: number;
  // Round from which each can be given again
  commands: { id: CommandId; readyIn: number }[];
  // Round of the last word, one each round
  spokeIn: number; spent: CommandId[];
}
export interface Summon { id: string; kind: SummonId; side: Side; by: string; rounds: number; boost: number }
// Where a guided fight stands
export interface DrillState {
  id: PracticeId; beat: number; free: number; result: DrillResult | null; memo: Record<string, number>;
  // Whether the last move was what was asked for
  right?: boolean;
  // The goal of the free turns: reached, how often it was let go, and whether to help now
  done?: boolean; misses?: number; nudged?: boolean;
}
// Last is who struck down the latest foe
export interface Vow { id: VowId; keeper: string; round: number; count: number; last: string | null; marked: string[]; broken: string | null }
export interface BattleState {
  rng: number; round: number; order: string[]; turn: number; turnStarted: boolean; units: Unit[];
  momentum: [number, number]; bonuses: [string[], string[]]; ai: [Grade | null, Grade | null]; winner: Side | null;
  boss: BossState | null; sleeper?: SleeperState | null; weather: { id: WeatherId; rounds: number } | null; feats?: Feats; roundLimit?: number;
  // What hits of each side may cause
  setUps?: [SetUp | null, SetUp | null];
  // Missing in battles from before they existed
  captains?: [Captain | null, Captain | null]; summons?: Summon[];
  // Drawn by lot, going second in a tie pays a little
  tiesFrom?: Side;
  drill?: DrillState; luck?: number; vow?: Vow;
}
export interface Scene {
  state: BattleState; events: BattleEvent[];
  // What everybody was last told about a Sleeper
  shown?: string;
}
export class IllegalAction extends Error {}
