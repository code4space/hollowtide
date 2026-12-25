import { applyCondition, cure } from '../ailments.js';
import { judge, runEffects } from './index.js';
import type { Rule } from './kinds.js';

// A bird in the hand
const LATE = 0.85;
export const laterRule: Rule<'later'> = {
  apply: ({ scene, user, target, element, boost, name, id }, { style, effects }) => {
    user.late = [...(user.late ?? []), { ...(id && { id }), name, style, element, boost, target: target.id, effects }];
    applyCondition(scene, user, { id: 'lit', turns: 0 }, user);
  },
  worth: (plan, { effects }) => {
    const { score, damage } = judge(plan, effects);
    return { score: score * LATE * (plan.sight.threat(plan.user) >= plan.user.hp / plan.user.maxHp ? 0.5 : 1), damage };
  },
};
export const snuffRule: Rule<'snuff'> = {
  apply: (cast, { status, gives }) => {
    const { scene, target, dodged } = cast;
    if (dodged || target.status?.kind !== status) return;
    if (target.hp > 0) cure(scene, target);
    runEffects(cast, gives);
  },
  worth: (plan, { status, gives }) => {
    const { target, sight } = plan;
    if (target.status?.kind !== status) return 0;
    // Judged as if the fire were out already
    return judge({ ...plan, target: { ...target, status: null } }, gives).score - sight.statusWorth(target, status) * 0.4;
  },
};
