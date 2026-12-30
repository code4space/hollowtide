import type { SkillEffect } from '../content/effects.js';
import { TRAITS, type HitMoment, type TraitRules } from '../content/traits.js';
import type { ConditionId, StatusKind } from '@hollowtide/contracts';
import { conditionOf, foeOf, foesOf, hasActed, isFastest, mates, placeOf, stockOf, weakestOf, willAct } from './rules.js';
import type { BattleState, Scene, Side, Unit } from './types.js';

const UNKNOWN: TraitRules = {};
export const rulesOf = (unit: Unit): TraitRules => (unit.masked ? UNKNOWN : TRAITS[unit.kit].rules);
// Whoever on that side has the rule and still stands
export const bearer = ({ units }: BattleState, side: Side, rule: keyof TraitRules): Unit | undefined =>
  units.find((unit) => unit.side === side && unit.hp > 0 && rulesOf(unit)[rule] !== undefined);

// Shown each time it does something
export function traitWorks({ events }: Scene, unit: Unit) {
  unit.traitShown = true;
  events.push({ t: 'trait', unit: unit.id, name: TRAITS[unit.kit].name });
}

// Free to strike while a teammate holds the foes
export const isDrawnAway = (state: BattleState, unit: Unit) => mates(state, unit).some(({ taunting }) => taunting);
const LOW = 0.35;
const FEW = 30;
const MOMENTS: Record<HitMoment, (state: BattleState, attacker: Unit, target: Unit) => boolean> = {
  behind: (state, _, target) => willAct(state, target) || Boolean(conditionOf(target, 'spdDown')),
  acted: (state, _, target) => hasActed(state, target),
  cracked: (_, __, target) => target.broken || target.status?.kind === 'burn',
  poisoned: (_, __, target) => target.status?.kind === 'poison',
  seeded: (_, __, target) => Boolean(conditionOf(target, 'seeded')),
  fastest: (state, attacker) => isFastest(state, attacker),
  nearlyDown: (_, attacker) => attacker.hp < attacker.maxHp * LOW,
  last: ({ order }, _, target) => order.at(-1) === target.id,
  struck: ({ round }, _, target) => target.hitIn === round,
  drawn: isDrawnAway,
  drained: ({ momentum }, attacker) => momentum[foeOf(attacker.side)] < FEW,
  weather: ({ weather }) => weather !== null,
  slowed: (_, __, target) => Boolean(conditionOf(target, 'spdDown')),
};
const DAMPENED = {
  chilled: (unit: Unit) => unit.status?.kind === 'chill',
  poisoned: (unit: Unit) => unit.status?.kind === 'poison',
  marked: (unit: Unit) => Boolean(conditionOf(unit, 'marked')),
  muffled: (unit: Unit) => Boolean(conditionOf(unit, 'muffled')),
  smitten: (unit: Unit) => Boolean(conditionOf(unit, 'smitten')),
};
export const heldShare = (unit: Unit, { by, upTo, of = 'echoes' }: { by: number; upTo: number; of?: ConditionId }) => Math.min(upTo, by * stockOf(unit, of));

// A sleeper that nobody has to fear or wake
export const isOut = (unit: Unit) => unit.status?.kind === 'sleep' && !rulesOf(unit).soundSleep;
// Whose rule lets this status replace the one a foe has
export const overlaid = ({ units }: BattleState, unit: Unit, kind: StatusKind): Unit | undefined => units.find((other) => {
  const { overlays, lights } = rulesOf(other);
  const held = unit.status?.kind;
  const smokes = Boolean(lights) && held === 'burn' && kind === 'poison';
  return (smokes || (overlays?.to === kind && overlays.from === held)) && other.side !== unit.side && other.hp > 0;
});
// Where the wire of a struck unit ends
export const wiredTo = (state: BattleState, unit: Unit): Unit | undefined =>
  rulesOf(unit).wire ? weakestOf(foesOf(state, unit).filter(({ status }) => status?.kind === 'shock' || status?.kind === 'poison')) : undefined;
export const isWatched = (attacker: Unit, target: Unit) => conditionOf(target, 'marked')?.watch?.by === attacker.id;

export interface Change { unit: Unit; factor: number }
// Everything traits do to the size of a hit
export function hitChanges(state: BattleState, attacker: Unit, target: Unit): Change[] {
  const changes: Change[] = [];
  const add = (unit: Unit, factor: number) => { if (factor !== 1) changes.push({ unit, factor }); };
  const { dealsMore, streak, ripens, tune, watches } = rulesOf(attacker);
  if (dealsMore && MOMENTS[dealsMore.when](state, attacker, target)) add(attacker, 1 + dealsMore.by);
  if (streak && attacker.streak?.target === target.id) add(attacker, 1 + Math.min(streak.upTo, attacker.streak.hits * streak.by));
  if (tune) add(attacker, 1 + tune.by * stockOf(attacker, 'tune'));
  if (watches && isWatched(attacker, target) && conditionOf(target, 'marked')!.watch!.round < state.round) add(attacker, 1 + watches);
  if (ripens) add(attacker, 1 + Math.min(ripens.upTo, ripens.by * Math.max(0, state.round - 1)));
  const leader = mates(state, attacker).find((mate) => rulesOf(mate).leadsIn && placeOf(state, mate) === placeOf(state, attacker) - 1);
  if (leader) add(leader, 1 + rulesOf(leader).leadsIn!);
  const { firstHitLess, padded, curled, soundSleep } = rulesOf(target);
  if (soundSleep && target.status?.kind === 'sleep') add(target, 1 - soundSleep.less);
  if (wiredTo(state, target)) add(target, 1 - rulesOf(target).wire!);
  if (curled && isCurled(target)) add(target, 1 - curled);
  if (padded) add(target, 1 - heldShare(target, padded));
  if (firstHitLess && target.hitIn < state.round) add(target, 1 - firstHitLess);
  for (const unit of state.units) {
    if (unit.side !== target.side || unit.hp <= 0) continue;
    const { shelter, dampens, darkens } = rulesOf(unit);
    if (darkens) add(unit, 1 - darkens.by * Math.min(darkens.stars, stockOf(unit, 'echoes')));
    if (shelter && unit.id !== target.id) add(unit, 1 - shelter);
    if (dampens && DAMPENED[dampens.foes](attacker)) add(unit, 1 - dampens.by);
  }
  return changes;
}
export function attackFactor({ units }: BattleState, unit: Unit): number {
  const { rage = 0, mourning = 0 } = rulesOf(unit);
  if (!rage && !mourning) return 1;
  const quarters = Math.floor((1 - unit.hp / unit.maxHp) * 4);
  const fallen = units.filter((other) => other.side === unit.side && other.hp <= 0).length;
  return 1 + rage * quarters + mourning * fallen;
}
export const PLAIN_ATTACK: SkillEffect[] = [{ kind: 'hit', power: 1 }];
// What its hits set off by themselves, unless there is some already
export function branded(unit: Unit, target: Unit, effects: SkillEffect[]): SkillEffect[] {
  const { brands, clumsy } = rulesOf(unit);
  if (target.side === unit.side || !effects.some(({ kind }) => kind === 'hit' || kind === 'volley')) return effects;
  const isFresh = brands && target.status?.kind !== brands.status;
  return [...effects, ...(isFresh ? [{ kind: 'status' as const, ...brands, to: 'target' as const }] : []), ...(clumsy ? [{ kind: 'mishap' as const, ways: clumsy }] : [])];
}
export const tipsNow = (unit: Unit) => unit.hp <= 0 && !unit.fainted && canTip(unit);
// Someone who can take one fall back
export const undoerOf = ({ units }: BattleState, fallen: Unit): Unit | undefined =>
  units.find((unit) => unit !== fallen && unit.side === fallen.side && unit.hp > 0 && rulesOf(unit).undoes !== undefined && !unit.spent.includes('undoes'));
export const staysUp = (state: BattleState, unit: Unit) => tipsNow(unit) || (unit.hp <= 0 && undoerOf(state, unit) !== undefined);
export const canTip = (unit: Unit) => rulesOf(unit).tipsOver !== undefined && !unit.spent.includes('tipsOver');
export const isCurled = (unit: Unit) => Boolean(rulesOf(unit).curled && conditionOf(unit, 'rolling'));
export const critDamageOf = (unit: Unit) => rulesOf(unit).critDamage ?? 1.5;
export function critAgainst(attacker: Unit, target: Unit): number {
  const { critAgainst: rule } = rulesOf(attacker);
  return rule && (target.status?.kind === rule.when || conditionOf(target, 'marked')?.id === rule.when) ? rule.by : 0;
}

export function healingFactor(state: BattleState, healer: Unit, target: Unit): number {
  const { healsWounded = 0, healsInCalm = 0, healsGrow } = rulesOf(healer);
  const wounded = target.hp < target.maxHp / 2 ? healsWounded : 0;
  return 1 + wounded + (state.weather ? 0 : healsInCalm) + (healsGrow ? Math.min(healsGrow.upTo, healsGrow.by * (state.round - 1)) : 0);
}
export const tickFactor = (unit: Unit, kind: StatusKind) => rulesOf(unit).tougher?.[kind] ?? 1;
export function resists(state: BattleState, unit: Unit, bad: StatusKind | 'muffled'): Unit | undefined {
  if (rulesOf(unit).immune === bad) return unit;
  return bad === 'sleep' || bad === 'muffled' ? bearer(state, unit.side, 'clearMinds') : undefined;
}
export function statusChange(state: BattleState, unit: Unit, kind: StatusKind, by?: Unit): number {
  const [helper, gardener] = [bearer(state, unit.side, 'statusShorter'), by && bearer(state, by.side, 'poisonLonger')];
  return (kind === 'poison' && gardener ? rulesOf(gardener).poisonLonger! : 0) - (helper ? rulesOf(helper).statusShorter! : 0);
}
