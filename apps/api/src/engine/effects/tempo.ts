import { effectiveness } from '../../content/elements.js';
import { WEATHER_ROUNDS, WEATHERS } from '../../content/weather.js';
import { PER_MOMENTUM } from '../foresight.js';
import { applyCondition, canSuffer } from '../ailments.js';
import { averageDamage } from '../damage.js';
import { canDelay, delay, firstNextRound, hurry, hurryNext, hurryTeam } from '../order.js';
import { alive, amountOf, elementOf, ULTIMATE_COST, foeOf, foesOf, mates, matesToCome, nextMate, placeOf, skillDef, willAct } from '../rules.js';
import { rulesOf } from '../traits.js';
import type { BattleState, Side, Unit } from '../types.js';
import { addMomentum, store } from '../vitals.js';
import { keepWeather, setWeather } from '../weather.js';
import { reached, receivers, sum, type EffectOf, type Plan, type Rule } from './kinds.js';

const between = (state: BattleState, side: Side, from: number, to: number) =>
  state.units.filter((unit) => unit.side === side && unit.hp > 0 && placeOf(state, unit) > from && placeOf(state, unit) < to).length;

export const momentumRule: Rule<'momentum'> = {
  apply: ({ scene, user, boost }, { amount }) => addMomentum(scene, user.side, amount * boost),
  worth: ({ state, user, boost }, { amount }) => Math.min(ULTIMATE_COST - state.momentum[user.side], amount * boost) * PER_MOMENTUM,
};
export const sapRule: Rule<'sap'> = {
  apply: ({ scene, user, boost }, { amount }) => {
    const taken = Math.min(scene.state.momentum[foeOf(user.side)], Math.round(amount * boost));
    addMomentum(scene, foeOf(user.side), -taken);
  },
  worth: ({ state, user, boost }, { amount }) => Math.min(state.momentum[foeOf(user.side)], amount * boost) * PER_MOMENTUM,
};
export const refreshRule: Rule<'refresh'> = {
  apply: (cast, { turns, to }) => {
    for (const unit of reached(cast, to)) {
      const waiting = unit.skills.filter(({ cooldown }) => cooldown > 0);
      for (const slot of waiting) slot.cooldown = Math.max(0, slot.cooldown - turns);
      if (waiting.length) cast.scene.events.push({ t: 'effect', unit: unit.id, name: 'refresh' });
    }
  },
  worth: ({ state, user, target, sight }, { turns, to }) =>
    sum(receivers(state, { user, target }, to), (unit) => (unit === user ? 0 : turnsSaved(unit, turns) * (0.02 + sight.output(unit) * 0.13))),
};
// Turns a teammate would really save
const turnsSaved = (unit: Unit, turns: number) => unit.skills.reduce((total, { cooldown }) => total + Math.min(turns, Math.max(0, cooldown - 1)), 0);

function sooner({ state, user, sight }: Plan, mate: Unit): number {
  const passed = willAct(state, mate) ? between(state, foeOf(user.side), state.turn, placeOf(state, mate)) : foesOf(state, user).length * 0.35;
  return passed * sight.output(mate) * 0.28;
}
export const hurryRule: Rule<'hurry'> = {
  apply: ({ scene, user, target }, { to }) => {
    switch (to) {
      case 'self': return hurry(scene, user);
      case 'target': return hurry(scene, target);
      case 'next': return hurryNext(scene, user);
      case 'team': return hurryTeam(scene, user);
    }
  },
  worth: (plan, { to }) => {
    const { state, user, target } = plan;
    if (to === 'self') return 0.02;
    if (to === 'team') return sum(matesToCome(state, user), (mate) => sooner(plan, mate));
    const mate = to === 'next' ? nextMate(state, user) : target;
    if (mate === user) return -0.1;
    return mate ? sooner(plan, mate) : 0;
  },
};
export const delayRule: Rule<'delay'> = {
  apply: (cast, { to }) => { for (const unit of reached(cast, to ?? 'target')) delay(cast.scene, unit); },
  worth: ({ state, user, target, sight }, { to }) => sum(receivers(state, { user, target }, to ?? 'target'), (unit) => {
    if (!canDelay(state, unit) || rulesOf(unit).steadfast) return 0;
    const passed = willAct(state, unit) ? between(state, user.side, placeOf(state, unit), Infinity) : mates(state, user).length * 0.4;
    return passed * sight.output(unit) * 0.25;
  }),
};
export const weatherRule: Rule<'weather'> = {
  apply: ({ scene }, { id, keeps }) => (keeps && scene.state.weather ? keepWeather(scene, keeps) : setWeather(scene, id)),
  worth: ({ state, user, sight }, { id, keeps = 0 }) => {
    const gain = (weather: BattleState['weather']) => {
      if (!weather) return 0;
      const { elements } = WEATHERS[weather.id];
      const helped = (side: Side) => sum(alive(state, side), (unit) => (unit.elements.some((element) => elements.includes(element)) ? sight.output(unit) : 0));
      const drifts = (side: Side) => sum(alive(state, side), (unit) => (rulesOf(unit).dealsMore?.when === 'weather' ? sight.output(unit) * rulesOf(unit).dealsMore!.by : 0));
      return ((helped(user.side) - helped(foeOf(user.side))) * 0.1 + (drifts(user.side) - drifts(foeOf(user.side))) * 0.5) * weather.rounds;
    };
    const next = keeps && state.weather ? { ...state.weather, rounds: state.weather.rounds + keeps } : id && { id, rounds: WEATHER_ROUNDS };
    return gain(next) - gain(state.weather);
  },
};
export const rollRule: Rule<'roll'> = {
  apply: ({ scene, user }, { by, upTo }) => applyCondition(scene, user, { id: 'rolling', turns: 0, amount: Math.min(upTo, amountOf(user, 'rolling') + by) }, user),
  worth: ({ user, sight }, { by, upTo }) => sight.output(user) * Math.min(by, upTo - amountOf(user, 'rolling')) * 0.8,
};
// The first one up is the one it hits, friend or foe
export const stormRule: Rule<'storm'> = {
  apply: ({ scene, user, boost }, { power }) => applyCondition(scene, user, { id: 'storm', turns: 0, amount: power }, user, boost),
  worth: ({ state, user, boost, sight }, { power }) => {
    const struck = firstNextRound(state);
    const damage = averageDamage(state, user, struck, { element: elementOf(user), power: power * boost, borrowed: true, inside: true });
    const hurt = sight.share(struck, Math.min(struck.hp, damage));
    return struck.side === user.side ? -hurt * (damage >= struck.hp ? 2 : 1) : hurt * 0.8;
  },
};
export const readyRule: Rule<'ready'> = {
  // Each rank makes the stored hit stronger
  apply: (cast, { power = 0, crit, guard, hits, burns, seeks, to }) => {
    for (const unit of reached(cast, to ?? 'self')) store(cast.scene, unit, { power: (1 + power) * cast.boost - 1, crit, guard, hits, burns, seeks });
  },
  worth: (plan, effect) => sum(receivers(plan.state, plan, effect.to ?? 'self'), (holder) => readyWorth(plan, holder, effect)),
};
// A hit without a weakness gains half its strength and a chip
const seekWorth = ({ state, user, sight }: Plan, holder: Unit) =>
  (foesOf(state, user).some((foe) => effectiveness(elementOf(holder), foe.elements) > 1.05) ? 0.02 : sight.output(holder) * 0.55 + 0.1);
function readyWorth(plan: Plan, holder: Unit, { power = 0, crit = false, guard = 0, hits = 0, burns, seeks, to }: EffectOf<'ready'>): number {
    const { state, user, target, boost, sight } = plan;
    if (to === 'target' && target === user) return 0;
    if (seeks) return holder.next?.seeks ? 0 : seekWorth(plan, holder);
    if (holder.next && holder.next.power >= power && (holder.next.crit || !crit)) return 0;
    const best = holder.skills.some(({ id, cooldown }) => cooldown <= 1 && skillDef(holder, id)?.effects.some(({ kind }) => kind === 'hit')) ? 1.35 : 0.9;
    return sight.output(holder) * best * ((1 + power) * boost - 1 + (crit ? 0.45 * (rulesOf(holder).critDamage ?? 1.5) : 0) + hits * 0.36) * 0.8 + guard * 0.05
      + (burns ? Math.max(...foesOf(state, user).map((foe) => (canSuffer(state, foe, 'burn') ? sight.statusWorth(foe, 'burn') : 0))) * 0.7 : 0);
}
