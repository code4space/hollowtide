import { MOST_CLOVER } from '../conditions.js';
import type { SkillEffect } from '../effects.js';
import type { Mastery } from '../masteries.js';

type Kind = SkillEffect['kind'];
type Change = NonNullable<Mastery['change']>;
// Turns one part of an ability up
const turnedUp = <K extends Kind>(kind: K, more: Partial<Extract<SkillEffect, { kind: K }>>): Change =>
  (effects) => effects.map((effect) => (effect.kind === kind ? { ...effect, ...more } as SkillEffect : effect));
const inTheShot = (change: Change): Change => (effects) => effects.map((effect) => (effect.kind === 'later' ? { ...effect, effects: change(effect.effects) } : effect));

export const ARRIVAL_MASTERIES: Record<string, Mastery> = {
  restTheDough: { name: 'Slow Proof', text: 'You rise twice', change: turnedUp('gather', { by: 2 }) },
  breakBread: { name: 'A Slice for Everyone', text: 'Mends 1 Guard for everyone', add: [{ kind: 'mend', guard: 1, to: 'team' }] },
  colouredSmoke: { name: 'Every Colour at Once', text: 'Always poisons', change: turnedUp('status', { chance: 1 }) },
  strikeALight: { name: 'A Whole Box of Matches', text: 'Ready 1 turn sooner', sooner: 1 },
  buryIt: { name: 'A Little Deeper', text: 'Mends 1 Guard', add: [{ kind: 'mend', guard: 1, to: 'target' }] },
  roomOnTop: { name: 'Fresh Clover', text: 'Then 2 clover grow on your mound', add: [{ kind: 'gather', id: 'clover', by: 2, upTo: MOST_CLOVER }] },
  brrr: { name: 'Chattering Teeth', text: 'Always chills', change: turnedUp('status', { chance: 1 }) },
  tightCoil: { name: 'One Turn Tighter', text: 'Moves the target to the end of the round', add: [{ kind: 'delay' }] },
  sayItAgain: { name: 'Word for Word', text: 'Cures everything bad on it', add: [{ kind: 'cure', to: 'target' }] },
  betterReflection: { name: 'Better Than the First', text: 'Its next hit is 30% harder', add: [{ kind: 'ready', to: 'target', power: 0.3 }] },
  lieDown: { name: 'Own Pillow', text: 'Mends 2 of your Guard', add: [{ kind: 'mend', guard: 2, to: 'self' }] },
  fiveMoreMinutes: { name: 'And Five After That', text: 'Restores 8% HP', add: [{ kind: 'heal', share: 0.08, to: 'self' }] },
  tuckIn: { name: 'Second Blanket', text: 'It takes 15% less damage for 1 turn', add: [{ kind: 'condition', id: 'guarded', turns: 1, to: 'target', amount: 0.15 }] },
  bedtime: { name: 'No Discussion', text: 'Ready 1 turn sooner', sooner: 1 },
  holdTheLine: { name: 'Good Reception', text: 'Foes lose 6 Momentum', add: [{ kind: 'sap', amount: 6 }] },
  partyLine: { name: 'Everybody Is On', text: 'For 1 turn, attackers have a 50% chance to be shocked', add: [{ kind: 'condition', id: 'static', turns: 1, to: 'self', amount: 0.5 }] },
  lookClosely: { name: 'Looks Twice', text: '30% more likely to be critical', change: turnedUp('hit', { critBonus: 0.3 }) },
  longShot: { name: 'Fine Adjustment', text: 'The shot ignores 30% of the defence', change: inTheShot(turnedUp('hit', { ignoreDefence: 0.3 })) },
  quickNotes: { name: 'Grace Note', text: 'One more hit', change: turnedUp('hit', { hits: 4 }) },
  trill: { name: 'Second Wind', text: 'You are 30% faster for 2 turns', add: [{ kind: 'condition', id: 'spdUp', turns: 2, to: 'self', amount: 0.3 }] },
  fetch: { name: 'Good Throw', text: 'The teammate restores 10% HP', add: [{ kind: 'heal', share: 0.1, to: 'target' }] },
  shakeItOff: { name: 'Behind the Ears', text: 'Two more hits', change: turnedUp('volley', { shots: 6 }) },
  bellyFlop: { name: 'Bigger Puddle', text: '50% of it splashes', change: turnedUp('hit', { splash: 0.5 }) },
  gracefulLanding: { name: 'Third Time Lucky', text: '25% more likely to be critical', change: turnedUp('hit', { critBonus: 0.25 }) },
  rainyDay: { name: 'Thunder Season', text: '16 Momentum instead of 10', change: turnedUp('gather', { by: 16 }) },
  squareUp: { name: 'Corner to Corner', text: 'The defence of the team is 20% higher for 2 turns', add: [{ kind: 'condition', id: 'defUp', turns: 2, to: 'team', amount: 0.2 }] },
  oneMoreLamp: { name: 'Lamplighter', text: 'You restore 8% HP', add: [{ kind: 'heal', share: 0.08, to: 'self' }] },
  lastLamp: { name: 'Afterglow', text: 'The attack of every foe is 15% lower for 1 turn', add: [{ kind: 'condition', id: 'atkDown', turns: 1, to: 'foes', amount: 0.15 }] },
};
