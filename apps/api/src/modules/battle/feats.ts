import type { BattleEvent, DamageSource, QuirkDeed, StatusKind } from '@hollowtide/contracts';
import type { BattleState, Feats, UnitFeats } from '../../engine/types.js';

const NONE = { guardsBroken: 0, weaknessHits: 0, healed: 0, shielded: 0, finishers: 0, chainRounds: 0, allBroken: 0, habitsAnswered: 0, thisRound: 0 } satisfies Feats;
// Reactions in one round that count as a chain
const CHAIN = 2;
const ANSWERED: QuirkDeed[] = ['silenced', 'cools', 'spills'];
const IDLE: UnitFeats = { dealt: 0, taken: 0, healed: 0, shielded: 0, knockouts: 0, guards: 0, struck: 0, poisoned: 0, slept: 0, chilled: 0, reactions: 0, falls: 0 };
const AILMENTS: Partial<Record<StatusKind, keyof UnitFeats>> = { poison: 'poisoned', sleep: 'slept', chill: 'chilled' };
const BLOWS: DamageSource[] = ['hit', 'assist', 'counter'];

const isFoe = (unit: string) => unit.startsWith('b');
const opposes = (by: string | undefined, unit: string): by is string => by !== undefined && isFoe(by) !== isFoe(unit);

const byGlass = (event: BattleEvent): event is Extract<BattleEvent, { t: 'caught' }> => event.t === 'caught' && event.how === 'glass';

// What the player's side did, for missions
function countForTeam(feats: typeof NONE, event: BattleEvent) {
  if (event.t === 'round') feats.thisRound = 0;
  if (event.t === 'reaction' && !isFoe(event.by) && ++feats.thisRound === CHAIN) feats.chainRounds += 1;
  if (event.t === 'quirk' && isFoe(event.unit) && ANSWERED.includes(event.deed)) feats.habitsAnswered += 1;
  if (event.t === 'break' && isFoe(event.unit)) feats.guardsBroken += 1;
  if (event.t === 'damage' && isFoe(event.unit) && event.effect === 'weak') feats.weaknessHits += 1;
  if (event.t === 'heal' && !isFoe(event.unit)) feats.healed += event.amount;
  if ((event.t === 'barrier' || byGlass(event)) && !isFoe(event.unit)) feats.shielded += event.amount;
  if (event.t === 'move' && !isFoe(event.unit) && event.style === 'ultimate') feats.finishers += 1;
}

type Credit = (unit: string, feat: keyof UnitFeats, amount?: number) => void;
function countForUnits(credit: Credit, event: BattleEvent) {
  switch (event.t) {
    case 'damage':
      credit(event.unit, 'taken', event.amount);
      if (!opposes(event.by, event.unit)) return;
      credit(event.by, 'dealt', event.amount);
      if (BLOWS.includes(event.source)) credit(event.unit, 'struck');
      break;
    case 'tick':
      credit(event.unit, 'taken', event.amount);
      if (opposes(event.by, event.unit)) credit(event.by, 'dealt', event.amount);
      break;
    case 'heal': credit(event.by ?? event.unit, 'healed', event.amount); break;
    case 'barrier': credit(event.by ?? event.unit, 'shielded', event.amount); break;
    // Threads count once, as the healing they become
    case 'caught': if (byGlass(event)) credit(event.by, 'shielded', event.amount); break;
    case 'faint':
      credit(event.unit, 'falls');
      if (opposes(event.by, event.unit)) credit(event.by, 'knockouts');
      break;
    case 'break': if (opposes(event.by, event.unit)) credit(event.by, 'guards'); break;
    case 'reaction': credit(event.by, 'reactions'); break;
    case 'status': {
      const feat = AILMENTS[event.kind];
      if (feat && opposes(event.by, event.unit)) credit(event.by, feat);
    }
  }
}

export const featsOf = ({ feats }: BattleState, unit: string): UnitFeats => ({ ...IDLE, ...feats?.units?.[unit] });

export function withFeats(state: BattleState, events: BattleEvent[]): BattleState {
  const units = Object.fromEntries(state.units.map(({ id }) => [id, featsOf(state, id)]));
  const feats = { ...NONE, ...state.feats, units };
  const credit: Credit = (unit, feat, amount = 1) => { if (units[unit]) units[unit][feat] += amount; };
  for (const event of events) {
    countForTeam(feats, event);
    countForUnits(credit, event);
  }
  const foes = state.units.filter(({ side, hp }) => side === 1 && hp > 0);
  if (foes.length > 1 && foes.every(({ broken }) => broken) && events.some((event) => event.t === 'break' && isFoe(event.unit))) feats.allBroken += 1;
  return { ...state, feats };
}
