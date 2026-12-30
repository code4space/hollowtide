import type { Blow, Field, Told } from '../../content/drills/types.js';
import { ultimateOf } from '../../content/skills.js';
import type { BattleAction, BattleEvent, ForecastView } from '@hollowtide/contracts';
import { applyAction, rightAfter, type Outcome } from '../battle.js';
import { forecastFor } from '../forecast.js';
import { activeUnit, elementOf, skillDef, unitOf } from '../rules.js';
import { threatsTo } from '../shelter.js';
import { IllegalAction, type BattleState, type Unit } from '../types.js';

type Damage = Extract<BattleEvent, { t: 'damage' }>;
type Heal = Extract<BattleEvent, { t: 'heal' }>;
const isDamageTo = (id: string) => (event: BattleEvent): event is Damage => event.t === 'damage' && event.unit === id;
const isHealFor = (id: string) => (event: BattleEvent): event is Heal => event.t === 'heal' && event.unit === id;
const sum = <T>(list: T[], of: (one: T) => number) => list.reduce((total, one) => total + of(one), 0);

export function unlessIllegal<T>(run: () => T): T | null {
  try {
    return run();
  } catch (error) {
    if (error instanceof IllegalAction) return null;
    throw error;
  }
}

function blowOf(unit: Unit, { action: card, target, damage, effect }: ForecastView): Blow {
  const move = card === 'attack' ? null : card === 'ultimate' ? ultimateOf(unit) : skillDef(unit, card)!;
  return { card, name: move?.name ?? 'Attack', element: move?.element ?? elementOf(unit), target, damage, effect };
}
export function fieldOf(state: BattleState): Field {
  const unitBy = (id?: string) => unitOf(state, id ?? null) ?? activeUnit(state)!;
  const blows = (by?: string) => forecastFor(state, unitBy(by)).map((row) => blowOf(unitBy(by), row)).sort((a, b) => b.damage - a.damage);
  return {
    state, blows,
    unit: (id) => unitOf(state, id)!,
    actor: () => unitBy(),
    forecast: (card, target, by) => blows(by).find((blow) => blow.card === card && blow.target === target)?.damage ?? 0,
    threat: (id, by) => threatsTo(state, 0, by).find((threat) => threat.id === id)?.damage ?? 0,
    after: (action) => { const next = unlessIllegal(() => rightAfter(state, action)); return next && fieldOf(next); },
  };
}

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
