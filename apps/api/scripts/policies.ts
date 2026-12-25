import type { BattleAction } from '@hollowtide/contracts';
import { chooseIntent } from '../src/engine/ai.js';
import { activeUnit, alive } from '../src/engine/rules.js';
import { targetsFor } from '../src/engine/targets.js';
import type { BattleState } from '../src/engine/types.js';

// Saving means an easy fight, where items stay in the bag
export type Policy = (state: BattleState, saving?: boolean) => BattleAction;

export const attackOnly: Policy = (state) =>
  ({ type: 'attack', target: targetsFor(state, activeUnit(state)!).reduce((low, foe) => (foe.hp < low.hp ? foe : low)).id });

export const sensible: Policy = (state, saving = false) => {
  const unit = activeUnit(state)!;
  const team = alive(state, 0);
  const hurt = team.filter((ally) => ally.hp < ally.maxHp * (saving ? 0.45 : 0.6)).length;
  const threatened = alive(state, 1).some((foe) => foe.intent?.danger === 'high' && 'target' in foe.intent.action && foe.intent.action.target === unit.id);
  if (unit.items.includes('secondWind') && state.round === 2 && !saving) return { type: 'item', itemId: 'secondWind' };
  if (unit.items.includes('balm') && hurt >= Math.min(2, team.length)) return { type: 'item', itemId: 'balm' };
  if (unit.items.includes('ward') && !saving && (state.boss ? state.boss.omen : state.round >= 2)) return { type: 'item', itemId: 'ward' };
  if (threatened && unit.items.includes('fog') && (!saving || unit.hp < unit.maxHp * 0.5)) return { type: 'item', itemId: 'fog' };
  if (threatened && unit.items.includes('anchor') && unit.hp < unit.maxHp * 0.4) return { type: 'item', itemId: 'anchor' };
  return chooseIntent(state, unit, 'elite', 0).action;
};
