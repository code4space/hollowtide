import type { BattleAction } from '@hollowtide/contracts';
import { chooseCommand, chooseIntent } from '../src/engine/ai.js';
import { activeUnit } from '../src/engine/rules.js';
import { targetsFor } from '../src/engine/targets.js';
import type { BattleState } from '../src/engine/types.js';

export type Policy = (state: BattleState) => BattleAction;

export const attackOnly: Policy = (state) =>
  ({ type: 'attack', target: targetsFor(state, activeUnit(state)!).reduce((low, foe) => (foe.hp < low.hp ? foe : low)).id });

// Looks again before every turn, and speaks up when it helps
export const sensible: Policy = (state) => {
  const unit = activeUnit(state)!;
  const word = chooseCommand(state, unit);
  return word ? { type: 'command', commandId: word.id, target: word.target } : chooseIntent(state, unit, 'elite', 0).action;
};
