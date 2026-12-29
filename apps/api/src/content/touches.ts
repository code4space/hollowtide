import type { ConditionEffect, Receiver, Skill, SkillEffect } from './effects.js';
import { CONDITIONS } from './conditions.js';

type Kind = SkillEffect['kind'];
interface Change { effects?: SkillEffect[]; sooner?: number }
// What rank 3 opens, by what an ability does. The first that fits is taken
interface Touch { id: string; name: string; text: string; fits: (skill: Skill) => boolean; adds: (skill: Skill) => Change }

const LONG_WAIT = 4;
const SPARE = { momentum: 5, crit: 0.12, screen: { one: 0.35, team: 0.18 }, balm: { one: 0.05, team: 0.025 } };
const FRIENDS: Receiver[] = ['target', 'next', 'weakest', 'team'];

const has = ({ effects }: Skill, ...kinds: Kind[]) => effects.some(({ kind }) => kinds.includes(kind));
const strikes = ({ effects }: Skill) => effects.some(({ kind }) => kind === 'hit' || kind === 'volley');
const strikesMany = ({ effects }: Skill) => effects.some((effect) => effect.kind === 'volley' || (effect.kind === 'hit' && effect.to === 'foes'));
// Whatever hurts by itself is long enough already
const lingers = (good: boolean) => (effect: SkillEffect): effect is ConditionEffect =>
  effect.kind === 'condition' && effect.turns > 1 && CONDITIONS[effect.id].good === good && effect.id !== 'seeded' && effect.id !== 'marked';
const longer = ({ effects }: Skill, picks: (effect: SkillEffect) => effect is ConditionEffect): Change => ({ effects: effects.map((effect) => (picks(effect) ? { ...effect, turns: effect.turns + 1 } : effect)) });
const more = ({ effects }: Skill, ...extra: SkillEffect[]): Change => ({ effects: [...effects, ...extra] });
// Whoever gets the first of these gets the rest as well
const receiverOf = ({ effects }: Skill, ...kinds: Kind[]): Receiver => {
  const first = effects.find((effect) => kinds.includes(effect.kind));
  return first && 'to' in first && first.to ? first.to as Receiver : 'target';
};
const sizeFor = (to: Receiver, { one, team }: { one: number; team: number }) => (to === 'team' ? team : one);

export const TOUCHES: Touch[] = [
  {
    id: 'soon', name: 'Short Breath', text: 'Ready one round sooner',
    fits: ({ cooldown }) => cooldown >= LONG_WAIT, adds: () => ({ sooner: 1 }),
  },
  {
    id: 'sticks', name: 'It Sticks', text: 'What it leaves on a foe lasts one turn longer',
    fits: (skill) => strikes(skill) && skill.effects.some(lingers(false)) && !skill.effects.some(lingers(true)), adds: (skill) => longer(skill, lingers(false)),
  },
  {
    id: 'aim', name: 'A Good Eye', text: 'A critical hit is 12% more likely',
    fits: strikesMany,
    adds: ({ effects }) => ({ effects: effects.map((effect) => (effect.kind === 'hit' || effect.kind === 'volley' ? { ...effect, critBonus: (effect.critBonus ?? 0) + SPARE.crit } : effect)) }),
  },
  {
    id: 'drive', name: 'Follow Through', text: 'Also gives 5 Momentum',
    fits: strikes, adds: (skill) => more(skill, { kind: 'momentum', amount: SPARE.momentum }),
  },
  {
    id: 'screen', name: 'A Little Extra', text: 'Leaves a thin barrier on whoever it heals',
    fits: (skill) => has(skill, 'heal', 'restore', 'tie') && !has(skill, 'barrier'),
    adds: (skill) => { const to = receiverOf(skill, 'heal', 'restore'); return more(skill, { kind: 'barrier', scale: sizeFor(to, SPARE.screen), to }); },
  },
  {
    id: 'balm', name: 'Soft Inside', text: 'Whoever it covers also restores a little HP',
    fits: (skill) => has(skill, 'barrier', 'give') && FRIENDS.includes(receiverOf(skill, 'barrier', 'give')),
    adds: (skill) => { const to = receiverOf(skill, 'barrier', 'give'); return more(skill, { kind: 'heal', share: sizeFor(to, SPARE.balm), to }); },
  },
  {
    id: 'lasts', name: 'It Lasts', text: 'What it gives a teammate lasts one turn longer',
    fits: ({ target, effects }) => target !== 'self' && effects.some(lingers(true)), adds: (skill) => longer(skill, lingers(true)),
  },
  {
    id: 'footing', name: 'Sure Footing', text: 'Also mends 1 Guard',
    fits: (skill) => skill.style === 'guard' && !has(skill, 'mend'), adds: (skill) => more(skill, { kind: 'mend', guard: 1, to: 'self' }),
  },
  {
    id: 'gathers', name: 'Second Wind', text: 'Also gives 5 Momentum',
    fits: () => true, adds: (skill) => more(skill, { kind: 'momentum', amount: SPARE.momentum }),
  },
];
export const touchOf = (skill: Skill): Touch => TOUCHES.find(({ fits }) => fits(skill))!;
