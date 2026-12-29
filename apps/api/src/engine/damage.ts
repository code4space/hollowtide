import { FORGE } from '../content/bosses.js';
import { effectiveness } from '../content/elements.js';
import type { HitEffect } from '../content/effects.js';
import { REACTIONS, type ReactionDef } from '../content/reactions.js';
import { passiveShare } from '../content/skills.js';
import { RAINS } from '../content/weather.js';
import type { Element } from '@hollowtide/contracts';
import { CHAIN, linksBefore } from './chain.js';
import { quirkFactor, quirkTakes } from './quirks/read.js';
import { attackFactor, critAgainst, critDamageOf, hitChanges, isCurled, isDrawnAway, isWatched, rulesOf } from './traits.js';
import { amountOf, conditionOf, DAMAGE_SCALE, foesOf, pressureOf, speedOf, stockOf, underWeather, weatherFactor, WOUNDED_AT } from './rules.js';
import { extraChipOf, takesOf } from './sleepers/index.js';
import type { BattleState, Unit } from './types.js';

export type Blow = Omit<HitEffect, 'kind' | 'to' | 'drain' | 'splash' | 'splashInWeather' | 'hits' | 'hitsIfFaster'> & {
  element: Element;
  // Past the glass and the threads
  inside?: boolean;
  // Assists and counters keep what is stored
  borrowed?: boolean;
  // Part of a chain, and the first strike of its action
  skilled?: boolean; opens?: boolean;
};
const CRIT_CHANCE = 0.08;
export const PLUCK = { perTier: 0.04, upTo: 0.2 };
export const SIDE_HIT = 0.5;

const FOUND = 1.5;
export const effectOn = (attacker: Unit, target: Unit, blow: Pick<Blow, 'element' | 'borrowed'>) =>
  Math.max(effectiveness(blow.element, target.elements), !blow.borrowed && attacker.next?.seeks ? FOUND : 0);
export const isWeak = (attacker: Unit, target: Unit, blow: Pick<Blow, 'element' | 'borrowed'>) => effectOn(attacker, target, blow) > 1.05;
export function reactionFor(target: Unit, element: Element): ReactionDef | null {
  const reaction = target.status && REACTIONS[target.status.kind];
  return reaction?.trigger === element ? reaction : null;
}

// The furnace only changes its own beast
function forgeOf({ boss }: BattleState, unit: Unit) {
  if (boss?.rule !== 'forgeCycle' || boss.lead !== unit.id) return null;
  return boss.flipped ? FORGE.tempered : FORGE.molten;
}
const pluckOf = (attacker: Unit, target: Unit) => (attacker.young ? 1 + Math.min(PLUCK.upTo, Math.max(0, target.tier - attacker.tier) * PLUCK.perTier) : 1);
const bonusApplies = (state: BattleState, attacker: Unit, target: Unit, { when }: NonNullable<Blow['bonus']>) =>
  when === 'drawn' ? isDrawnAway(state, attacker) : when === 'risen' ? attacker.spent.includes('tipsOver') : when === 'wounded' ? target.hp < target.maxHp * WOUNDED_AT : target.status?.kind === when;
export const countWith = (units: Unit[], kind: string) => units.filter(({ status }) => status?.kind === kind).length;

export const attackOf = (state: BattleState, unit: Unit) =>
  unit.atk * (unit.status?.kind === 'burn' ? 0.85 : 1) * (1 + amountOf(unit, 'atkUp') - amountOf(unit, 'atkDown')) * attackFactor(state, unit);
const storedFor = (attacker: Unit, { borrowed }: Blow) => (borrowed ? null : attacker.next);
// Smitten foes go easy on one of us
const fondness = (attacker: Unit, target: Unit) => (conditionOf(attacker, 'smitten')?.by === target.id ? amountOf(attacker, 'smitten') : 0);
// The glass meets a hit first, the threads what is left of it
export function screensOf({ units }: BattleState, target: Unit) {
  const pane = units.find((unit) => unit.side === target.side && unit.hp > 0 && conditionOf(unit, 'glass'));
  const [glass, threads] = [pane ? amountOf(pane, 'glass') : 0, amountOf(target, 'threads')];
  return { pane, glass, threads, lands: (1 - glass) * (1 - threads) };
}
const defenceOf = (unit: Unit) => unit.def * (1 + amountOf(unit, 'defUp') - amountOf(unit, 'defDown'));

// A share of the whole body, whatever its defence
export const crushOn = (target: Unit, share: number) => target.maxHp * share * (1 - amountOf(target, 'braced')) * (1 - amountOf(target, 'guarded'));

// Hard to get away in water
const isWading = (state: BattleState, unit: Unit) => underWeather(state, 'springTide') && (unit.status?.kind === 'chill' || conditionOf(unit, 'spdDown') !== undefined);

const mostOf = (state: BattleState, target: Unit, share: number) =>
  target.maxHp * share * (1 - amountOf(target, 'braced')) * (1 - amountOf(target, 'guarded')) * (1 + pressureOf(state));
// One hit before luck, the same for battle, AI and forecast
export function expectedDamage(state: BattleState, attacker: Unit, target: Unit, blow: Blow): number {
  const attack = blow.uses === 'def' ? defenceOf(attacker) : attackOf(state, attacker);
  const ignored = blow.ignoresIfDrawn && isDrawnAway(state, attacker) ? blow.ignoresIfDrawn : blow.ignoreDefence ?? 0;
  const defence = defenceOf(target) * (1 - ignored);
  const effect = effectOn(attacker, target, blow);
  let damage = DAMAGE_SCALE * blow.power * attack * (attack / (attack + defence)) * effect * weatherFactor(state, blow.element);
  damage *= (1 + amountOf(target, 'marked')) * (1 - amountOf(target, 'guarded')) * (1 + amountOf(attacker, 'pressed')) * (1 - amountOf(target, 'braced')) * (1 + pressureOf(state)) * pluckOf(attacker, target) * quirkFactor(state, attacker) * quirkTakes(target);
  if (blow.bonus && bonusApplies(state, attacker, target, blow.bonus)) damage *= 1 + blow.bonus.by;
  if (blow.skilled) damage *= 1 + CHAIN.each * linksBefore(state, attacker, target);
  if (blow.perFoe) damage *= 1 + blow.perFoe.by * countWith(foesOf(state, attacker), blow.perFoe.status);
  if (blow.perHeld) damage *= 1 + blow.perHeld * stockOf(attacker, 'echoes');
  if (blow.perStack) damage *= 1 + blow.perStack.by * stockOf(attacker, blow.perStack.of);
  if (blow.roll) damage *= 1 + blow.roll * amountOf(attacker, 'rolling');
  damage *= 1 - fondness(attacker, target);
  damage *= 1 + (storedFor(attacker, blow)?.power ?? 0);
  damage *= 1 + (reactionFor(target, blow.element)?.more ?? 0);
  if (attacker.role === 'Combat' && effect > 1.05) damage *= 1 + passiveShare('Combat', attacker.perks?.passive);
  if (target.role === 'Tanker') damage *= 1 - passiveShare('Tanker', target.perks?.passive);
  if (target.broken) damage *= 1.4;
  if (isWading(state, target)) damage *= 1 + RAINS.wading;
  for (const { factor } of hitChanges(state, attacker, target)) damage *= factor;
  if (blow.spendsBarrier) damage += attacker.barrier;
  damage += storedFor(attacker, blow)?.carries ?? 0;
  if (blow.most) damage = Math.min(damage, mostOf(state, target, blow.most));
  if (!blow.inside) damage *= screensOf(state, target).lands;
  return damage * (forgeOf(state, attacker)?.deals ?? 1) * (forgeOf(state, target)?.takes ?? 1) * takesOf(state, attacker, target);
}

export function critChance(state: BattleState, attacker: Unit, target: Unit, blow: Blow): number {
  if (storedFor(attacker, blow)?.crit || (blow.ignoresIfDrawn && isDrawnAway(state, attacker)) || (blow.sureIfMarked && conditionOf(target, 'marked'))) return 1;
  return Math.min(1, CRIT_CHANCE + (blow.critBonus ?? 0) + (underWeather(state, 'thunderhead') ? RAINS.crit : 0) + critAgainst(attacker, target));
}
export const averageDamage = (state: BattleState, attacker: Unit, target: Unit, blow: Blow) =>
  expectedDamage(state, attacker, target, blow) * (1 + critChance(state, attacker, target, blow) * (critDamageOf(attacker) - 1));

export const seesThrough = (attacker: Unit, target: Unit) => target.conditions.some(({ keen, by }) => keen && by === attacker.id);
export function slipChance(attacker: Unit, target: Unit): number {
  if (seesThrough(attacker, target) || isWatched(attacker, target) || rulesOf(attacker).unerring) return 0;
  return Math.min(0.75, amountOf(target, 'evasion'));
}
export const chipOf = (state: BattleState, attacker: Unit, target: Unit, blow: Blow) => isCurled(target) ? 0 : fullChipOf(state, attacker, target, blow);
export const fullChipOf = (state: BattleState, attacker: Unit, target: Unit, blow: Blow) =>
  (isWeak(attacker, target, blow) ? 1 : 0) + (blow.opens && linksBefore(state, attacker, target) >= CHAIN.cracksFrom ? 1 : 0) + (blow.guardDamage ?? 0) + (storedFor(attacker, blow)?.guard ?? 0) + (reactionFor(target, blow.element)?.id === 'shatter' ? 1 : 0) + extraChipOf(state, attacker, target);

// Every strike of one action, extra ones from Focus included
export function strikesOf(attacker: Unit, target: Unit, { hits = 1, hitsIfFaster = 0, power, side = 1 }: HitEffect): number[] {
  const count = hits + (hitsIfFaster && speedOf(attacker) > speedOf(target) ? hitsIfFaster : 0);
  return [...Array<number>(count).fill(power), ...Array<number>(attacker.next?.hits ?? 0).fill(SIDE_HIT * side)];
}
export const blowOf = ({ kind: _, to: _to, hits: _hits, hitsIfFaster: _faster, side: _side, drain: _drain, splash: _splash, splashInWeather: _wide, ...blow }: HitEffect, element: Element, power: number, skilled = false): Blow => ({ ...blow, element, power, ...(skilled && { skilled, opens: true }) });
// The tune goes on while the strikes land
function nextNote(unit: Unit): Unit['conditions'] {
  const { tune } = rulesOf(unit);
  if (!tune) return unit.conditions;
  const notes = Math.min(tune.upTo, stockOf(unit, 'tune') + 1);
  return [...unit.conditions.filter(({ id }) => id !== 'tune'), { id: 'tune', turns: 0, amount: tune.by, since: 0, by: unit.id, stock: notes }];
}
// All strikes of one action, each a little different
export function averageOf(state: BattleState, attacker: Unit, target: Unit, hit: HitEffect, element: Element, boost: number, skilled = false): number {
  let [striker, struck] = [attacker, target];
  let total = 0;
  for (const power of strikesOf(attacker, target, hit)) {
    total += averageDamage(state, striker, struck, blowOf(hit, element, power * boost, skilled));
    const { streak, next } = striker;
    striker = { ...striker, conditions: nextNote(striker), next: next && { ...next, crit: false, guard: 0, seeks: false, carries: 0 }, streak: { target: target.id, hits: streak?.target === target.id ? streak.hits + 1 : 1 } };
    if (reactionFor(struck, element)) struck = { ...struck, status: null };
  }
  return total;
}
// Linked teams split what lands
export function sharedBy(state: BattleState, target: Unit): { group: Unit[]; share: number } {
  const link = conditionOf(target, 'linked');
  const group = link ? state.units.filter((u) => u.side === target.side && u.hp > 0 && conditionOf(u, 'linked')) : [];
  return group.length > 1 ? { group, share: (1 - link!.amount) / group.length } : { group: [target], share: 1 };
}
