import type { BattleAction, CommandId, SleeperId } from '@hollowtide/contracts';
import { chooseCommand, optionsFor } from '../src/engine/ai.js';
import { applyAction } from '../src/engine/battle.js';
import { activeUnit, conditionOf, unitOf } from '../src/engine/rules.js';
import type { BattleState, Unit } from '../src/engine/types.js';
import type { Policy } from './policies.js';

// What somebody does who has read the notes
interface Insight {
  guards?: (state: BattleState, unit: Unit) => boolean;
  // Added to what a move is worth in any fight
  weighs?: (state: BattleState, unit: Unit, action: BattleAction) => number;
  // Words the captain keeps back
  keeps?: (state: BattleState, word: CommandId) => boolean;
}
const FOCUS = 0.35;
const part = ({ units }: BattleState, key: string) => units.find((unit) => unit.part === key && unit.hp > 0);
const open = (unit?: Unit) => (unit && !unit.broken ? unit.id : null);
const at = (action: BattleAction, id?: string | null) => 'target' in action && action.target === id;
const memo = ({ sleeper }: BattleState, key: string, fallback = 0) => sleeper!.memo[key] ?? fallback;

function harrowhullTarget(state: BattleState) {
  const [anchor, hatch, lead] = [part(state, 'anchor'), part(state, 'hatch'), part(state, 'lead')];
  const holding = state.units.some((unit) => conditionOf(unit, 'held'));
  if (holding || lead?.tell) return open(hatch) ?? open(anchor) ?? 'b0';
  return hatch && !hatch.broken && !hatch.tell ? hatch.id : 'b0';
}
// How much Guard a move would take off the great one
function chips(state: BattleState, action: BattleAction) {
  const before = part(state, 'lead')!;
  if (before.broken) return 0;
  const after = unitOf(applyAction(state, 0, action).state, before.id)!;
  return after.broken ? before.guard : Math.max(0, before.guard - after.guard);
}
// Guards of our own that still come before the storm
function canLead(state: BattleState, unit: Unit) {
  const own = state.order.indexOf('b0');
  return [memo(state, 'bolt', -1), memo(state, 'fork', -1)].some((bolt) => {
    let place = bolt;
    if (place <= state.turn || place >= own) return false;
    for (let turn = state.turn; turn < place && place < own; turn++) {
      const next = unitOf(state, state.order[turn]!)!;
      if (next.side === unit.side && next.hp > 0 && next.status?.kind !== 'sleep') place += 1;
    }
    return place === own;
  });
}

const INSIGHTS: Record<SleeperId, Insight> = {
  harrowhull: {
    guards: (state, unit) => part(state, 'anchor')?.tell?.target === unit.id,
    weighs: (state, _unit, action) => (at(action, harrowhullTarget(state)) ? FOCUS : 0),
  },
  axolullaby: {
    weighs: ({ sleeper, units }, _unit, { type }) => {
      const { tune = '', last } = sleeper!.kept;
      const isRaised = units.some(({ tell }) => tell?.move === 'goodNight');
      const heard = tune.split(' ').filter(Boolean);
      if (type === last) return isRaised ? -0.5 : -0.3;
      if (heard.includes(type)) return -0.05;
      return heard.length === 2 ? (isRaised ? 0.8 : 0.35) : isRaised ? 0.4 : 0.15;
    },
  },
  fugurnace: {
    keeps: (state, word) => ['press', 'allHands', 'gap'].includes(word) && !part(state, 'lead')!.tell && !part(state, 'lead')!.broken,
    weighs: (state, unit, action) => {
      const [lead, bubble] = [part(state, 'lead')!, part(state, 'bubble')];
      const isOpen = lead.tell?.move === 'glassStorm' || lead.broken;
      if (isOpen) return at(action, lead.id) ? FOCUS : 0;
      if (bubble) return at(action, bubble.id) ? FOCUS : 0;
      const isBig = action.type === 'ultimate' || (action.type === 'skill' && unit.skills.findIndex(({ id }) => id === action.skillId) === 2);
      const isNext = lead.intent?.action.type === 'script' && lead.intent.action.move === 'glassStorm';
      return isBig ? (isNext ? -0.6 : -0.25) : isNext && action.type === 'skill' ? -0.4 : 0;
    },
  },
  tempesteel: {
    guards: canLead,
    weighs: ({ units }, _unit, { type }) => (type === 'ultimate' && !units.find(({ part: key }) => key === 'lead')!.broken ? -0.2 : 0),
  },
  horologgerhead: {
    weighs: (state, _unit, action) => {
      const isStopped = memo(state, 'stopped') > 0;
      const isLate = state.sleeper!.phase === 3 ? memo(state, 'strokes') >= 4 : memo(state, 'left', 9) <= 2;
      const isUndone = state.sleeper!.phase < 3 && !isStopped && memo(state, 'left', 9) === 1 && !part(state, 'lead')!.broken;
      const saved = action.type === 'ultimate' ? (isUndone ? -0.5 : 0.15) : 0;
      return saved + (isStopped ? 0 : (isLate ? 0.2 : 0.1) * chips(state, action));
    },
  },
};
export const insightful = (id: SleeperId): Policy => (state) => {
  const unit = activeUnit(state)!;
  const { guards, weighs, keeps } = INSIGHTS[id];
  if (guards?.(state, unit)) return { type: 'defend' };
  const word = chooseCommand(state, unit);
  if (word && !keeps?.(state, word.id)) return { type: 'command', commandId: word.id, target: word.target };
  const worth = ({ action, score }: ReturnType<typeof optionsFor>[number]) => score + (weighs?.(state, unit, action) ?? 0);
  return optionsFor(state, unit, 'elite').reduce((top, option) => (worth(option) > worth(top) ? option : top)).action;
};
