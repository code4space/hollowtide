import type { ConditionId } from '@hollowtide/contracts';
import { CONDITIONS, MOST_CLOVER } from '../../content/conditions.js';
import type { PerStack } from '../../content/effects.js';
import { cleanse, isBurden } from '../ailments.js';
import { PER_MOMENTUM } from '../foresight.js';
import { stockOf, ULTIMATE_COST } from '../rules.js';
import { gather, spend } from '../stacks.js';
import type { Unit } from '../types.js';
import { addMomentum } from '../vitals.js';
import { reached, receivers, sum, type Plan, type Rule } from './kinds.js';

export const perStackOf = (user: Unit, perStack?: PerStack) => (perStack ? perStack.by * stockOf(user, perStack.of) : 0);

// Kept for later, so it counts for less than its use
const LATER = 0.6;
const ONE: Partial<Record<ConditionId, (plan: Plan) => number>> = {
  rise: ({ sight, user }) => sight.threat(user) * CONDITIONS.rise.amount * 2 + 0.03,
  battery: () => PER_MOMENTUM * LATER,
};
export const gatherRule: Rule<'gather'> = {
  apply: ({ scene, user }, { id, by, upTo }) => { gather(scene, user, id, by, upTo); },
  worth: (plan, { id, by, upTo }) => Math.max(0, Math.min(by, upTo - stockOf(plan.user, id))) * (ONE[id]?.(plan) ?? 0),
};
export const spendRule: Rule<'spend'> = {
  apply: ({ scene, user }, { id }) => { spend(scene, user, id); },
  worth: (plan, { id }) => -stockOf(plan.user, id) * (ONE[id]?.(plan) ?? 0) * LATER,
};
export const dischargeRule: Rule<'discharge'> = {
  apply: ({ scene, user }) => addMomentum(scene, user.side, spend(scene, user, 'battery')),
  worth: ({ state, user }) => Math.min(stockOf(user, 'battery'), ULTIMATE_COST - state.momentum[user.side]) * PER_MOMENTUM * (1 - LATER),
};

const troubles = (unit: Unit) => Number(Boolean(unit.status)) + unit.conditions.filter(isBurden).length;
const PER_CLOVER = 0.04;
export const buryRule: Rule<'bury'> = {
  apply: (cast, { to }) => {
    for (const unit of reached(cast, to)) {
      gather(cast.scene, cast.user, 'clover', troubles(unit), MOST_CLOVER);
      cleanse(cast.scene, unit);
    }
  },
  worth: ({ state, user, target, sight }, { to }) => sum(receivers(state, { user, target }, to), (unit) =>
    (unit.status ? 0.05 + sight.statusWorth(unit, unit.status.kind) * 0.6 : 0) + unit.conditions.filter(isBurden).length * 0.05
    + Math.min(troubles(unit), MOST_CLOVER - stockOf(user, 'clover')) * PER_CLOVER),
};
