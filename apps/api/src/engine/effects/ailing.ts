import { applyCondition, canSuffer, cure, endConditions, inflict, isGood } from '../ailments.js';
import { chance } from '../rng.js';
import { foesOf } from '../rules.js';
import { resists } from '../traits.js';
import type { BattleState, Unit } from '../types.js';
import { reached, receivers, sum, type Rule } from './kinds.js';

const bad = (unit: Unit) => unit.conditions.filter((condition) => !isGood(condition));
const healthiest = (units: Unit[]) => units.reduce<Unit | null>((best, unit) => (!best || unit.hp > best.hp ? unit : best), null);
const carriers = (state: BattleState, user: Unit, target: Unit, from: 'target' | 'any', status: string) =>
  (from === 'target' ? [target] : foesOf(state, user)).filter((unit) => unit.status?.kind === status);

export const statusRule: Rule<'status'> = {
  apply: (cast, { status, chance: odds, to }) => {
    for (const unit of reached(cast, to)) if (chance(cast.scene.state, Math.min(1, odds * cast.boost))) inflict(cast.scene, unit, status, cast.user);
  },
  worth: ({ state, user, target, boost, sight }, { status, chance: odds, to }) =>
    sum(receivers(state, { user, target }, to), (unit) => (canSuffer(state, unit, status) && !resists(state, unit, status) ? Math.min(1, odds * boost) * sight.statusWorth(unit, status) : 0)),
};
export const spreadRule: Rule<'spread'> = {
  apply: ({ scene, user, target }, { status, from }) => {
    if (!carriers(scene.state, user, target, from, status).length) return;
    for (const foe of foesOf(scene.state, user)) inflict(scene, foe, status, user);
  },
  worth: ({ state, user, target, sight }, { status, from }) =>
    (carriers(state, user, target, from, status).length ? sum(foesOf(state, user), (foe) => (canSuffer(state, foe, status) ? sight.statusWorth(foe, status) : 0)) : 0),
};
// Moves all that is bad to the healthiest foe
export const passRule: Rule<'pass'> = {
  apply: ({ scene, user, target }) => {
    const heir = healthiest(foesOf(scene.state, user));
    const { status } = target;
    const burdens = bad(target);
    cure(scene, target);
    endConditions(scene, target, (condition) => burdens.includes(condition));
    if (!heir) return;
    if (status) inflict(scene, heir, status.kind, user);
    for (const { id, turns, amount } of burdens) applyCondition(scene, heir, { id, turns: Math.max(1, turns), amount }, user);
  },
  worth: ({ state, user, target, sight }) => {
    const heir = healthiest(foesOf(state, user));
    const status = target.status ? sight.statusWorth(target, target.status.kind) * 0.6 + (heir && canSuffer(state, heir, target.status.kind) ? sight.statusWorth(heir, target.status.kind) : 0) : 0;
    return status + bad(target).length * 0.1;
  },
};
