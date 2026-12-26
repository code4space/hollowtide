import { WEATHERS } from '../weather.js';
import type { Notice, Told } from './types.js';
import { came } from './types.js';

const FEW = 0.5;
const HEAVY = 0.2;
const PLENTY = 0.1;

const actor = ({ before }: Told) => before.unit(before.state.order[before.state.turn]!);
const aimsAt = (told: Told, id: string) => told.before.state.units.some(({ side, hp, intent }) => side === 1 && hp > 0 && intent && 'target' in intent.action && intent.action.target === id);
const on = (told: Told, kind: 'faint' | 'break') => told.events.some((event) => event.t === kind && event.unit.startsWith('b'));
// Whoever got the most out of a healing move, as it was before
function patient(told: Told) {
  const healed = told.before.state.units.filter(({ side, id, maxHp }) => side === 0 && told.healed(id) > maxHp * PLENTY);
  return healed.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] ?? null;
}
// What a Guard would have kept
const spared = (told: Told) => (told.action.type === 'command' || told.action.type === 'defend' ? 0 : told.lost(actor(told).id) - told.had({ action: { type: 'defend' } }).lost(actor(told).id));

const saved = (told: Told) => told.state.units.find(({ side, id, hp }) => side === 0 && hp === 1 && told.lost(id) > told.before.unit(id).hp + told.healed(id));

// What somebody watching would say, best first
export const SAVED: Notice = {
  when: (told) => saved(told) !== undefined,
  says: (told) => came('Caught, just', `Out there ${saved(told)!.name} would have fallen. Somebody was pointing at it: heal, Guard, or stop that foe first.`),
};
export const FELLED: Notice = { when: (told) => on(told, 'faint'), says: () => came('One less', 'Whoever lies down has no more turns. That is also a way to protect somebody.') };
export const BROKE: Notice = { when: (told) => on(told, 'break'), says: () => came('Broken', 'Its turn is gone, and it takes 40% more until it stands again.') };
export const WEAK: Notice = {
  when: ({ events }) => events.some((event) => event.t === 'damage' && event.unit.startsWith('b') && event.effect === 'weak'),
  says: () => came('Right where it hurts', 'Half as much again, and a shield off its Guard.'),
};
export const HURT: Notice = {
  when: (told) => spared(told) > actor(told).maxHp * HEAVY,
  says: (told) => came('That one hurt', `The sign was pointing at ${actor(told).name}. With Guard it would have kept ${spared(told)} more health.`),
};
export const GUARDED: Notice = {
  when: ({ action }) => action.type === 'defend',
  says: (told) => (aimsAt(told, actor(told).id) ? came('You read the sign', 'It was coming, and you were ready.') : came('Careful', 'Guard is never wrong. But nobody was aiming at this one.')),
};
export const HEALED: Notice = {
  when: (told) => { const unit = patient(told); return Boolean(unit && unit.hp < unit.maxHp * FEW); },
  says: (told) => came('Well looked after', `${patient(told)!.name} needed that. It stays in the fight, and so do its turns.`),
};
export const HEALED_LATE: Notice = {
  when: (told) => patient(told) !== null,
  says: (told) => came('Kind, but early', `${patient(told)!.name} had plenty left. A hit might have ended this sooner.`),
};
export const SPOKE: Notice = { when: ({ action }) => action.type === 'command', says: () => came('Heard', 'And the turn is still there. Use it.') };
const PLAIN_WORDS: [string, string][] = [
  ['That counts too', 'Not every turn has to be clever. Look at the signs, then choose the next one.'],
  ['Fair enough', 'It did what it says on the card. Is anybody hurt, or is somebody down to a last shield?'],
  ['Steady', 'Nothing went wrong, and that is worth something. Compare the numbers over the foes once more.'],
];
export const PLAIN: Notice = { when: () => true, says: ({ before }) => came(...PLAIN_WORDS[before.state.drill!.free % PLAIN_WORDS.length]!) };
export const LIFTED: Notice = {
  when: ({ before: { state }, events }) => events.some((event) => event.t === 'move' && event.unit.startsWith('a') && event.element && state.weather && WEATHERS[state.weather.id].elements.includes(event.element)),
  says: () => came('With the weather', 'That was the element this sky lifts. 20% more, for looking up.'),
};
export const SET_OFF: Notice = {
  when: ({ events }) => events.some((event) => event.t === 'reaction'),
  says: ({ events }) => came(events.flatMap((event) => (event.t === 'reaction' ? [event.name] : []))[0]!, 'One left it, another set it off. That is what the other two are for.'),
};
export const CHAINED: Notice = { when: ({ events }) => events.some((event) => event.t === 'chain'), says: () => came('A Chain', 'Two skills on one foe in one round. The third link will crack a shield.') };
export const UNLEASHED: Notice = {
  when: ({ action }) => action.type === 'ultimate',
  says: (told) => came('That was the moment', `${actor(told).name} had it, and the bar is empty again. Now it fills for the next one.`),
};
