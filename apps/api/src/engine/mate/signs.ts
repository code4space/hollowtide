import type { BattleAction, SleeperId } from '@hollowtide/contracts';
import type { BossRuleId } from '../../content/bosses.js';
import type { Reason } from '../../content/mate.js';
import { conditionOf, unitOf } from '../rules.js';
import type { Unit } from '../types.js';
import type { Board } from './board.js';

// What the rule of a great beast adds to a move, and the word for it
export interface Sign { weight: number; reason: Reason; about?: Unit }
export type Reading = (board: Board, action: BattleAction) => Sign | null;

const PART = 0.25, WINDOW = 0.3, HOLD = -0.3, TELL = 0.6, KNOCK = 0.12;
const partOf = ({ state }: Board, key: string) => state.units.find((unit) => unit.part === key && unit.hp > 0);
const isAt = (action: BattleAction, unit?: Unit) => Boolean(unit) && 'target' in action && action.target === unit!.id;
const isBig = ({ unit }: Board, action: BattleAction) => action.type === 'ultimate' || (action.type === 'skill' && unit.skills[2]?.id === action.skillId);
const towards = (unit: Unit | undefined, action: BattleAction, weight: number, reason: Reason): Sign | null => (unit && isAt(action, unit) ? { weight, reason, about: unit } : null);
const rowFor = ({ forecast }: Board, action: BattleAction) =>
  ('target' in action ? forecast.find(({ action: id, target }) => target === action.target && id === (action.type === 'skill' ? action.skillId : action.type)) : undefined);
const seams = (board: Board, lead: Unit | undefined, action: BattleAction, weight: number): Sign | null => {
  if (!lead || lead.broken || !isAt(action, lead)) return null;
  return rowFor(board, action)?.breaks ? { weight: weight * lead.maxGuard, reason: 'stops', about: lead } : { weight: rowFor(board, action)?.effect === 'weak' ? weight * 2 : weight, reason: 'chips', about: lead };
};

const WARDENS: Partial<Record<BossRuleId, Reading>> = {
  forgeCycle: (board, action) => {
    const { boss } = board.state;
    if (!isAt(action, unitOf(board.state, boss!.lead))) return null;
    if (boss!.flipped) return { weight: isBig(board, action) ? HOLD : 0, reason: 'holds' };
    return isBig(board, action) ? { weight: WINDOW / 2, reason: 'window' } : null;
  },
  heldTide: (board, action) => {
    const { boss } = board.state;
    return !boss!.pushed && rowFor(board, action)?.effect === 'weak' ? towards(unitOf(board.state, boss!.lead), action, KNOCK, 'weakness') : null;
  },
};

// Guards of the team that still come before the storm
function isLedOn({ state, unit, beast }: Board): boolean {
  const own = state.order.indexOf(state.sleeper!.lead);
  const bolts = beast!.sleeper!.marks.flatMap(({ icon, place }) => (icon === 'bolt' && place !== undefined ? [place] : []));
  return bolts.some((bolt) => {
    let place = bolt;
    if (place <= state.turn || place >= own) return false;
    for (let turn = state.turn; turn < place && place < own; turn++) {
      const next = unitOf(state, state.order[turn]!)!;
      if (next.side === unit.side && next.hp > 0 && next.status?.kind !== 'sleep') place += 1;
    }
    return place === own;
  });
}
const SLEEPERS: Record<SleeperId, Reading> = {
  harrowhull: (board, action) => {
    const [anchor, hatch, lead] = ['anchor', 'hatch', 'lead'].map((key) => partOf(board, key));
    if (action.type === 'defend') return anchor?.tell?.target === board.unit.id ? { weight: TELL, reason: 'guards' } : null;
    const arms = [hatch, anchor].filter((arm) => arm && !arm.broken);
    if (board.state.units.some((unit) => conditionOf(unit, 'held')) || lead?.tell) return towards(arms[0], action, PART, 'part');
    return hatch && !hatch.broken && !hatch.tell ? towards(hatch, action, PART, 'part') : towards(lead, action, PART, 'window');
  },
  // All it has heard is written above its head
  axolullaby: ({ state }, { type }) => {
    const { tune = '', last } = state.sleeper!.kept;
    if (type === 'command' || !last) return null;
    const heard = tune.split(' ').filter(Boolean);
    const isRaised = state.units.some(({ tell }) => tell?.move === 'goodNight');
    if (heard.includes(type) || type === last) return { weight: isRaised ? -0.3 : -0.15, reason: 'tune' };
    return { weight: isRaised ? 0.45 : heard.length > 1 ? 0.25 : 0.1, reason: 'tune' };
  },
  fugurnace: (board, action) => {
    const [lead, bubble] = [partOf(board, 'lead')!, partOf(board, 'bubble')];
    if (lead.broken || lead.tell?.move === 'glassStorm') return towards(lead, action, WINDOW, 'window');
    if (bubble) return towards(bubble, action, PART, 'part');
    return isBig(board, action) ? { weight: board.beast?.sleeper?.next?.winds ? 2 * HOLD : HOLD, reason: 'holds' } : { weight: 0, reason: 'holds' };
  },
  tempesteel: (board, action) => {
    if (action.type === 'defend') return isLedOn(board) ? { weight: TELL, reason: 'leads' } : null;
    const lead = partOf(board, 'lead')!;
    return lead.broken ? towards(lead, action, WINDOW, 'window') : action.type === 'ultimate' ? { weight: HOLD / 2, reason: 'holds' } : null;
  },
  horologgerhead: (board, action) => {
    const { gauge, omen } = board.beast!;
    if (!gauge) return towards(partOf(board, 'lead'), action, KNOCK, 'window');
    return seams(board, partOf(board, 'lead'), action, omen || gauge.value >= gauge.max - 2 ? KNOCK : KNOCK / 2);
  },
};

export const signsFor: Reading = (board, action) => {
  const { boss, sleeper } = board.state;
  if (sleeper) return SLEEPERS[sleeper.id](board, action);
  if (!boss) return null;
  return (boss.omen && seams(board, unitOf(board.state, boss.lead), action, KNOCK)) || (WARDENS[boss.rule]?.(board, action) ?? null);
};
