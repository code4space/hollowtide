import type { Field, Told } from '../../content/drills/types.js';
import type { BattleAction, BattleEvent } from '@hollowtide/contracts';
import { applyAction, type Outcome } from '../battle.js';
import { forecastFor } from '../forecast.js';
import { activeUnit, unitOf } from '../rules.js';
import type { BattleState } from '../types.js';

type Damage = Extract<BattleEvent, { t: 'damage' }>;
type Heal = Extract<BattleEvent, { t: 'heal' }>;
const isDamageTo = (id: string) => (event: BattleEvent): event is Damage => event.t === 'damage' && event.unit === id;
const isHealFor = (id: string) => (event: BattleEvent): event is Heal => event.t === 'heal' && event.unit === id;
const sum = <T>(list: T[], of: (one: T) => number) => list.reduce((total, one) => total + of(one), 0);

export const fieldOf = (state: BattleState): Field => ({
  state,
  unit: (id) => unitOf(state, id)!,
  forecast: (card, target, by) => forecastFor(state, unitOf(state, by) ?? activeUnit(state)!).find((row) => row.action === card && row.target === target)?.damage ?? 0,
});

export function tell(before: BattleState, { state, events }: Outcome, action: BattleAction): Told {
  const next = events.findIndex(({ t }) => t === 'turn' || t === 'round');
  const [mine, later] = next < 0 ? [events, []] : [events.slice(0, next), events.slice(next)];
  return {
    ...fieldOf(state), before: fieldOf(before), action, events,
    dealt: (id) => sum(mine.filter(isDamageTo(id)), ({ amount }) => amount),
    healed: (id) => sum(mine.filter(isHealFor(id)), ({ amount }) => amount),
    hit: (id) => sum(later.filter(isDamageTo(id)), ({ amount }) => amount),
    lost: (id) => sum(later.filter(isDamageTo(id)), ({ amount, absorbed }) => amount - absorbed),
    has: (kind, unit) => events.some((event) => event.t === kind && (!unit || ('unit' in event && event.unit === unit))),
    had(change) {
      const other = structuredClone(before);
      change.before?.(other);
      const instead = change.action ?? action;
      return tell(other, applyAction(other, 0, instead), instead);
    },
    memo: state.drill!.memo,
  };
}
