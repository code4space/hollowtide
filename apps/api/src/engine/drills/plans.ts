import { DRILLS } from '../../content/drills/index.js';
import type { Beat, Drill } from '../../content/drills/types.js';
import type { BattleState, Intent, PlainAction, Unit } from '../types.js';

export const drillOf = ({ drill }: BattleState): Drill | undefined => drill && DRILLS[drill.id];
export const beatOf = (state: BattleState): Beat | undefined => drillOf(state)?.beats[state.drill!.beat];

export function moveOf(card: string, target: string): PlainAction {
  if (card === 'defend') return { type: 'defend' };
  return card === 'attack' || card === 'ultimate' ? { type: card, target } : { type: 'skill', skillId: card, target };
}
// What the script lets a foe do this round
export function plannedIntent(state: BattleState, unit: Unit): Intent | null {
  const plan = drillOf(state)?.plans[state.round]?.[unit.id];
  return plan ? { action: moveOf(plan.does, plan.at ?? unit.id), danger: plan.danger ?? 'low' } : null;
}
// Nobody of ours falls in a drill, and no foe before its time
export function leastHealth(state: BattleState, unit: Unit): number {
  if (!drillOf(state)) return 0;
  const beat = beatOf(state);
  return unit.side === 1 && (!beat || beat.fells?.includes(unit.id)) ? 0 : 1;
}
