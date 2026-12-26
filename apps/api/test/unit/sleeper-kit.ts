import type { Depth, SleeperId, TwistId } from '@hollowtide/contracts';
import { createBattle } from '../../src/engine/battle.js';
import { buildSleeper } from '../../src/engine/enemies.js';
import { activeUnit } from '../../src/engine/rules.js';
import type { BattleState, Unit, UnitSetup } from '../../src/engine/types.js';
import { act, attack, fighter } from './combat-kit.js';

type Plan = { team?: UnitSetup[]; depth?: Depth; twist?: TwistId; seed?: number };
// Three that neither fall nor hurt much
export const crew = (over: Partial<UnitSetup> = {}): UnitSetup[] => ['Buccanotter', 'Cairnlet', 'Dewmote'].map((name, i) => fighter(name, { spd: 300 - i, ...over }));
export function descend(id: SleeperId, { team = crew(), depth = 1, twist, seed = 5 }: Plan = {}) {
  const start = createBattle({ seed, teams: [team, buildSleeper({ id, depth, twist })], ai: [null, 'boss'], sleeper: { id, depth, twist } });
  for (const unit of start.state.units) unit.anchored = false;
  return start;
}
export const partIn = ({ units }: BattleState, key: string): Unit => units.find(({ part }) => part === key)!;
// Goes straight to a phase, through the front door
export function reach(state: BattleState, phase: 2 | 3): BattleState {
  let now = state;
  while (now.sleeper!.phase < phase) {
    const next = structuredClone(now);
    for (const unit of next.units) if (unit.part && unit.part !== 'lead') unit.hp = 0;
    const lead = partIn(next, 'lead');
    lead.hp = 1 + Math.round(lead.maxHp * (next.sleeper!.phase === 1 ? 0.7 : 0.4));
    for (const unit of next.units) if (unit.side === 0) unit.atk = 9000;
    now = act(next, attack(lead.id)).state;
    for (const unit of now.units) if (unit.side === 0) unit.atk = 60;
  }
  return now;
}
export const mine = (state: BattleState) => state.units.filter(({ side }) => side === 0);
export const upNow = (state: BattleState) => activeUnit(state)!;
