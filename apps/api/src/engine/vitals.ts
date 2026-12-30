import type { BattleEvent } from '@hollowtide/contracts';
import { RAINS } from '../content/weather.js';
import { amountOf, barrierFor, conditionOf, ULTIMATE_COST, stampOf, underWeather, unitOf } from './rules.js';
import { gather } from './stacks.js';
import { bearer, healingFactor, rulesOf, traitWorks } from './traits.js';
import { floorOf, healingLeft, sleeperHurt } from './sleepers/index.js';
import type { BattleState, Scene, Side, Unit } from './types.js';

// Most fights should last long enough for one ultimate
export const FIRST_SWELL = 40;
export const MOMENTUM = { attack: 5, weakHit: 12, break: 14, knockout: 10, allyLost: 18, defend: 8 };
const ROUNDS_REMEMBERED = 2;

type Damage = Extract<BattleEvent, { t: 'damage' }>;
type Wound = Partial<Pick<Damage, 'effect' | 'crit' | 'source'>> & { by?: Unit; piercing?: boolean };
export const byOf = (unit?: Unit) => (unit ? { by: unit.id } : {});

export function loseHealth(scene: Scene, target: Unit, dealt: number, { effect = 'normal', crit = false, source = 'hit', by, piercing }: Wound = {}) {
  const { state, events } = scene;
  const amount = Math.max(1, Math.round(dealt));
  const absorbed = piercing ? 0 : Math.min(target.barrier, amount);
  const loss = amount - absorbed;
  const endures = target.anchored && target.hp - loss < 1;
  const before = target.hp;
  target.barrier -= absorbed;
  target.hp = endures ? 1 : Math.max(floorOf(state, target), target.hp - loss);
  target.wounds = [...target.wounds.filter(([at]) => at > (state.round - ROUNDS_REMEMBERED) * 100), [stampOf(state), before - target.hp]];
  if (by) target.hurtBy = by.id;
  events.push({ t: 'damage', unit: target.id, amount, absorbed, hp: target.hp, barrier: target.barrier, crit, effect, source, ...byOf(by) });
  if (endures) events.push({ t: 'effect', unit: target.id, name: 'endured' });
  const { soundSleep } = rulesOf(target);
  if (soundSleep && target.status?.kind === 'sleep' && target.hp > 0) store(scene, target, { carries: Math.round(amount * soundSleep.keeps) }, true);
  sleeperHurt(scene, target, before - target.hp, by);
}

// Nothing good reaches it for now
export const isClosed = (unit: Unit) => conditionOf(unit, 'closed') !== undefined;
export const healAmount = (state: BattleState, unit: Unit, amount: number, by: Unit = unit) =>
  isClosed(unit) ? 0 : amount * healingFactor(state, by, unit) * (1 - amountOf(unit, 'withered')) * (underWeather(state, 'overgrowth') ? RAINS.growth : 1) * healingLeft(state);
type Heal = Extract<BattleEvent, { t: 'heal' }>;
function restore({ events }: Scene, unit: Unit, full: number, by: Unit, via?: Heal['via']): number {
  const restored = Math.min(unit.maxHp - unit.hp, full);
  unit.hp += restored;
  events.push({ t: 'heal', unit: unit.id, amount: restored, hp: unit.hp, by: by.id, ...(via && { via }) });
  return full - restored;
}
// The whole heal counts, also what did not fit
function passAlong(scene: Scene, unit: Unit, full: number, by: Unit) {
  const string = conditionOf(unit, 'heartstring');
  const friend = unitOf(scene.state, string?.tied);
  if (!string || !friend || friend.hp <= 0 || friend.hp >= friend.maxHp || isClosed(friend)) return;
  restore(scene, friend, Math.round(full * string.amount * (1 - amountOf(friend, 'withered'))), unitOf(scene.state, string.by) ?? by, 'heartstring');
}
// Returns what did not fit
export function heal(scene: Scene, unit: Unit, amount: number, by: Unit = unit, via?: Heal['via']): number {
  if (unit.hp <= 0 || isClosed(unit)) return 0;
  const full = Math.round(healAmount(scene.state, unit, amount, by));
  const over = restore(scene, unit, full, by, via);
  passAlong(scene, unit, full, by);
  return over;
}

export function raiseBarrier({ state, events }: Scene, unit: Unit, amount: number, by: Unit = unit) {
  const gained = Math.round(amount);
  if (unit.hp <= 0 || gained <= 0 || isClosed(unit)) return;
  unit.barrier += gained;
  unit.barrierRound = Math.max(1, state.round) + (rulesOf(unit).barrierLonger ?? 0);
  events.push({ t: 'barrier', unit: unit.id, amount: gained, barrier: unit.barrier, by: by.id });
}
export const addBarrier = (scene: Scene, unit: Unit, scale: number, by: Unit = unit) => raiseBarrier(scene, unit, barrierFor(scene.state, unit) * scale, by);
export function dropBarrier({ events }: Scene, unit: Unit): number {
  const { barrier } = unit;
  if (!barrier) return 0;
  unit.barrier = 0;
  events.push({ t: 'barrier', unit: unit.id, amount: 0, barrier: 0 });
  return barrier;
}

export function restoreGuard({ events }: Scene, unit: Unit, guard: number) {
  unit.guard = Math.min(unit.maxGuard, guard);
  events.push({ t: 'guard', unit: unit.id, guard: unit.guard });
}
export function stand(scene: Scene, unit: Unit) {
  unit.broken = false;
  scene.events.push({ t: 'recover', unit: unit.id });
}

// Whatever a full bar cannot hold
function hoard(scene: Scene, side: Side, spare: number) {
  const keeper = bearer(scene.state, side, 'hoards');
  if (keeper && gather(scene, keeper, 'battery', spare, rulesOf(keeper).hoards!.upTo)) traitWorks(scene, keeper);
}
export function addMomentum(scene: Scene, side: Side, amount: number) {
  const { state, events } = scene;
  const spare = state.momentum[side] + Math.round(amount) - ULTIMATE_COST;
  if (spare > 0) hoard(scene, side, spare);
  const value = Math.max(0, Math.min(ULTIMATE_COST, state.momentum[side] + Math.round(amount)));
  if (value === state.momentum[side]) return;
  state.momentum[side] = value;
  events.push({ t: 'momentum', side, value });
}

// Only the first strike gets these
export function spendOpening({ next }: Unit) {
  if (next) Object.assign(next, { crit: false, guard: 0, seeks: false, carries: 0 });
}
export function store({ events }: Scene, unit: Unit, { power = 0, crit = false, guard = 0, hits = 0, burns = false, seeks = false, carries = 0 }: Partial<NonNullable<Unit['next']>>, quiet = false) {
  const old = unit.next ?? { power: 0, crit: false, guard: 0, hits: 0 };
  unit.next = { power: old.power + power, crit: old.crit || crit, guard: old.guard + guard, hits: old.hits + hits, ...((old.burns || burns) && { burns: true }), ...((old.seeks || seeks) && { seeks: true }), ...((old.carries || carries) && { carries: (old.carries ?? 0) + carries }) };
  if (!quiet) events.push({ t: 'effect', unit: unit.id, name: 'focus' });
}
