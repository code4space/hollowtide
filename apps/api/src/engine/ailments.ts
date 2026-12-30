import { CONDITIONS, MOST_CLOVER } from '../content/conditions.js';
import type { ConditionEffect } from '../content/effects.js';
import { RAINS } from '../content/weather.js';
import type { StatusKind } from '@hollowtide/contracts';
import { barOf, conditionOf, stampOf, underWeather, unitOf } from './rules.js';
import { gather } from './stacks.js';
import { bearer, overlaid, resists, rulesOf, statusChange, tickFactor, traitWorks } from './traits.js';
import type { BattleState, Condition, Scene, Status, Unit } from './types.js';
import { byOf, heal, isClosed, loseHealth } from './vitals.js';
import { letOut } from './vow.js';

export const STATUS_TURNS: Record<StatusKind, number> = { burn: 3, poison: 4, chill: 3, shock: 3, sleep: 2 };
const TICK: Partial<Record<StatusKind, number>> = { burn: 0.05, poison: 0.08 };
const SLEEP_WARD_ROUNDS = 4;
const BEFORE = -1;

const isBound = ({ id }: Condition) => Boolean(CONDITIONS[id].bound);
// What others can take, wash away or cure
export const isBoon = (condition: Condition) => CONDITIONS[condition.id].good && !isBound(condition);
export const isBurden = (condition: Condition) => !CONDITIONS[condition.id].good && !isBound(condition);
export const canSuffer = (state: BattleState, unit: Unit, kind: StatusKind) =>
  unit.hp > 0 && (!unit.status || overlaid(state, unit, kind) !== undefined) && !(kind === 'sleep' && unit.sleepWard > 0) && !(kind === 'burn' && underWeather(state, 'springTide'));
export const tickAmount = (state: BattleState, unit: Unit, kind: StatusKind) =>
  barOf(state, unit) * (TICK[kind] ?? 0) * tickFactor(unit, kind) * (kind === 'poison' && underWeather(state, 'overgrowth') ? RAINS.growth : 1);

// Once a round the mound takes what others bring
function isBuried(scene: Scene, unit: Unit, by?: Unit): boolean {
  const { state } = scene;
  const digger = by?.side === unit.side ? undefined : bearer(state, unit.side, 'buries');
  if (!digger || digger.buriedIn === state.round) return false;
  digger.buriedIn = state.round;
  traitWorks(scene, digger);
  gather(scene, digger, 'clover', 1, MOST_CLOVER);
  return true;
}
const goOff = (scene: Scene, unit: Unit, owner: Unit, turns: number) =>
  loseHealth(scene, unit, turns * tickAmount(scene.state, unit, 'poison'), { source: 'reaction', by: owner, piercing: true });
// The old status makes room, and may go off
function makeRoom(scene: Scene, unit: Unit, owner: Unit): Pick<Status, 'cold'> {
  const { lights, coldBlood } = rulesOf(owner);
  const { turns } = unit.status!;
  traitWorks(scene, owner);
  cure(scene, unit);
  if (lights) goOff(scene, unit, owner, Math.min(lights, turns));
  return coldBlood ? { cold: true } : {};
}
export function inflict(scene: Scene, unit: Unit, kind: StatusKind, by?: Unit, longest = Infinity): boolean {
  const { state, events } = scene;
  if (!canSuffer(state, unit, kind)) return false;
  const guard = resists(state, unit, kind);
  if (guard) { traitWorks(scene, guard); return false; }
  if (isBuried(scene, unit, by)) return false;
  const owner = overlaid(state, unit, kind);
  if (owner && unit.status?.kind === 'burn') {
    // The fire stays
    traitWorks(scene, owner);
    goOff(scene, unit, owner, rulesOf(owner).lights!);
    return true;
  }
  const laid = owner ? makeRoom(scene, unit, owner) : {};
  if (unit.hp <= 0) return false;
  if (kind === 'sleep') unit.sleepWard = SLEEP_WARD_ROUNDS;
  const turns = Math.max(1, Math.min(longest, STATUS_TURNS[kind]) + statusChange(state, unit, kind, by) + (underWeather(state, 'longDusk') ? RAINS.longer : 0));
  unit.status = { kind, turns, ...byOf(by), ...laid };
  events.push({ t: 'status', unit: unit.id, kind, turns, ...byOf(by) });
  return true;
}
export function cure({ events }: Scene, unit: Unit) {
  if (!unit.status) return;
  events.push({ t: 'cured', unit: unit.id, kind: unit.status.kind });
  unit.status = null;
}

type Terms = Pick<ConditionEffect, 'id' | 'turns'> & Partial<ConditionEffect> & Pick<Condition, 'stock' | 'tied'>;
export function applyCondition(scene: Scene, unit: Unit, { id, turns, amount = CONDITIONS[id].amount, slows, readies, keen, stock = 0, tied }: Terms, by: Unit, boost = 1) {
  const { state, events } = scene;
  if (unit.hp <= 0) return;
  const guard = id === 'muffled' ? resists(state, unit, 'muffled') : undefined;
  if (guard) return traitWorks(scene, guard);
  const { good, bound } = CONDITIONS[id];
  if (!bound && (good ? isClosed(unit) : isBuried(scene, unit, by))) return;
  const old = conditionOf(unit, id);
  // Without turns it ends when the giver acts again
  const lasts = turns && id === 'marked' && underWeather(state, 'longDusk') ? turns + RAINS.longer : turns;
  const timing = CONDITIONS[id].lasts ? { turns: 0 } : lasts ? { turns: Math.max(lasts, old?.until ? 0 : old?.turns ?? 0) } : old && !old.until ? { turns: old.turns } : { turns: 1, until: by.id };
  const next: Condition = {
    id, ...timing, amount: Math.max(amount * boost, old?.amount ?? 0), since: CONDITIONS[id].prompt ? BEFORE : stampOf(state), by: by.id,
    ...(slows && { slows }), ...(readies && { readies }), ...(keen && { keen }), ...(tied && { tied }),
  };
  const watch = old?.watch ?? (id === 'marked' && rulesOf(by).watches ? { by: by.id, round: state.round } : undefined);
  if (watch) next.watch = watch;
  const held = Math.max(stock, old?.stock ?? 0);
  if (held) next.stock = held;
  unit.conditions = [...unit.conditions.filter((condition) => condition !== old), next];
  events.push({ t: 'condition', unit: unit.id, id, turns: next.turns });
}
export function endConditions(scene: Scene, unit: Unit, ends: (condition: Condition) => boolean) {
  const over = unit.conditions.filter(ends);
  if (!over.length) return;
  unit.conditions = unit.conditions.filter((condition) => !over.includes(condition));
  for (const condition of over) {
    scene.events.push({ t: 'conditionEnd', unit: unit.id, id: condition.id });
    letGo(scene, unit, condition);
  }
}
// What happens because something ended
function letGo(scene: Scene, unit: Unit, { id, by, tied, amount, stock = 0 }: Condition) {
  const other = unitOf(scene.state, tied);
  if (other) endConditions(scene, other, (condition) => condition.id === id && condition.tied === unit.id);
  if (id === 'echoes') letOut(scene.state, unit, stock);
  const giver = unitOf(scene.state, by) ?? unit;
  if (id === 'threads' && stock) heal(scene, unit, stock, giver, 'threads');
  if (id === 'tucked') heal(scene, unit, unit.maxHp * amount, giver);
}
// Turns count down after the bearer acts
export function ageConditions(scene: Scene, unit: Unit) {
  const now = stampOf(scene.state);
  const ages = ({ id, until }: Condition) => !until && !CONDITIONS[id].lasts;
  for (const condition of unit.conditions) if (condition.since !== now && ages(condition)) condition.turns -= 1;
  endConditions(scene, unit, (condition) => ages(condition) && condition.turns <= 0);
}
export function endPromises(scene: Scene, giver: Unit) {
  for (const unit of scene.state.units) endConditions(scene, unit, ({ until }) => until === giver.id);
}
export function cleanse(scene: Scene, unit: Unit) {
  cure(scene, unit);
  endConditions(scene, unit, isBurden);
}
// Takes the first helpful effect away
export function takeBoon(scene: Scene, unit: Unit): Condition | null {
  const boon = unit.conditions.find(isBoon) ?? null;
  if (boon) endConditions(scene, unit, (condition) => condition === boon);
  return boon;
}
