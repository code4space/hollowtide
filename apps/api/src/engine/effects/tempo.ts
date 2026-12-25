import { WEATHER_ROUNDS, WEATHERS } from '../../content/weather.js';
import { PER_MOMENTUM } from '../foresight.js';
import { canSuffer } from '../ailments.js';
import { canDelay, delay, hurry } from '../order.js';
import { alive, FINISHER_COST, foeOf, foesOf, mates, placeOf, skillDef, willAct } from '../rules.js';
import { rulesOf } from '../traits.js';
import type { BattleState, Side, Unit } from '../types.js';
import { addMomentum, store } from '../vitals.js';
import { setWeather } from '../weather.js';
import { reached, receivers, sum, type Rule } from './kinds.js';

const between = (state: BattleState, side: Side, from: number, to: number) =>
  state.units.filter((unit) => unit.side === side && unit.hp > 0 && placeOf(state, unit) > from && placeOf(state, unit) < to).length;

export const momentumRule: Rule<'momentum'> = {
  apply: ({ scene, user, boost }, { amount }) => addMomentum(scene, user.side, amount * boost),
  worth: ({ state, user, boost }, { amount }) => Math.min(FINISHER_COST - state.momentum[user.side], amount * boost) * PER_MOMENTUM,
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

export const hurryRule: Rule<'hurry'> = {
  apply: ({ scene, user, target }, { to }) => hurry(scene, to === 'self' ? user : target),
  worth: ({ state, user, target, sight }, { to }) => {
    if (to === 'self') return 0.02;
    if (target === user) return -0.1;
    const passed = willAct(state, target) ? between(state, foeOf(user.side), state.turn, placeOf(state, target)) : foesOf(state, user).length * 0.35;
    return passed * sight.output(target) * 0.28;
  },
};
export const delayRule: Rule<'delay'> = {
  apply: ({ scene, target, dodged }) => { if (!dodged) delay(scene, target); },
  worth: ({ state, user, target, sight }) => {
    if (!canDelay(state, target) || rulesOf(target).steadfast) return 0;
    const passed = willAct(state, target) ? between(state, user.side, placeOf(state, target), Infinity) : mates(state, user).length * 0.4;
    return passed * sight.output(target) * 0.25;
  },
};
export const weatherRule: Rule<'weather'> = {
  apply: ({ scene }, { id }) => setWeather(scene, id),
  worth: ({ state, user, sight }, { id }) => {
    const gain = (weather: BattleState['weather']) => {
      if (!weather) return 0;
      const { elements } = WEATHERS[weather.id];
      const helped = (side: Side) => sum(alive(state, side), (unit) => (unit.elements.some((element) => elements.includes(element)) ? sight.output(unit) : 0));
      return (helped(user.side) - helped(foeOf(user.side))) * 0.1 * weather.rounds;
    };
    return gain(id && { id, rounds: WEATHER_ROUNDS }) - gain(state.weather);
  },
};
export const readyRule: Rule<'ready'> = {
  // Each rank makes the stored hit stronger
  apply: ({ scene, user, target, boost }, { power = 0, crit, guard, hits, burns, to }) => store(scene, to === 'target' ? target : user, { power: (1 + power) * boost - 1, crit, guard, hits, burns }),
  worth: ({ state, user, target, boost, sight }, { power = 0, crit = false, guard = 0, hits = 0, burns, to }) => {
    const holder = to === 'target' ? target : user;
    if (to === 'target' && target === user) return 0;
    if (holder.next && holder.next.power >= power && (holder.next.crit || !crit)) return 0;
    const best = holder.skills.some(({ id, cooldown }) => cooldown <= 1 && skillDef(holder, id)?.effects.some(({ kind }) => kind === 'hit')) ? 1.35 : 0.9;
    return sight.output(holder) * best * ((1 + power) * boost - 1 + (crit ? 0.45 * (rulesOf(holder).critDamage ?? 1.5) : 0) + hits * 0.36) * 0.8 + guard * 0.05
      + (burns ? Math.max(...foesOf(state, user).map((foe) => (canSuffer(state, foe, 'burn') ? sight.statusWorth(foe, 'burn') : 0))) * 0.7 : 0);
  },
};
