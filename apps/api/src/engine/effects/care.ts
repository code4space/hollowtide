import { applyCondition, cleanse, endConditions, isBurden } from '../ailments.js';
import { countWith } from '../damage.js';
import { barrierFor, conditionOf, foesOf, lostSince, mates, stockOf, weakestOf, willAct } from '../rules.js';
import { addBarrier, dropBarrier, heal, healAmount, isClosed, raiseBarrier, restoreGuard, stand } from '../vitals.js';
import type { PerFoe } from '../../content/effects.js';
import type { BattleState, Unit } from '../types.js';
import { missing, reached, receivers, sum, type EffectOf, type Plan, type Rule } from './kinds.js';
import { perStackOf } from './stocks.js';

const perFoeOf = (state: BattleState, user: Unit, perFoe?: PerFoe) => (perFoe ? perFoe.by * countWith(foesOf(state, user), perFoe.status) : 0);
// Saving someone who is low counts for more
const relief = ({ state, user, sight }: Plan, unit: Unit, amount: number) => {
  const restored = Math.min(missing(unit), healAmount(state, unit, amount, user) / unit.maxHp);
  const danger = sight.planning && sight.threat(unit) > unit.hp / unit.maxHp ? 1.7 : missing(unit) > 0.5 ? 1.3 : 0.85;
  return restored * danger;
};
export const shieldWorth = ({ sight }: Pick<Plan, 'sight'>, unit: Unit, amount: number) => {
  if (isClosed(unit)) return 0;
  const share = amount / unit.maxHp;
  const useful = Math.min(share, Math.max(0, sight.threat(unit) * 1.4 - unit.barrier / unit.maxHp));
  return useful * 0.85 + share * 0.08;
};

const healShare = (state: BattleState, user: Unit, { share, perFoe, perHeld = 0, perStack }: EffectOf<'heal'>) =>
  share + perFoeOf(state, user, perFoe) + perHeld * stockOf(user, 'echoes') + perStackOf(user, perStack);
export const healRule: Rule<'heal'> = {
  apply: (cast, effect) => {
    const { to, spills } = effect;
    const { scene, user, boost } = cast;
    const amount = healShare(scene.state, user, effect) * boost;
    if (!amount) return;
    for (const unit of reached(cast, to)) {
      const over = heal(scene, unit, unit.maxHp * amount, user);
      if (spills && over) raiseBarrier(scene, unit, over, user);
    }
  },
  worth: (plan, effect) => {
    const { to, spills } = effect;
    const amount = healShare(plan.state, plan.user, effect) * plan.boost;
    return sum(receivers(plan.state, plan, to), (unit) => relief(plan, unit, unit.maxHp * amount)
      + (spills ? shieldWorth(plan, unit, Math.max(0, healAmount(plan.state, unit, unit.maxHp * amount, plan.user) - (unit.maxHp - unit.hp))) : 0));
  },
};
export const restoreRule: Rule<'restore'> = {
  apply: (cast, { share, to }) => { for (const unit of reached(cast, to)) heal(cast.scene, unit, lostSince(unit, cast.user.actedAt) * share * cast.boost, cast.user); },
  worth: (plan, { share, to }) => sum(receivers(plan.state, plan, to), (unit) => relief(plan, unit, lostSince(unit, plan.user.actedAt) * share * plan.boost)),
};
const barrierScale = (state: BattleState, user: Unit, { scale, perFoe, perStack }: EffectOf<'barrier'>) => scale * (1 + perFoeOf(state, user, perFoe) + perStackOf(user, perStack));
export const barrierRule: Rule<'barrier'> = {
  apply: (cast, effect) => { for (const unit of reached(cast, effect.to)) addBarrier(cast.scene, unit, barrierScale(cast.scene.state, cast.user, effect) * cast.boost, cast.user); },
  worth: (plan, effect) =>
    sum(receivers(plan.state, plan, effect.to), (unit) => shieldWorth(plan, unit, barrierFor(plan.state, unit) * barrierScale(plan.state, plan.user, effect) * plan.boost)),
};
export const mendRule: Rule<'mend'> = {
  apply: (cast, { guard, to }) => {
    for (const unit of reached(cast, to)) {
      if (unit.broken) stand(cast.scene, unit);
      if (unit.guard < unit.maxGuard) restoreGuard(cast.scene, unit, unit.guard + guard);
    }
  },
  worth: ({ state, user, target, sight }, { guard, to }) => sum(receivers(state, { user, target }, to), (unit) =>
    (unit.broken && willAct(state, unit) ? sight.output(unit) : 0) + (unit.broken ? sight.threat(unit) * 0.4 : 0) + Math.min(guard, unit.maxGuard - unit.guard) * 0.03),
};
export const cureRule: Rule<'cure'> = {
  apply: (cast, { to }) => { for (const unit of reached(cast, to)) cleanse(cast.scene, unit); },
  worth: ({ state, user, target, sight }, { to }) => sum(receivers(state, { user, target }, to), (unit) =>
    (unit.status ? 0.05 + sight.statusWorth(unit, unit.status.kind) * 0.6 : 0) + unit.conditions.filter(isBurden).length * 0.05),
};

const STRING_USE = 0.5;
export const tieRule: Rule<'tie'> = {
  apply: ({ scene, user, target }, { share, turns }) => {
    const friend = weakestOf(mates(scene.state, target));
    if (!friend) return;
    // One string for each
    for (const end of [target, friend]) endConditions(scene, end, ({ id }) => id === 'heartstring');
    applyCondition(scene, target, { id: 'heartstring', turns, amount: share, tied: friend.id }, user);
    applyCondition(scene, friend, { id: 'heartstring', turns, amount: share, tied: target.id }, user);
  },
  worth: ({ state, target, sight }, { share }) => {
    const friend = weakestOf(mates(state, target));
    if (!friend) return 0;
    const need = Math.min(0.6, sum([target, friend], (unit) => missing(unit) + sight.threat(unit)) / 2);
    return need * share * STRING_USE * (conditionOf(target, 'heartstring')?.tied === friend.id ? 0.15 : 1);
  },
};
const givenBy = ({ state, user, boost }: Pick<Plan, 'state' | 'user' | 'boost'>, { scale }: EffectOf<'give'>) => user.barrier + barrierFor(state, user) * scale * boost;
export const giveRule: Rule<'give'> = {
  apply: (cast, effect) => {
    const { scene, user, boost } = cast;
    const others = reached(cast, effect.to).filter((unit) => unit !== user);
    if (!others.length) return addBarrier(scene, user, effect.scale * boost);
    const whole = givenBy({ state: scene.state, user, boost }, effect);
    dropBarrier(scene, user);
    for (const mate of others) raiseBarrier(scene, mate, whole * effect.share, user);
  },
  worth: (plan, effect) => {
    const { state, user } = plan;
    const others = receivers(state, plan, effect.to).filter((unit) => unit !== user);
    if (!others.length) return shieldWorth(plan, user, givenBy(plan, effect) - user.barrier);
    // Two shields are rarely both hit
    const shields = sum(others, (mate) => shieldWorth(plan, mate, givenBy(plan, effect) * effect.share)) / others.length ** 0.7;
    return shields * 0.75 - (user.barrier / user.maxHp) * 0.7;
  },
};
export const glassRule: Rule<'glass'> = {
  apply: ({ scene, user, boost }, { share, scale, turns }) =>
    applyCondition(scene, user, { id: 'glass', turns, amount: share, stock: Math.round(user.maxHp * scale * boost) }, user),
  worth: ({ state, user, boost, sight }, { share, scale, turns }) => {
    const team = [user, ...mates(state, user)];
    const caught = sum(team, (unit) => sight.threat(unit)) * share * Math.min(2, turns);
    const fresh = Math.max(0, (user.maxHp * scale * boost - stockOf(user, 'glass')) / user.maxHp);
    return Math.min(caught, fresh) * 0.8 + fresh * 0.1;
  },
};
