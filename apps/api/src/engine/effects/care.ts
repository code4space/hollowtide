import { cleanse, isGood } from '../ailments.js';
import { countWith } from '../damage.js';
import { barrierFor, foesOf, lostSince, willAct } from '../rules.js';
import { addBarrier, heal, healAmount, raiseBarrier, restoreGuard, stand } from '../vitals.js';
import type { PerFoe } from '../../content/effects.js';
import type { BattleState, Unit } from '../types.js';
import { missing, reached, receivers, sum, type Plan, type Rule } from './kinds.js';

const perFoeOf = (state: BattleState, user: Unit, perFoe?: PerFoe) => (perFoe ? perFoe.by * countWith(foesOf(state, user), perFoe.status) : 0);
// Saving someone who is low counts for more
const relief = ({ state, user, sight }: Plan, unit: Unit, amount: number) => {
  const restored = Math.min(missing(unit), healAmount(state, unit, amount, user) / unit.maxHp);
  const danger = sight.planning && sight.threat(unit) > unit.hp / unit.maxHp ? 1.7 : missing(unit) > 0.5 ? 1.3 : 0.85;
  return restored * danger;
};
export const shieldWorth = ({ sight }: Pick<Plan, 'sight'>, unit: Unit, amount: number) => {
  const share = amount / unit.maxHp;
  const useful = Math.min(share, Math.max(0, sight.threat(unit) * 1.4 - unit.barrier / unit.maxHp));
  return useful * 0.85 + share * 0.08;
};

export const healRule: Rule<'heal'> = {
  apply: (cast, { share, to, spills, perFoe }) => {
    const { scene, user, boost } = cast;
    const amount = (share + perFoeOf(scene.state, user, perFoe)) * boost;
    if (!amount) return;
    for (const unit of reached(cast, to)) {
      const over = heal(scene, unit, unit.maxHp * amount, user);
      if (spills && over) raiseBarrier(scene, unit, over, user);
    }
  },
  worth: (plan, { share, to, spills, perFoe }) => {
    const amount = (share + perFoeOf(plan.state, plan.user, perFoe)) * plan.boost;
    return sum(receivers(plan.state, plan, to), (unit) => relief(plan, unit, unit.maxHp * amount)
      + (spills ? shieldWorth(plan, unit, Math.max(0, healAmount(plan.state, unit, unit.maxHp * amount, plan.user) - (unit.maxHp - unit.hp))) : 0));
  },
};
export const restoreRule: Rule<'restore'> = {
  apply: (cast, { share, to }) => { for (const unit of reached(cast, to)) heal(cast.scene, unit, lostSince(unit, cast.user.actedAt) * share * cast.boost, cast.user); },
  worth: (plan, { share, to }) => sum(receivers(plan.state, plan, to), (unit) => relief(plan, unit, lostSince(unit, plan.user.actedAt) * share * plan.boost)),
};
export const barrierRule: Rule<'barrier'> = {
  apply: (cast, { scale, to, perFoe }) => { for (const unit of reached(cast, to)) addBarrier(cast.scene, unit, scale * cast.boost * (1 + perFoeOf(cast.scene.state, cast.user, perFoe)), cast.user); },
  worth: (plan, { scale, to, perFoe }) =>
    sum(receivers(plan.state, plan, to), (unit) => shieldWorth(plan, unit, barrierFor(plan.state, unit) * scale * plan.boost * (1 + perFoeOf(plan.state, plan.user, perFoe)))),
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
    (unit.status ? 0.05 + sight.statusWorth(unit, unit.status.kind) * 0.6 : 0) + unit.conditions.filter((condition) => !isGood(condition)).length * 0.05),
};
