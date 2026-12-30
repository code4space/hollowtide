import type { Field, Goal, Plan } from '../types.js';
import { came } from '../types.js';
import type { BattleAction } from '@hollowtide/contracts';
import { mostOf, ours, type Hinted } from './shared.js';

// Share of a blow that has to be kept away
const FAIR = 0.3;
const GUARD: BattleAction = { type: 'defend' };

interface Spared { name: string; was: number; is: number }
// Whoever a move spares the most of what is announced, or of what one foe has in mind
export function sparedBy(before: Field, action: BattleAction, foe?: string): Spared | null {
  const after = before.after(action);
  const kept = ({ id }: { id: string }) => before.threat(id, foe) - after!.threat(id, foe);
  const unit = after && mostOf(ours(before), kept);
  return unit && kept(unit) > before.threat(unit.id, foe) * FAIR ? { name: unit.name, was: before.threat(unit.id), is: after.threat(unit.id) } : null;
}

// Foe is the one whose sign counts, or else all do
interface Sign extends Hinted { task: string; foe?: string; then: Record<string, Plan>; upkeep?: Goal['upkeep'] }
// Soften an announced blow, in whatever way
export const readyForSign = ({ foe, ...rest }: Sign): Goal => ({
  ...rest,
  met: {
    when: ({ before, action }) => sparedBy(before, action, foe) !== null,
    says: ({ before, action }) => {
      const { name, was, is } = sparedBy(before, action, foe)!;
      return came('You read the sign', `It pointed at ${name}, and you did something about it in time.`, [['What gets through', is], ['It would have been', was]]);
    },
  },
  way: (field) => {
    const { id, name } = field.actor();
    return sparedBy(field, GUARD, foe) && {
      task: `${field.threat(id)} damage is on its way to ${name}: Guard`, does: 'defend',
      refusal: `A sign points at ${name}, and that foe has yet to act. Guard now, and hit back afterwards.`,
    };
  },
  missed: ({ before }) => {
    const { name, was, is } = sparedBy(before, GUARD, foe)!;
    return came('There was a sign', `It pointed at ${name}. Guard would have kept ${was - is} health.`, [['Without Guard', was], ['With Guard', is]]);
  },
});
