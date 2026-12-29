import type { BattleEvent, BossGauge, VowId, VowStandView } from '@hollowtide/contracts';
import { VOWS, VOW_COUNTS } from '../content/trials.js';
import { alive, unitOf } from './rules.js';
import type { BattleState, Unit, Vow } from './types.js';

export interface VowPlan { id: VowId; creatureId: string }
interface Rule {
  // Notes what an event means for the vow
  hear?: (vow: Vow, event: BattleEvent, state: BattleState) => void;
  // Asked once the fight is won
  kept: (state: BattleState, vow: Vow) => boolean;
  gauge: (state: BattleState, vow: Vow) => BossGauge;
  // What went wrong when it was won without the vow
  why: (state: BattleState, vow: Vow) => string;
  // What keeps it
  tip: string;
}
const STAND_TOGETHER = 'Guard before the big blow, or heal one turn earlier, and all of you stand at the end.';
const MARK_FIRST = 'Mark a foe first, and strike the last blow before the Mark fades.';

const nameOf = (state: BattleState, id: string | null | undefined) => unitOf(state, id)?.name ?? 'Somebody';
const own = ({ units }: BattleState) => units.filter(({ side }) => side === 0);
const foes = ({ units }: BattleState) => units.filter(({ side }) => side === 1);
const fallen = (units: Unit[]) => units.filter(({ hp }) => hp <= 0).length;
const isFoe = (state: BattleState, id: string) => unitOf(state, id)?.side === 1;
const inTeam = (units: Unit[], part: 'hp' | 'maxHp') => units.reduce((sum, unit) => sum + unit[part], 0);
const shareLeft = (state: BattleState) => inTeam(own(state), 'hp') / inTeam(own(state), 'maxHp');

function breakAtFall(vow: Vow, event: BattleEvent, state: BattleState) {
  if (event.t !== 'faint' || isFoe(state, event.unit)) return;
  vow.broken = `${nameOf(state, event.unit)} went down in round ${vow.round}. ${STAND_TOGETHER}`;
}

const RULES: Record<VowId, Rule> = {
  nobodyFalls: {
    hear: breakAtFall,
    kept: () => true,
    gauge: (state) => ({ value: alive(state, 0).length, max: own(state).length, label: 'Still standing' }),
    why: () => '',
    tip: STAND_TOGETHER,
  },
  ownHands: {
    hear: (vow, event, state) => { if (event.t === 'faint' && isFoe(state, event.unit)) vow.last = event.by ?? null; },
    kept: (_, { last, keeper }) => last === keeper,
    gauge: (state) => ({ value: fallen(foes(state)), max: foes(state).length, label: 'Foes down' }),
    why: (state, { last, keeper }) => `${last ? nameOf(state, last) : 'Something else'} landed the last blow, not ${nameOf(state, keeper)}.`,
    tip: 'When one foe is left and nearly done, let the others Guard and wait for it.',
  },
  everybodyWhole: {
    kept: (state) => shareLeft(state) > VOW_COUNTS.whole,
    gauge: (state) => ({ value: Math.round(shareLeft(state) * 100), max: 100, label: 'HP of the team' }),
    why: (state) => `Your team came out with ${Math.round(shareLeft(state) * 100)}% of its HP, and it needed more than half.`,
    tip: 'Heal before you end it, the last foe can wait a round.',
  },
  swallowTheDark: {
    kept: (_, { count }) => count >= VOW_COUNTS.swallowed,
    gauge: (_, { count }) => ({ value: Math.min(count, VOW_COUNTS.swallowed), max: VOW_COUNTS.swallowed, label: 'Swallowed and let out' }),
    why: (state, { count, keeper }) => `It was over too soon: ${nameOf(state, keeper)} had let out ${count} of ${VOW_COUNTS.swallowed}.`,
    tip: 'Leave one foe standing until it has eaten enough, and let it all out before the last blow.',
  },
  letItRise: {
    hear: breakAtFall,
    kept: ({ round }) => round >= VOW_COUNTS.rounds,
    gauge: ({ round }) => ({ value: Math.min(round, VOW_COUNTS.rounds), max: VOW_COUNTS.rounds, label: 'Round' }),
    why: ({ round }) => `It was won in round ${round}, and dough needs until round ${VOW_COUNTS.rounds}.`,
    tip: 'Hold back at the end, Guard, and let it take its time.',
  },
  eyesOnIt: {
    hear: (vow, event, state) => {
      if (event.t === 'condition' && event.id === 'marked') vow.marked.push(event.unit);
      if (event.t === 'conditionEnd' && event.id === 'marked') vow.marked = vow.marked.filter((id) => id !== event.unit);
      if (event.t !== 'faint' || !isFoe(state, event.unit)) return;
      if (vow.marked.includes(event.unit)) vow.count += 1;
      else vow.broken = `Nobody was looking when ${nameOf(state, event.unit)} fell in round ${vow.round}. ${MARK_FIRST}`;
    },
    kept: (_, { count }) => count >= VOW_COUNTS.marked,
    gauge: (_, { count }) => ({ value: count, max: VOW_COUNTS.marked, label: 'Fell while Marked' }),
    why: () => '',
    tip: MARK_FIRST,
  },
};

export const newVow = ({ units }: BattleState, { id, creatureId }: VowPlan): Vow =>
  ({ id, keeper: units.find((unit) => unit.creatureId === creatureId)!.id, round: 0, count: 0, last: null, marked: [], broken: null });

// Called once for each action, with all that came of it
export function hearVow(state: BattleState, events: BattleEvent[]) {
  const { vow } = state;
  if (!vow) return;
  const { hear, kept, why, tip } = RULES[vow.id];
  for (const event of events) {
    if (event.t === 'round') vow.round = event.round;
    if (!vow.broken) hear?.(vow, event, state);
  }
  if (state.winner === 0 && !vow.broken && !kept(state, vow)) vow.broken = `${why(state, vow)} ${tip}`;
}
// Swallowed things leave no event with a number
export function letOut({ vow }: BattleState, unit: Unit, swallowed: number) {
  if (vow?.id === 'swallowTheDark' && vow.keeper === unit.id) vow.count += swallowed;
}

export const vowKept = ({ vow, winner }: BattleState) => Boolean(vow && winner === 0 && !vow.broken);
export const vowTip = ({ vow }: BattleState) => (vow ? RULES[vow.id].tip : '');
// A lost fight keeps no vow, also when nothing broke it before
const brokenBy = (state: BattleState) => state.vow?.broken ?? (state.winner === 1 ? `This one went to the reflection. ${vowTip(state)}` : null);
export function vowView(state: BattleState): VowStandView | null {
  const { vow } = state;
  if (!vow) return null;
  const broken = brokenBy(state);
  return {
    ...VOWS[vow.id], ...(broken && { text: broken }),
    state: broken ? 'broken' : vowKept(state) ? 'kept' : 'open', gauge: RULES[vow.id].gauge(state, vow),
  };
}
