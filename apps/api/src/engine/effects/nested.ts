import { applyCondition, cure } from '../ailments.js';
import { rulesOf, traitWorks } from '../traits.js';
import { PER_MOMENTUM } from '../foresight.js';
import { addMomentum, store } from '../vitals.js';
import { pick } from '../rng.js';
import { judge, runEffects } from './index.js';
import type { Rule } from './kinds.js';

// A bird in the hand
const LATE = 0.85;
export const laterRule: Rule<'later'> = {
  apply: ({ scene, user, target, element, boost, name, id }, { style, element: own, effects }) => {
    user.late = [...(user.late ?? []), { ...(id && { id }), name, style, element: own ?? element, boost, target: target.id, effects }];
    applyCondition(scene, user, { id: 'lit', turns: 0 }, user);
  },
  worth: (plan, { element, effects }) => {
    const { score, damage } = judge({ ...plan, element: element ?? plan.element }, effects);
    return { score: score * LATE * (plan.sight.threat(plan.user) >= plan.user.hp / plan.user.maxHp ? 0.5 : 1), damage };
  },
};
export const snuffRule: Rule<'snuff'> = {
  apply: (cast, { status, gives }) => {
    const { scene, user, target, dodged } = cast;
    if (dodged || target.status?.kind !== status) return;
    if (target.hp > 0) cure(scene, target);
    const { stokes } = rulesOf(user);
    if (stokes && user.hp > 0) {
      traitWorks(scene, user);
      store(scene, user, { power: stokes.by });
      addMomentum(scene, user.side, stokes.momentum);
    }
    runEffects(cast, gives);
  },
  worth: (plan, { status, gives }) => {
    const { user, target, sight } = plan;
    if (target.status?.kind !== status) return 0;
    const { stokes } = rulesOf(user);
    const kindled = stokes ? sight.output(user) * stokes.by * 0.6 + stokes.momentum * PER_MOMENTUM : 0;
    // Judged as if the fire were out already
    return judge({ ...plan, target: { ...target, status: null } }, gives).score + kindled - sight.statusWorth(target, status) * 0.4;
  },
};
// Something always goes wrong, but never the same thing twice
export const mishapRule: Rule<'mishap'> = {
  apply: (cast, { ways }) => {
    const { scene, user } = cast;
    if (cast.dodged) return;
    const open = ways.map((_, i) => i).filter((i) => i !== user.mishap);
    user.mishap = pick(scene.state, open);
    runEffects(cast, [ways[user.mishap]!]);
  },
  worth: (plan, { ways }) => {
    const { score, damage } = judge(plan, ways);
    return { score: score / ways.length, damage: damage / ways.length };
  },
};
