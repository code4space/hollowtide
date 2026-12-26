import type { BossPhase, Depth, SleeperId, StoryLine, WeatherId } from '@hollowtide/contracts';
import type { Amounts } from '../../economy/ledger.js';
import type { BattleState, Intent } from '../../engine/types.js';
import type { Skill } from '../effects.js';
import type { TitleId } from '../titles.js';

export const percent = (share: number) => `${Math.round(share * 100)}%`;
// Whom a move is meant for, picked when it is announced
export type Aim = 'strongest' | 'weakest' | 'healthiest' | 'everyone' | 'self';
export interface SleeperMove {
  skill: Skill; aim: Aim; danger: Intent['danger'];
  // What helps against it, also said after a defeat
  answer: string;
  // Raised one turn ahead, with what that looks like
  tell?: { text: string; stopped: string };
}
// An arm, or whatever else it fights with. Bulk is a share of its own health
export interface PartDef {
  key: string; species: string; bulk: number; guard: number;
  // The phase it first comes up in. Called ones only come when their owner brings them
  from?: BossPhase; called?: true;
}
// Says is read out when the phase begins
export interface PhaseDef { name: string; text: string; says: string; weather?: WeatherId }
export interface DepthDef {
  name: string; level: number; strength: number; bulk: number; guard: number;
  reward: Amounts; again: Amounts; title: TitleId;
}
export interface FeatDef { id: string; name: string; text: string; reward: Amounts; met: (end: BattleState) => boolean }
// Written down after so many tries, or once it was done right
export interface NoteDef { hint: string; text: string; tries?: number; done?: 'answered' | 'phase2' | 'phase3' | 'won' }
type PerPhase<T> = [T, T, T];
export interface SleeperDef {
  id: SleeperId; species: string; epithet: string; islandId: string; place: string;
  familiar: string; flag: string;
  // Before the first fight, and after the first win
  before: StoryLine[]; after: StoryLine[];
  phases: PerPhase<PhaseDef>;
  // Shares of its health where the second and the third begin
  gates: [number, number];
  parts: PartDef[]; moves: Record<string, SleeperMove>;
  // What the lead and each part do, turn after turn
  cycles: Record<string, PerPhase<string[]>>;
  endText: string;
  depths: Record<Depth, DepthDef>; feats: FeatDef[]; notes: NoteDef[];
}
