import { WEATHERS } from '../weather.js';
import { doing, mostOf, nameOf, sideBySide, toll, tollOf } from './goals/shared.js';
import { sparedBy } from './goals/sign.js';
import type { Notice, Told } from './types.js';
import { came, under } from './types.js';

const FEW = 0.5;
const HEAVY = 0.2;
const PLENTY = 0.1;
// Less than this makes no difference
const CLOSE = 5;

const actor = ({ before }: Told) => before.actor();
const on = (told: Told, kind: 'faint' | 'break') => told.events.flatMap((event) => (event.t === kind && event.unit.startsWith('b') ? [event.unit] : []));
// Whoever got the most out of a healing move, as it was before
function patient(told: Told) {
  const healed = told.before.state.units.filter(({ side, id, maxHp }) => side === 0 && told.healed(id) > maxHp * PLENTY);
  return healed.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] ?? null;
}
// What a Guard would have kept
const spared = (told: Told) => (told.action.type === 'command' || told.action.type === 'defend' ? 0 : told.lost(actor(told).id) - told.had({ action: { type: 'defend' } }).lost(actor(told).id));

const saved = (told: Told) => told.state.units.find(({ side, id, hp }) => side === 0 && hp === 1 && told.lost(id) > told.before.unit(id).hp + told.healed(id));
// A foe the fight still needs
const held = (told: Told) => told.state.units.find(({ side, id, hp }) => side === 1 && hp === 1 && told.dealt(id) >= told.before.unit(id).hp);

// What somebody watching would say, best first
export const SAVED: Notice = {
  first: true, when: (told) => saved(told) !== undefined,
  says: (told) => came('Caught, just', `Out there ${saved(told)!.name} would have fallen. Somebody was pointing at it: heal, Guard, or stop that foe first.`),
};
export const FELLED: Notice = {
  first: true, when: (told) => on(told, 'faint').length > 0,
  says: (told) => came('One less', `${nameOf(told, on(told, 'faint')[0]!)} has no more turns. That is also a way to protect somebody.`),
};
export const BROKE: Notice = {
  first: true, when: (told) => on(told, 'break').length > 0,
  says: (told) => came('Broken', `${nameOf(told, on(told, 'break')[0]!)} loses its next turn, and takes 40% more until it stands again.`),
};
export const HELD: Notice = {
  when: (told) => held(told) !== undefined,
  says: (told) => came('Still on its feet', `${held(told)!.name} should be down by now. It stays until you have done what is asked above your moves.`),
};
export const WEAK: Notice = {
  when: ({ events }) => events.some((event) => event.t === 'damage' && event.unit.startsWith('b') && event.effect === 'weak'),
  says: (told) => came('Right where it hurts', `${toll(told)} damage: half as much again, and a shield off its Guard.`),
};
export const HURT: Notice = {
  when: (told) => spared(told) > actor(told).maxHp * HEAVY,
  says: (told) => came('That one hurt', `The sign was pointing at ${actor(told).name}. With Guard it would have kept ${spared(told)} more health.`),
};
export const GUARDED: Notice = {
  when: ({ action }) => action.type === 'defend',
  says: (told) => {
    const kept = sparedBy(told.before, told.action);
    return kept ? came('You read the sign', `It was coming, and Guard keeps ${kept.was - kept.is} of it away.`)
      : came('Careful', `Guard is never wrong. But nobody is about to hit ${actor(told).name}${idle(told)}.`);
  },
};
// The best hit that a quiet turn went without
function idle(told: Told) {
  const [best] = told.before.blows();
  return best ? `, and ${best.name} would have done ${tollOf(told, doing(best))}` : '';
}
export const HEALED: Notice = {
  when: (told) => { const unit = patient(told); return Boolean(unit && unit.hp < unit.maxHp * FEW); },
  says: (told) => came('Well looked after', `${patient(told)!.name} needed that. ${told.healed(patient(told)!.id)} health back, and it stays in the fight.`),
};
export const HEALED_LATE: Notice = {
  when: (told) => patient(told) !== null,
  says: (told) => came('Kind, but early', `${patient(told)!.name} had plenty left. A hit might have ended this sooner.`),
};
export const SPOKE: Notice = { when: ({ action }) => action.type === 'command', says: () => came('Heard', 'And the turn is still there. Use it.') };
export const LIFTED: Notice = {
  when: ({ before: { state }, events }) => events.some((event) => event.t === 'move' && event.unit.startsWith('a') && event.element && state.weather && WEATHERS[state.weather.id].elements.includes(event.element)),
  says: (told) => came('With the weather', `That was the element this sky lifts: ${toll(told) - toll(told.had({ before: under(null) }))} more damage, for looking up.`),
};
export const SET_OFF: Notice = {
  when: ({ events }) => events.some((event) => event.t === 'reaction'),
  says: ({ events }) => came(events.flatMap((event) => (event.t === 'reaction' ? [event.name] : []))[0]!, 'One left it, another set it off. That is what the other two are for.'),
};
export const CHAINED: Notice = {
  when: ({ events }) => events.some((event) => event.t === 'chain'),
  says: ({ events }) => came('A Chain', events.some((event) => event.t === 'chain' && event.links > 2)
    ? 'The third link, and that one cracks a shield as well.' : 'Two skills on one foe in one round. The third link will crack a shield.'),
};
export const UNLEASHED: Notice = {
  when: ({ action }) => action.type === 'ultimate',
  says: (told) => came('That was the moment', `${actor(told).name} had it, and the bar is empty again. Now it fills for the next one.`),
};

// The turn held against the best hit there was
const best = (told: Told) => mostOf(told.before.blows(), (blow) => tollOf(told, doing(blow)));
export const COMPARED: Notice = {
  when: () => true,
  says: (told) => {
    const top = best(told);
    if (!top) return came('Done', 'There was nobody to hit this time. Look at the signs, then choose the next one.');
    const more = tollOf(told, doing(top)) - toll(told);
    if (more <= CLOSE) return came('As hard as it gets', `${toll(told)} damage. Nothing else ${actor(told).name} had ready would have hit harder.`);
    return came(toll(told) ? 'There was more in it' : 'A quiet turn', `${top.name} on ${nameOf(told, top.target)} would have done ${more} more.`, sideBySide(told, doing(top)));
  },
};
