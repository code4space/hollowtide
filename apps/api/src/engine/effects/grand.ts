import { RIPENS } from '../../content/conditions.js';
import { SUMMONS } from '../../content/summons.js';
import { RANK_BONUS } from '../../content/skills.js';
import { applyCondition, cure, endConditions, isBoon, isBurden, takeBoon, tickAmount } from '../ailments.js';
import { weaknessHit } from '../bosses.js';
import { addLink } from '../chain.js';
import { averageDamage, crushOn, slipChance, type Blow } from '../damage.js';
import { pick } from '../rng.js';
import { alive, conditionOf, elementOf, foesOf, mates, skillDef, stockOf, weakestOf } from '../rules.js';
import { counter, chipGuard, strike } from '../strike.js';
import { summon } from '../summons.js';
import { targetsFor } from '../targets.js';
import { isOut, staysUp } from '../traits.js';
import type { BattleState, Unit } from '../types.js';
import { loseHealth, spendOpening } from '../vitals.js';
import { sideWorth } from './hits.js';
import { judge, runEffects } from './index.js';
import { reached, receivers, sum, type Cast, type EffectOf, type Rule } from './kinds.js';

// Shots go wild, but never at somebody hidden
function inSight(state: BattleState, user: Unit): Unit[] {
  const foes = foesOf(state, user);
  const seen = foes.filter(({ hidden }) => !hidden);
  return seen.length ? seen : foes;
}
function shotAt(state: BattleState, user: Unit, target: Unit, { strays }: EffectOf<'volley'>): Unit[] {
  const open = inSight(state, user);
  const others = open.filter((foe) => foe !== target);
  return strays && others.length ? others : open;
}
const isAimed = (user: Unit, target: Unit, { strays }: EffectOf<'volley'>) => target.side !== user.side && !strays;
const shotOf = ({ element, boost, skilled, source }: Pick<Cast, 'element' | 'boost' | 'skilled' | 'source'>, { power, critBonus }: EffectOf<'volley'>): Blow =>
  ({ element, power: power * boost, ...(critBonus && { critBonus }), ...(skilled && { skilled }), ...(source && { borrowed: true }) });
export const volleyRule: Rule<'volley'> = {
  apply: (cast, effect) => {
    const { scene, user, target, source, skilled } = cast;
    const struck = new Set<Unit>();
    for (let shot = 0; shot < effect.shots; shot++) {
      const open = shotAt(scene.state, user, target, effect);
      if (!open.length || user.hp <= 0) break;
      const foe = shot === 0 && isAimed(user, target, effect) && target.hp > 0 ? target : pick(scene.state, open);
      const result = strike(scene, user, foe, { ...shotOf(cast, effect), ...(skilled && !struck.has(foe) && { opens: true }) }, source ? { source, answered: false } : {});
      if (!source) spendOpening(user);
      if (!result) continue;
      struck.add(foe);
      if (result.weak) weaknessHit(scene, user);
    }
    if (source) return;
    for (const foe of struck) {
      if (skilled) addLink(scene, user, foe);
      counter(scene, user, foe);
    }
    user.next = null;
    if (isAimed(user, target, effect)) cast.dodged = !struck.has(target);
  },
  worth: (plan, effect) => {
    const { state, user, target, sight } = plan;
    const open = shotAt(state, user, target, effect);
    const first = Number(isAimed(user, target, effect));
    let [score, damage] = [0, 0];
    for (const foe of open) {
      const aimed = (effect.shots - first) / open.length + (foe === target ? first : 0);
      const lands = aimed * (1 - slipChance(user, foe));
      const expected = averageDamage(state, user, foe, shotOf(plan, effect)) * lands;
      damage += expected;
      score += sight.share(foe, Math.min(expected, foe.hp + foe.barrier));
      if (expected >= foe.hp + foe.barrier) score += 0.1 + sight.output(foe) * (sight.planning ? 1.2 : 0.5);
      else if (sight.planning) score += sideWorth(plan, foe, shotOf(plan, effect), expected, lands);
    }
    return { score, damage };
  },
};

export const summonRule: Rule<'summon'> = {
  apply: ({ scene, user, boost }, { id, rounds }) => summon(scene, user, id, rounds, boost),
  worth: (plan, { id, rounds }) => {
    const already = (plan.state.summons ?? []).some(({ by, kind }) => by === plan.user.id && kind === id);
    const each = judge({ ...plan, target: plan.user, element: SUMMONS[id].element, skilled: false }, SUMMONS[id].effects).score;
    return each * Math.min(rounds, 2.4) * 0.8 * (already ? 0.2 : 1);
  },
};

// Aims a remembered skill the way its owner would
function aimOf(state: BattleState, mate: Unit, id: string): Unit | undefined {
  const def = skillDef(mate, id)!;
  if (def.target === 'enemy') return targetsFor(state, mate).reduce<Unit | undefined>((low, foe) => (!low || foe.hp < low.hp ? foe : low), undefined);
  return def.target === 'ally' ? weakestOf(alive(state, mate.side)) : mate;
}
const ready = (unit: Unit) => unit.hp > 0 && !unit.broken && !isOut(unit) && !conditionOf(unit, 'muffled') && !conditionOf(unit, 'tipped') && unit.lastSkill !== undefined && skillDef(unit, unit.lastSkill) !== undefined;
const singers = (state: BattleState, user: Unit, target: Unit, to?: 'target') => mates(state, user).filter((mate) => ready(mate) && (!to || mate === target));
const strengthOf = (mate: Unit) => 1 + ((mate.skills.find(({ id }) => id === mate.lastSkill)?.rank ?? 1) - 1) * RANK_BONUS;
export const encoreRule: Rule<'encore'> = {
  apply: ({ scene, user, boost, target: singer }, { share, to }) => {
    for (const mate of singers(scene.state, user, singer, to)) {
      const def = skillDef(mate, mate.lastSkill!)!;
      const target = aimOf(scene.state, mate, def.id);
      if (!target || !foesOf(scene.state, user).length) continue;
      scene.events.push({ t: 'move', unit: mate.id, id: def.id, name: def.name, target: def.target === 'enemy' || def.target === 'ally' ? target.id : null, style: def.style, element: def.element });
      runEffects({ scene, user: mate, target, element: def.element ?? elementOf(mate), boost: boost * share * strengthOf(mate), name: def.name, id: def.id, dodged: false, skilled: true }, def.effects);
    }
  },
  worth: (plan, { share, to }) => sum(singers(plan.state, plan.user, plan.target, to), (mate) => {
    const def = skillDef(mate, mate.lastSkill!)!;
    const target = aimOf(plan.state, mate, def.id);
    return target ? judge({ ...plan, user: mate, target, element: def.element ?? elementOf(mate), boost: plan.boost * share * strengthOf(mate) }, def.effects).score : 0;
  }),
};

const fallenOf = ({ units }: BattleState, user: Unit) => units.filter(({ side, fainted }) => side === user.side && fainted);
const strongest = (units: Unit[]) => units.reduce<Unit | undefined>((best, unit) => (!best || unit.level * unit.tier > best.level * best.tier ? unit : best), undefined);
export const reviveRule: Rule<'revive'> = {
  apply: (cast, { share, otherwise }) => {
    const { scene, user, target, boost } = cast;
    const back = target.fainted && target.side === user.side ? target : strongest(fallenOf(scene.state, user));
    if (!back) return runEffects(cast, otherwise);
    // Nobody falls again before a turn of its own
    Object.assign(back, { fainted: false, hp: Math.max(1, Math.round(back.maxHp * Math.min(1, share * boost))), broken: false, guard: back.maxGuard, anchored: true, place: null, hurtBy: null });
    scene.events.push({ t: 'revive', unit: back.id, hp: back.hp, by: user.id });
  },
  worth: (plan, { share, otherwise }) => {
    const back = strongest(fallenOf(plan.state, plan.user));
    return back ? 0.35 + share + plan.sight.output(back) : judge(plan, otherwise).score;
  },
};

const PER_MORSEL = 0.1;
const badOn = (unit: Unit) => Number(Boolean(unit.status)) + unit.conditions.filter(isBurden).length;
export const feastRule: Rule<'feast'> = {
  apply: ({ scene, user }) => {
    let eaten = 0;
    for (const foe of foesOf(scene.state, user)) if (takeBoon(scene, foe)) eaten += 1;
    for (const mate of alive(scene.state, user.side)) {
      eaten += badOn(mate);
      cure(scene, mate);
      endConditions(scene, mate, isBurden);
    }
    if (eaten) applyCondition(scene, user, { id: 'echoes', turns: 0, stock: stockOf(user, 'echoes') + eaten }, user);
  },
  worth: ({ state, user }) => PER_MORSEL * (foesOf(state, user).filter(({ conditions }) => conditions.some(isBoon)).length + sum(alive(state, user.side), badOn)),
};

const ripe = (state: BattleState, unit: Unit, status: 'poison' | 'burn') => (unit.status?.kind === status ? Math.min(RIPENS, unit.status.turns) * tickAmount(state, unit, status) : 0);
export const ripenRule: Rule<'ripen'> = {
  apply: ({ scene, user, boost }, { status }) => {
    for (const foe of foesOf(scene.state, user)) {
      const amount = ripe(scene.state, foe, status) * boost;
      if (!amount) continue;
      foe.status!.turns -= RIPENS;
      loseHealth(scene, foe, amount, { source: 'reaction', by: user, piercing: true });
      if (foe.status!.turns <= 0) cure(scene, foe);
    }
  },
  // The poison before it is judged as if it were there
  worth: ({ state, user, boost, sight }, { status }) => sum(foesOf(state, user), (foe) => sight.share(foe, (ripe(state, foe, status) || RIPENS * tickAmount(state, foe, status)) * boost)),
};

export const againRule: Rule<'again'> = {
  apply: ({ scene, user, target }) => {
    if (target.hp > 0 || staysUp(scene.state, target) || user.extraTurn) return;
    user.extraTurn = true;
    scene.events.push({ t: 'effect', unit: user.id, name: 'extraTurn' });
  },
  worth: () => 0.05,
};
export const anchorRule: Rule<'anchor'> = {
  apply: (cast, { to }) => {
    for (const unit of reached(cast, to)) {
      unit.anchored = true;
      cast.scene.events.push({ t: 'effect', unit: unit.id, name: 'anchor' });
    }
  },
  worth: ({ state, user, target, sight }, { to }) => sum(receivers(state, { user, target }, to), (unit) => 0.03 + (sight.threat(unit) > unit.hp / unit.maxHp ? 0.35 : 0)),
};
export const chipRule: Rule<'chip'> = {
  apply: ({ scene, user, target }, { guard }) => chipGuard(scene, user, target, guard),
  worth: ({ target, sight }, { guard }) => (target.broken ? 0 : guard >= target.guard ? 0.12 + sight.output(target) * 0.7 : guard * 0.04),
};
export const crushRule: Rule<'crush'> = {
  apply: ({ scene, user, target, boost }, { share, to }) => {
    for (const foe of to ? foesOf(scene.state, user) : [target]) {
      if (foe.hp > 0) loseHealth(scene, foe, crushOn(foe, share * boost), { source: 'boss', by: user });
    }
  },
  worth: ({ state, user }, { share, to }) => ({ score: share, damage: share * (to ? sum(foesOf(state, user), ({ maxHp }) => maxHp) : 1) }),
};
const canStrike = (mate: Unit) => mate.status?.kind !== 'sleep' && !mate.broken && !conditionOf(mate, 'tipped') && !conditionOf(mate, 'held');
export const musterRule: Rule<'muster'> = {
  apply: ({ scene, user, target, boost }, { power }) => {
    for (const mate of alive(scene.state, user.side)) {
      if (target.hp <= 0) return;
      if (!canStrike(mate)) continue;
      strike(scene, mate, target, { element: elementOf(mate), power: power * boost, borrowed: true }, { source: 'command', answered: false });
    }
  },
  worth: ({ state, user, target, boost, sight }, { power }) => {
    const damage = sum(alive(state, user.side).filter(canStrike), (mate) => averageDamage(state, mate, target, { element: elementOf(mate), power: power * boost, borrowed: true }));
    return { damage, score: sight.share(target, Math.min(damage, target.hp)) + (damage >= target.hp + target.barrier ? 0.12 + sight.output(target) * 1.1 : 0) };
  },
};
