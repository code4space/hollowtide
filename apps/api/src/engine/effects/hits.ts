import type { HitEffect } from '../../content/effects.js';
import { REACTION_MOMENTUM, SPLASH_OF_CONDUCT } from '../../content/reactions.js';
import { canSuffer, cure, tickAmount } from '../ailments.js';
import { averageDamage, averageOf, blowOf, chipOf, isWeak, reactionFor, sharedBy, slipChance, strikesOf, type Blow } from '../damage.js';
import { weaknessHit } from '../bosses.js';
import { addLink } from '../chain.js';
import { alive, amountOf, conditionOf, elementOf, foesOf, leads, lostSince, mates } from '../rules.js';
import { bearer, canTip, rulesOf } from '../traits.js';
import { counter, strike } from '../strike.js';
import { PER_MOMENTUM } from '../foresight.js';
import { quirkGain } from '../quirks/worth.js';
import { dropBarrier, heal, loseHealth, MOMENTUM, spendOpening } from '../vitals.js';
import { missing, sum, type Cast, type EffectOf, type Plan, type Rule, type Worth } from './kinds.js';

const splashOf = ({ weather }: Plan['state'], { splash = 0, splashInWeather }: HitEffect) => (splashInWeather && !weather ? 0 : splash);

function land(cast: Cast, effect: HitEffect) {
  const { scene, user, target, element, boost } = cast;
  const targets = effect.to === 'foes' ? foesOf(scene.state, user) : [target];
  let dealt = 0;
  let landed = false;
  for (const foe of targets) {
    let struck = false;
    for (const [i, power] of strikesOf(user, foe, effect).entries()) {
      if (foe.hp <= 0 || user.hp <= 0) break;
      const result = strike(scene, user, foe, { ...blowOf(effect, element, power * boost, cast.skilled), ...(i && { opens: false }) });
      if (effect.spendsBarrier) dropBarrier(scene, user);
      if (!result) continue;
      struck = true;
      dealt += result.damage;
      if (result.weak) weaknessHit(scene, user);
      spendOpening(user);
    }
    if (struck && cast.skilled) addLink(scene, user, foe);
    if (struck) counter(scene, user, foe);
    landed ||= struck;
  }
  user.next = null;
  if (effect.to !== 'foes') cast.dodged = !landed;
  if (!dealt) return;
  const splash = splashOf(scene.state, effect);
  if (splash) for (const foe of foesOf(scene.state, user)) if (!targets.includes(foe)) loseHealth(scene, foe, dealt * splash, { source: 'splash', by: user });
  if (effect.drain && user.hp > 0) heal(scene, user, dealt * effect.drain);
}

const PER_CHIP = 0.04;
const FEEDS_A_DREAM = 0.08;
// Everything one hit is good for, beside its damage
export function sideWorth({ state, user, sight }: Plan, foe: Unit, blow: Blow, damage: number, strikes = 1): number {
  const others = foesOf(state, user).filter((other) => other !== foe);
  const reaction = reactionFor(foe, blow.element);
  let score = 0;
  const chip = foe.broken ? 0 : chipOf(state, user, foe, blow) * strikes;
  if (chip < foe.guard) score += chip * PER_CHIP;
  else if (chip) score += 0.12 + sight.output(foe) * 0.7 + (leads(state, foe) && state.boss?.omen ? 0.5 : 0);
  if (isWeak(user, foe, blow)) score += MOMENTUM.weakHit * PER_MOMENTUM * strikes;
  if (reaction) {
    score += REACTION_MOMENTUM * PER_MOMENTUM;
    if (reaction.id === 'wildfire') score += sum(others.filter(({ status }) => !status), (other) => sight.statusWorth(other, 'burn'));
    if (reaction.id === 'conduct') score += sum(others, (other) => sight.share(other, damage * SPLASH_OF_CONDUCT));
    if (reaction.id === 'flashpoint') score += sight.share(foe, foe.status!.turns * tickAmount(state, foe, 'poison')) * 0.5;
    if (reaction.id === 'rudeAwakening') score += sight.pressureOn(foe) * 0.2;
  }
  const { cues, chance } = state.setUps?.[user.side] ?? { cues: [], chance: 0 };
  for (const cue of cues) score += (chance / cues.length) * (cue === 'marked' ? sight.markWorth(foe) : canSuffer(state, foe, cue) ? sight.statusWorth(foe, cue) : 0);
  // Better let it sleep
  if (foe.status?.kind === 'sleep' && !bearer(state, user.side, 'deepSleep')) score -= rulesOf(foe).soundSleep ? FEEDS_A_DREAM : sight.output(foe) * 0.9;
  return score;
}
type Unit = Plan['user'];
function hitWorth(plan: Plan, foe: Unit, effect: HitEffect): Worth {
  const { state, user, element, boost, sight, skilled } = plan;
  const blow = blowOf(effect, element, effect.power * boost, skilled);
  const lands = 1 - slipChance(user, foe);
  const { group, share } = sharedBy(state, foe);
  const damage = averageOf(state, user, foe, effect, element, boost, skilled) * share;
  const health = foe.hp + (effect.piercing ? 0 : foe.barrier);
  const fells = damage >= health && !foe.anchored && !canTip(foe);
  const splash = splashOf(state, effect);
  let score = sight.share(foe, Math.min(damage, health - (foe.anchored ? 1 : 0)) + damage * (group.length - 1)) + (splash ? sum(foesOf(state, user).filter((other) => other !== foe), (other) => sight.share(other, damage * splash)) : 0);
  if (effect.drain) score += Math.min(missing(user), (effect.drain * damage) / user.maxHp) * 0.8;
  const returned = amountOf(foe, 'thorns') + amountOf(foe, 'mirror');
  score -= ((returned * damage) / user.maxHp) * 0.8 + (conditionOf(foe, 'counter') ? sight.output(foe) * 0.6 : 0);
  if (effect.spendsBarrier) score -= (user.barrier / user.maxHp) * 0.5;
  if (sight.planning) score += missing(foe) * 0.08 + (fells ? 0.12 + sight.output(foe) * 1.2 : sideWorth(plan, foe, blow, damage));
  else if (fells) score += 0.1;
  if (sight.planning) score += quirkGain(plan, foe, { damage: Math.max(0, damage - (effect.piercing ? 0 : foe.barrier)), fells, breaks: !foe.broken && chipOf(state, user, foe, blow) >= foe.guard });
  return { damage: damage * lands, score: score * lands };
}

export const hitRule: Rule<'hit'> = {
  apply: land,
  worth: (plan, effect) => (effect.to === 'foes' ? foesOf(plan.state, plan.user) : [plan.target]).map((foe) => hitWorth(plan, foe, effect))
    .reduce((a, b) => ({ score: a.score + b.score, damage: a.damage + b.damage }), { score: 0, damage: 0 }),
};
// Everyone goes harder for a lit target
const together = (target: Unit, { power, ifMarked }: EffectOf<'assist'>) => (conditionOf(target, 'marked') ? ifMarked : power);
export const assistRule: Rule<'assist'> = {
  apply: ({ scene, user, target, boost }, effect) => {
    const power = together(target, effect);
    for (const mate of mates(scene.state, user)) if (target.hp > 0 && mate.hp > 0 && mate.status?.kind !== 'sleep' && !mate.broken) strike(scene, mate, target, { element: elementOf(mate), power: power * boost, borrowed: true }, { source: 'assist', answered: false });
  },
  worth: ({ state, user, target, boost, sight }, effect) => {
    const power = together(target, effect);
    const damage = sum(mates(state, user), (mate) => averageDamage(state, mate, target, { element: elementOf(mate), power: power * boost, borrowed: true }));
    return { damage, score: sight.share(target, Math.min(damage, target.hp)) };
  },
};
export const recoilRule: Rule<'recoil'> = {
  apply: ({ scene, user }, { share }) => {
    const cost = Math.min(user.hp - 1, Math.round(user.maxHp * share));
    if (cost > 0) loseHealth(scene, user, cost, { source: 'recoil', by: user, piercing: true });
  },
  worth: ({ user }, { share }) => -share * (user.hp <= user.maxHp * (share + 0.12) ? 2.5 : 0.8),
};
// A burn that is put out hits its bearer
export const douseRule: Rule<'douse'> = {
  apply: ({ scene, user, element, boost }, { status, power }) => {
    const bearers = scene.state.units.filter((unit) => unit.hp > 0 && unit.status?.kind === status);
    for (const unit of bearers) {
      // Shared damage may fell the next one
      if (unit.hp <= 0) continue;
      cure(scene, unit);
      if (unit.side !== user.side && user.hp > 0) strike(scene, user, unit, { element, power: power * boost });
    }
    user.next = null;
  },
  worth: ({ state, user, element, boost, sight }, { status, power }) => {
    const bearers = foesOf(state, user).filter((foe) => foe.status?.kind === status);
    const damage = sum(bearers, (foe) => averageDamage(state, user, foe, { element, power: power * boost }));
    return { damage, score: sum(bearers, (foe) => sight.share(foe, Math.min(foe.hp, averageDamage(state, user, foe, { element, power: power * boost }))) - 0.05) };
  },
};
// What was done to the team, shared out among those who did it
const owed = (state: Plan['state'], user: Unit) => sum(alive(state, user.side), (unit) => lostSince(unit, user.actedAt));
export const repayRule: Rule<'repay'> = {
  apply: ({ scene, user, boost }, { share }) => {
    const debt = owed(scene.state, user) * share * boost;
    const foes = foesOf(scene.state, user);
    if (debt >= 1) for (const foe of foes) loseHealth(scene, foe, debt / foes.length, { source: 'link', by: user });
  },
  worth: ({ state, user, boost, sight }, { share }) => {
    const damage = owed(state, user) * share * boost;
    const foes = foesOf(state, user);
    return { damage, score: sum(foes, (foe) => sight.share(foe, Math.min(foe.hp, damage / foes.length))) };
  },
};
