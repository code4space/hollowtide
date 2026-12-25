import { mates, skillDef } from '../rules.js';
import { rulesOf } from '../traits.js';
import type { Plan } from './kinds.js';
import { missing, sum, type Rule } from './kinds.js';

const sturdy = ({ hp, maxHp, role }: Plan['user']) => Math.min(1, (hp / maxHp) * (role === 'Tanker' ? 1.5 : 1));

const likesCover = (unit: Plan['user']) => rulesOf(unit).dealsMore?.when === 'drawn' || unit.skills.some(({ id, cooldown }) => cooldown <= 1 && skillDef(unit, id)!.effects.some((effect) => effect.kind === 'hit' && (effect.ignoresIfDrawn || effect.bonus?.when === 'drawn')));

export const tauntRule: Rule<'taunt'> = {
  apply: ({ scene, user }) => {
    Object.assign(user, { taunting: true, hidden: false });
    scene.events.push({ t: 'effect', unit: user.id, name: 'taunt' });
  },
  worth: ({ state, user, sight }) => sum(mates(state, user), (mate) => sight.threat(mate) * (0.35 + missing(mate) * 1.4) * sturdy(user) + (likesCover(mate) ? sight.output(mate) * 0.7 : 0)),
};
export const lureRule: Rule<'lure'> = {
  apply: ({ user, target, dodged }) => { if (!dodged && target.hp > 0) target.luredTo = user.id; },
  worth: ({ user, target, sight }) => sight.output(target) * 0.2 * sturdy(user),
};
export const hideRule: Rule<'hide'> = {
  apply: ({ scene, user }) => {
    Object.assign(user, { hidden: true, taunting: false });
    scene.events.push({ t: 'effect', unit: user.id, name: 'hidden' });
  },
  worth: ({ state, user, sight }) => (mates(state, user).length ? sight.threat(user) * (0.35 + missing(user) * 0.7) : 0),
};
export const coverRule: Rule<'cover'> = {
  apply: ({ scene, user, target }) => {
    if (target === user) return;
    user.covering = target.id;
    scene.events.push({ t: 'effect', unit: target.id, name: 'cover' });
  },
  worth: ({ user, target, sight }) => (target === user ? -0.05 : sight.threat(target) * (0.9 + missing(target) * 2) * sturdy(user)),
};
