import { COATS, CONDITIONS, FUSE_GROWS } from '../../content/conditions.js';
import type { ConditionEffect } from '../../content/effects.js';
import { applyCondition, cure, endConditions, isBoon, isBurden, takeBoon } from '../ailments.js';
import { averageDamage } from '../damage.js';
import { alive, conditionOf, elementOf, foesOf, stockOf, weakestOf } from '../rules.js';
import { PER_MOMENTUM } from '../foresight.js';
import { resists, rulesOf } from '../traits.js';
import type { Condition, Unit } from '../types.js';
import { dropBarrier, heal, isClosed, raiseBarrier } from '../vitals.js';
import { missing, reached, receivers, sum, type Plan, type Rule } from './kinds.js';

const LONGEST = 2.5;

// How much one condition does to its bearer, good or bad
function size(plan: Plan, unit: Unit, { id, turns, amount = CONDITIONS[id].amount, readies }: ConditionEffect): number {
  const { state, user, sight, boost } = plan;
  const power = amount * boost;
  const span = Math.min(LONGEST, Math.max(1, turns));
  const coat = COATS[id];
  if (coat) return power * Math.min(1.5, sight.hitsOn(unit) * span) * (coat === 'chill' ? 0.07 : 0.13);
  switch (id) {
    case 'atkUp': case 'atkDown': return sight.output(unit) * power * 1.25 * span;
    case 'defUp': return sight.threat(unit) * power * 0.5 * span;
    case 'defDown': return sight.pressureOn(unit) * power * 0.5 * span;
    case 'spdUp': case 'spdDown': return 0.02 * span;
    case 'regen': return Math.min(missing(unit) + sight.threat(unit) * turns, power * turns) * 0.75;
    case 'thorns': return sight.threat(unit) * power * span;
    case 'glare': return 0.05 * Math.min(2, sight.hitsOn(unit) * span);
    case 'marked': return sight.pressureOn(unit) * power * span * 0.65 + (unit.side === user.side ? 0 : sight.callWorth(unit));
    case 'evasion': {
      const slips = sight.hitsOn(unit) * power;
      return sight.threat(unit) * power * span + (readies ? sight.output(unit) * 0.4 * Math.min(1, slips) : 0) + slips * (rulesOf(unit).slipGives ?? 0) * PER_MOMENTUM;
    }
    case 'guarded': case 'braced': return sight.threat(unit) * power * span;
    case 'pressed': return sight.output(unit) * power * 1.25;
    case 'linked': return sight.threat(unit) * power * span + (sight.threat(unit) > unit.hp / unit.maxHp ? 0.12 : 0.01);
    case 'mirror': return (Math.min(1, sight.hitsOn(unit)) * sight.threat(unit) * power) / Math.max(1, sight.hitsOn(unit));
    case 'counter': return Math.min(2.5, sight.hitsOn(unit) * span) * sight.output(unit) * power * 0.3;
    case 'seeded': return power * turns * 2 * sight.stays(unit, turns / 2);
    case 'fuse': return sight.share(unit, averageDamage(state, user, unit, { element: elementOf(user), power: power + FUSE_GROWS * alive(state, user.side).length, borrowed: true })) * (foesOf(state, user).length > 1 ? 0.8 : sight.stays(unit, 1) * 0.8);
    case 'muffled': return unit.skills.some(({ cooldown }) => cooldown <= 1) ? 0.03 + sight.output(unit) * (unit.intent?.action.type === 'skill' ? 0.5 : 0.2) : 0.01;
    case 'smitten': return sight.output(unit) * power * span * (unit.luredTo === user.id ? 0.8 : 0.4);
    // Caught now, and handed back later
    case 'threads': return sight.threat(unit) * power * span * 1.7;
    case 'tucked': return Math.min(missing(unit) + sight.threat(unit), power) * 0.8;
    // Weighs more where somebody could have helped
    case 'closed': return 0.02 + 0.06 * Number(unit.role === 'Support') + 0.03 * Number(unit.role === 'Tanker') + missing(unit) * 0.05;
    case 'withered': return 0.02 + 0.04 * foesOf(state, user).filter(({ role }) => role === 'Support').length;
    default: return 0;
  }
}

export const conditionRule: Rule<'condition'> = {
  apply: (cast, effect) => { for (const unit of reached(cast, effect.to)) applyCondition(cast.scene, unit, effect, cast.user, cast.boost); },
  worth: (plan, effect) => sum(receivers(plan.state, plan, effect.to), (unit) => {
    if (effect.id === 'muffled' && resists(plan.state, unit, 'muffled')) return 0;
    const { good, bound } = CONDITIONS[effect.id];
    if (good && !bound && isClosed(unit)) return 0;
    const helps = good === (unit.side === plan.user.side);
    return size(plan, unit, effect) * (conditionOf(unit, effect.id) ? 0.15 : 1) * (helps ? 1 : -0.7);
  }),
};
export const stripRule: Rule<'strip'> = {
  apply: (cast, { to }) => {
    for (const unit of reached(cast, to ?? 'target')) { dropBarrier(cast.scene, unit); takeBoon(cast.scene, unit); }
  },
  worth: ({ state, user, target }, { to }) => sum(receivers(state, { user, target }, to ?? 'target'), (unit) => (unit.barrier / unit.maxHp) * 0.8 + (unit.conditions.some(isBoon) ? 0.06 : 0)),
};
export const stealRule: Rule<'steal'> = {
  apply: ({ scene, user, target, dodged }, { what }) => {
    if (dodged || user.hp <= 0) return;
    if (what === 'barrier') return raiseBarrier(scene, user, dropBarrier(scene, target));
    const boon = takeBoon(scene, target);
    if (!boon) return;
    // Its threads have just paid out
    const stock = boon.id === 'threads' ? 0 : boon.stock;
    applyCondition(scene, user, { ...boon, stock, turns: Math.max(1, boon.turns) }, user);
  },
  worth: ({ target }, { what }) => (what === 'barrier' ? (target.barrier / target.maxHp) * 1.3 : target.conditions.some(isBoon) ? 0.12 : 0),
};
// Friends lose the bad first, foes the good
function morselOf(user: Unit, target: Unit): 'status' | Condition | null {
  const status = target.status ? 'status' as const : null;
  const [boon, burden] = [target.conditions.find(isBoon), target.conditions.find(isBurden)];
  return (target.side === user.side ? status ?? burden ?? boon : boon ?? status ?? burden) ?? null;
}
const PER_ECHO = 0.07;
const mostKept = (user: Unit) => rulesOf(user).darkens?.stars ?? Infinity;
export const swallowRule: Rule<'swallow'> = {
  apply: ({ scene, user, target }, { hands }) => {
    const morsel = morselOf(user, target);
    if (!morsel) return;
    if (morsel === 'status') cure(scene, target);
    else endConditions(scene, target, (condition) => condition === morsel);
    applyCondition(scene, user, { id: 'echoes', turns: 0, stock: Math.min(mostKept(user), stockOf(user, 'echoes') + 1) }, user);
    if (!hands || morsel === 'status' || !isBoon(morsel) || target.side === user.side) return;
    const friend = weakestOf(alive(scene.state, user.side))!;
    applyCondition(scene, friend, { ...morsel, stock: 0, turns: Math.max(1, morsel.turns) }, user);
  },
  worth: ({ user, target, sight }, { hands }) => {
    const morsel = morselOf(user, target);
    if (!morsel) return 0;
    const kept = target.side === user.side ? 1 : -1;
    const star = stockOf(user, 'echoes') < mostKept(user) ? PER_ECHO : 0;
    if (morsel === 'status') return star + kept * sight.statusWorth(target, target.status!.kind) * 0.7;
    return star + kept * (isBurden(morsel) ? 0.1 : -0.12) + (hands && isBoon(morsel) && kept < 0 ? 0.08 : 0);
  },
};
export const releaseRule: Rule<'release'> = {
  apply: ({ scene, user }) => endConditions(scene, user, ({ id }) => id === 'echoes'),
  worth: ({ user }) => -0.02 * stockOf(user, 'echoes'),
};
export const devourRule: Rule<'devour'> = {
  apply: ({ scene, user, target }) => { const eaten = dropBarrier(scene, target); if (eaten) heal(scene, user, eaten); },
  worth: ({ user, target }) => (target.barrier / target.maxHp) * 0.8 + Math.min(missing(user), target.barrier / user.maxHp) * 0.8,
};
