import type { IntentHit, IntentView } from '@hollowtide/contracts';
import { describeAction, planNow } from './ai.js';
import { intentHits, scriptHits } from './forecast.js';
import { describeScript, keepsTo, raisedIntent } from './sleepers/index.js';
import type { BattleState, Unit } from './types.js';

const withHits = (intent: IntentView, hits: IntentHit[]): IntentView => ({ ...intent, ...(hits.length && { hits }) });
// What a foe has announced, and whom it would hurt
export function intentView(state: BattleState, unit: Unit): IntentView | null {
  // Whatever is up stays in sight until it falls
  if (unit.tell && unit.hp > 0) return withHits(raisedIntent(state, unit, unit.tell), scriptHits(state, unit, keepsTo(state, unit, { type: 'script', ...unit.tell })));
  if (!unit.intent) return null;
  if (unit.intent.action.type === 'script') {
    const script = keepsTo(state, unit, unit.intent.action);
    return withHits(describeScript(state, script, unit.intent.danger), scriptHits(state, unit, script));
  }
  const action = planNow(state, unit, unit.intent.action);
  if (!action) return { label: 'Thinking again', targetId: null, danger: 'low', unsure: true };
  return withHits({ label: describeAction(unit, action), targetId: 'target' in action ? action.target : null, danger: action.type === 'flee' ? 'low' : unit.intent.danger }, intentHits(state, unit, action));
}
