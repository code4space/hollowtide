import { seesThrough } from './damage.js';
import { stepsIn } from './quirks/read.js';
import { foesOf } from './rules.js';
import type { BattleState, Unit } from './types.js';

// Whom a unit may aim at, for players, AI and forecast
export function targetsFor(state: BattleState, unit: Unit): Unit[] {
  const foes = foesOf(state, unit);
  const lure = foes.filter(({ id }) => id === unit.luredTo);
  if (lure.length) return lure;
  const taunting = foes.filter((foe) => foe.taunting);
  if (taunting.length) return taunting;
  const open = foes.filter((foe) => !foe.hidden || seesThrough(unit, foe));
  return open.length ? open : foes;
}
export const covererOf = (state: BattleState, target: Unit): Unit | undefined =>
  state.units.find((unit) => unit.side === target.side && unit.hp > 0 && !unit.broken && unit.covering === target.id) ?? stepsIn(state, target);
