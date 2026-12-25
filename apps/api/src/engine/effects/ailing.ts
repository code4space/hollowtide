import { applyCondition, canSuffer, cure, endConditions, inflict, isBurden } from '../ailments.js';
import { chance } from '../rng.js';
import { alive, foesOf } from '../rules.js';
import { resists } from '../traits.js';
import type { BattleState, Unit } from '../types.js';
import { reached, receivers, sum, type Rule } from './kinds.js';

const bad = (unit: Unit) => unit.conditions.filter(isBurden);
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
const bearersOf = (state: BattleState, user: Unit, target: Unit, to?: 'team') => (to ? alive(state, user.side) : [target]);
export const passRule: Rule<'pass'> = {
  apply: ({ scene, user, target }, { to }) => {
    for (const bearer of bearersOf(scene.state, user, target, to)) {
      const heir = healthiest(foesOf(scene.state, user));
      const { status } = bearer;
      const burdens = bad(bearer);
      cure(scene, bearer);
      endConditions(scene, bearer, (condition) => burdens.includes(condition));
      if (!heir) continue;
      if (status) inflict(scene, heir, status.kind, user);
      for (const { id, turns, amount } of burdens) applyCondition(scene, heir, { id, turns: Math.max(1, turns), amount }, user);
    }
  },
  worth: ({ state, user, target, sight }, { to }) => sum(bearersOf(state, user, target, to), (bearer) => {
    const heir = healthiest(foesOf(state, user));
    const status = bearer.status ? sight.statusWorth(bearer, bearer.status.kind) * 0.6 + (heir && canSuffer(state, heir, bearer.status.kind) ? sight.statusWorth(heir, bearer.status.kind) : 0) : 0;
    return status + bad(bearer).length * 0.1;
  }),
};
