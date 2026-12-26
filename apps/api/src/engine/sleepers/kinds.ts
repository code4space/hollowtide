import type { BossGauge, BossMark } from '@hollowtide/contracts';
import type { SleeperDef } from '../../content/sleepers/types.js';
import type { Scene, ScriptAction, SleeperState, TurnAction, Unit } from '../types.js';

export interface Stage { scene: Scene; sleeper: SleeperState; def: SleeperDef; lead: Unit }
// Answered breaks its Guard, spent only means that nothing comes of it
export type Landing = 'lands' | 'answered' | 'spent';
type Told<T> = (stage: Stage) => T;
// Where the rule of one Sleeper differs from the common pattern
export interface SleeperRule {
  // Before the order is set. Returns what to read out
  round?: (stage: Stage) => string | null;
  // In place of the next move of the pattern
  plan?: (stage: Stage, unit: Unit) => ScriptAction | null;
  // Just before a move lands
  lands?: (stage: Stage, unit: Unit, move: string, target: Unit | null) => Landing;
  // How much of its usual strength a move has
  power?: (stage: Stage, unit: Unit, move: string) => number;
  // How much of a hit on one of its own gets through
  takes?: (stage: Stage, attacker: Unit, target: Unit) => number;
  // As any unit begins its turn, and after any unit has acted
  turn?: (stage: Stage, unit: Unit) => void;
  acted?: (stage: Stage, unit: Unit, action: TurnAction) => void;
  hurt?: (stage: Stage, unit: Unit, amount: number) => void;
  broken?: (stage: Stage, unit: Unit) => void;
  fallen?: (stage: Stage, unit: Unit) => void;
  phase?: Told<void>;
  notice: Told<string>;
  gauge?: Told<BossGauge | null>;
  // How far the answer to a raised move has come
  progress?: (stage: Stage, unit: Unit) => BossGauge | null;
  marks?: Told<BossMark[]>;
  ghost?: Told<number | null>;
}
