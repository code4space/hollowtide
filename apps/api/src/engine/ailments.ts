import { CONDITIONS } from '../content/conditions.js';
import type { ConditionEffect } from '../content/effects.js';
import { RAINS } from '../content/weather.js';
import type { StatusKind } from '@hollowtide/contracts';
import { barOf, conditionOf, stampOf, underWeather } from './rules.js';
import { resists, statusChange, tickFactor, traitWorks } from './traits.js';
import type { BattleState, Condition, Scene, Unit } from './types.js';
import { byOf } from './vitals.js';

export const STATUS_TURNS: Record<StatusKind, number> = { burn: 3, poison: 4, chill: 3, shock: 3, sleep: 2 };
const TICK: Partial<Record<StatusKind, number>> = { burn: 0.05, poison: 0.08 };
const SLEEP_WARD_ROUNDS = 4;

export const isGood = ({ id }: Condition) => CONDITIONS[id].good;
export const canSuffer = (state: BattleState, unit: Unit, kind: StatusKind) =>
  unit.hp > 0 && !unit.status && !(kind === 'sleep' && unit.sleepWard > 0) && !(kind === 'burn' && underWeather(state, 'springTide'));
export const tickAmount = (state: BattleState, unit: Unit, kind: StatusKind) =>
  barOf(state, unit) * (TICK[kind] ?? 0) * tickFactor(unit, kind) * (kind === 'poison' && underWeather(state, 'overgrowth') ? RAINS.growth : 1);

export function inflict(scene: Scene, unit: Unit, kind: StatusKind, by?: Unit, longest = Infinity): boolean {
  const { state, events } = scene;
  if (!canSuffer(state, unit, kind)) return false;
  const guard = resists(state, unit, kind);
  if (guard) { traitWorks(scene, guard); return false; }
  if (kind === 'sleep') unit.sleepWard = SLEEP_WARD_ROUNDS;
  const turns = Math.max(1, Math.min(longest, STATUS_TURNS[kind]) + statusChange(state, unit, kind, by) + (underWeather(state, 'longDusk') ? RAINS.longer : 0));
  unit.status = { kind, turns, ...byOf(by) };
  events.push({ t: 'status', unit: unit.id, kind, turns, ...byOf(by) });
  return true;
}
export function cure({ events }: Scene, unit: Unit) {
  if (!unit.status) return;
  events.push({ t: 'cured', unit: unit.id, kind: unit.status.kind });
  unit.status = null;
}

type Terms = Pick<ConditionEffect, 'id' | 'turns'> & Partial<ConditionEffect>;
export function applyCondition(scene: Scene, unit: Unit, { id, turns, amount = CONDITIONS[id].amount, slows, readies, keen }: Terms, by: Unit, boost = 1) {
  const { state, events } = scene;
  if (unit.hp <= 0) return;
  const guard = id === 'muffled' ? resists(state, unit, 'muffled') : undefined;
  if (guard) return traitWorks(scene, guard);
  const old = conditionOf(unit, id);
  // Without turns it ends when the giver acts again
  const timing = turns ? { turns: Math.max(turns, old?.until ? 0 : old?.turns ?? 0) } : old && !old.until ? { turns: old.turns } : { turns: 1, until: by.id };
  const next: Condition = {
    id, ...timing, amount: Math.max(amount * boost, old?.amount ?? 0), since: stampOf(state), by: by.id,
    ...(slows && { slows }), ...(readies && { readies }), ...(keen && { keen }),
  };
  unit.conditions = [...unit.conditions.filter((condition) => condition !== old), next];
  events.push({ t: 'condition', unit: unit.id, id, turns: next.turns });
}
export function endConditions({ events }: Scene, unit: Unit, ends: (condition: Condition) => boolean) {
  const over = unit.conditions.filter(ends);
  if (!over.length) return;
  unit.conditions = unit.conditions.filter((condition) => !over.includes(condition));
  for (const { id } of over) events.push({ t: 'conditionEnd', unit: unit.id, id });
}
// Turns count down after the bearer acts
export function ageConditions(scene: Scene, unit: Unit) {
  const now = stampOf(scene.state);
  for (const condition of unit.conditions) if (condition.since !== now && !condition.until) condition.turns -= 1;
  endConditions(scene, unit, ({ turns }) => turns <= 0);
}
export function endPromises(scene: Scene, giver: Unit) {
  for (const unit of scene.state.units) endConditions(scene, unit, ({ until }) => until === giver.id);
}
export function cleanse(scene: Scene, unit: Unit) {
  cure(scene, unit);
  endConditions(scene, unit, (condition) => !isGood(condition));
}
// Takes the first helpful effect away
export function takeBoon(scene: Scene, unit: Unit): Condition | null {
  const boon = unit.conditions.find(isGood) ?? null;
  if (boon) endConditions(scene, unit, (condition) => condition === boon);
  return boon;
}
