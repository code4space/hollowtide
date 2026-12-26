import type { SleeperId } from '@hollowtide/contracts';
import { chooseCommand, optionsFor } from '../src/engine/ai.js';
import { activeUnit, conditionOf } from '../src/engine/rules.js';
import type { BattleState, Unit } from '../src/engine/types.js';
import type { Policy } from './policies.js';

// What somebody does who has read the notes
interface Insight { guards?: (state: BattleState, unit: Unit) => boolean; hits?: (state: BattleState, unit: Unit) => string | null | undefined }
const part = ({ units }: BattleState, key: string) => units.find((unit) => unit.part === key && unit.hp > 0);
const open = (unit?: Unit) => (unit && !unit.broken ? unit.id : null);

const INSIGHTS: Partial<Record<SleeperId, Insight>> = {
  harrowhull: {
    guards: (state, unit) => part(state, 'anchor')?.tell?.target === unit.id,
    hits: (state) => {
      const [anchor, hatch, lead] = [part(state, 'anchor'), part(state, 'hatch'), part(state, 'lead')];
      const holding = state.units.some((unit) => conditionOf(unit, 'held'));
      if (holding || lead?.tell) return open(hatch) ?? open(anchor) ?? 'b0';
      return hatch && !hatch.broken && !hatch.tell ? hatch.id : 'b0';
    },
  },
};
const FOCUS = 0.35;
export const insightful = (id: SleeperId): Policy => (state) => {
  const unit = activeUnit(state)!;
  const { guards, hits } = INSIGHTS[id] ?? {};
  if (guards?.(state, unit)) return { type: 'defend' };
  const word = chooseCommand(state, unit);
  if (word) return { type: 'command', commandId: word.id, target: word.target };
  const target = hits?.(state, unit);
  const worth = ({ action, score }: ReturnType<typeof optionsFor>[number]) => score + ('target' in action && action.target === target ? FOCUS : 0);
  return optionsFor(state, unit, 'elite').reduce((top, option) => (worth(option) > worth(top) ? option : top)).action;
};
