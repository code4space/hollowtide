import type { BattleAction } from '@hollowtide/contracts';
import { chooseCommand, chooseIntent } from '../src/engine/ai.js';
import { forecastFor } from '../src/engine/forecast.js';
import { activeUnit, ULTIMATE_COST, unitOf } from '../src/engine/rules.js';
import { targetsFor } from '../src/engine/targets.js';
import type { BattleState } from '../src/engine/types.js';

export type Policy = (state: BattleState) => BattleAction;

export const attackOnly: Policy = (state) =>
  ({ type: 'attack', target: targetsFor(state, activeUnit(state)!).reduce((low, foe) => (foe.hp < low.hp ? foe : low)).id });

// Takes the biggest number, like somebody new
export const biggestNumber: Policy = (state) => {
  const unit = activeUnit(state)!;
  if (state.momentum[unit.side] >= ULTIMATE_COST) return { type: 'ultimate', target: targetsFor(state, unit)[0]!.id };
  const worth = ({ damage, target }: { damage: number; target: string }) => {
    const { hp, barrier } = unitOf(state, target)!;
    return Math.min(damage, hp + barrier);
  };
  const best = forecastFor(state, unit).reduce((top, row) => (Number(row.fells) - Number(top.fells) || worth(row) - worth(top)) > 0 ? row : top);
  return best.action === 'attack' ? { type: 'attack', target: best.target } : { type: 'skill', skillId: best.action, target: best.target };
};

// Wise, but never reads the plate
export const blindToQuirks: Policy = (state) => sensible({ ...state, units: state.units.map(({ quirk: _, ...unit }) => unit) });

// Looks again before every turn, and speaks up when it helps
export const sensible: Policy = (state) => {
  const unit = activeUnit(state)!;
  const word = chooseCommand(state, unit);
  return word ? { type: 'command', commandId: word.id, target: word.target } : chooseIntent(state, unit, 'elite', 0).action;
};
