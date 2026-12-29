import type { ConditionId } from '@hollowtide/contracts';
import { CONDITIONS } from '../content/conditions.js';
import { conditionOf, stampOf, stockOf } from './rules.js';
import type { Scene, Unit } from './types.js';

// What a unit puts by for itself. Nobody can take or cure it
export function gather({ state, events }: Scene, unit: Unit, id: ConditionId, by: number, upTo: number, quiet = false): number {
  const before = stockOf(unit, id);
  const stock = Math.max(before, Math.min(upTo, before + Math.round(by)));
  if (stock === before || unit.hp <= 0) return 0;
  const old = conditionOf(unit, id);
  unit.conditions = [...unit.conditions.filter((condition) => condition !== old), { id, turns: 0, amount: CONDITIONS[id].amount, since: stampOf(state), by: unit.id, stock }];
  if (!old || !quiet) events.push({ t: 'condition', unit: unit.id, id, turns: 0 });
  return stock - before;
}
// Returns how much there was
export function spend({ events }: Scene, unit: Unit, id: ConditionId): number {
  const stock = stockOf(unit, id);
  if (!conditionOf(unit, id)) return 0;
  unit.conditions = unit.conditions.filter((condition) => condition.id !== id);
  events.push({ t: 'conditionEnd', unit: unit.id, id });
  return stock;
}
