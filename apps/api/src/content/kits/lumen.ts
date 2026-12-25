import { becomes, grows, skill, type Kit } from '../effects.js';

export const LUMEN_KITS = {
  lampinch: {
    knack: skill('brightShell', 'Bright Shell', 'Raise a barrier. For 2 turns, whoever hits anyone on the team is Marked', ['self', 'guard', 2], 'lumen',
      { kind: 'barrier', scale: 2.4, to: 'self' }, { kind: 'condition', id: 'glare', turns: 2, to: 'team' }),
    signature: grows(skill('guidingBeam', 'Guiding Beam', 'A 125% hit that Marks the target for 2 turns and gains 12 Momentum', ['enemy', 'ranged', 3], 'lumen',
      { kind: 'hit', power: 1.25 }, { kind: 'condition', id: 'marked', turns: 2, to: 'target' }, { kind: 'momentum', amount: 12 }),
    'Marks every foe', { kind: 'condition', id: 'marked', turns: 2, to: 'others' }),
  },
  wreckluse: {
    knack: skill('falseHarbour', 'False Harbour', 'Raise a barrier and strike back at 130% when hit, for 2 turns. Your next hit is 50% harder', ['self', 'guard', 3], 'gloom',
      { kind: 'barrier', scale: 2.2, to: 'self' }, { kind: 'condition', id: 'counter', turns: 2, to: 'self', amount: 1.3 }, { kind: 'ready', power: 0.5 }),
    signature: skill('shipbreaker', 'Shipbreaker', 'A 275% hit. Uses up your barrier and adds it to the damage', ['enemy', 'melee', 3], 'tide',
      { kind: 'hit', power: 2.75, spendsBarrier: true }),
  },
  prismite: {
    knack: skill('focus', 'Focus', 'Your next hit lands 3 more times for 50%. Take 30% less damage until your next turn', ['self', 'support', 2], 'lumen',
      { kind: 'ready', hits: 3 }, { kind: 'condition', id: 'guarded', turns: 0, to: 'self', amount: 0.3 }),
    signature: becomes(skill('rainbowJab', 'Rainbow Jab', 'Three quick hits of 66%', ['enemy', 'melee', 3], 'lumen', { kind: 'hit', power: 0.66, hits: 3 }),
      'Four hits', 'Four quick hits of 45%', [{ kind: 'hit', power: 0.45, hits: 4 }]),
  },
  halcyora: {
    knack: skill('halcyonDays', 'Halcyon Days', 'Clear the weather, heal a teammate by 15% and cure it', ['ally', 'support', 1], 'gale',
      { kind: 'weather', id: null }, { kind: 'heal', share: 0.15, to: 'target' }, { kind: 'cure', to: 'target' }),
    signature: skill('daybreak', 'Daybreak', 'Heal the team by 10% and raise its speed for 2 turns', ['team', 'support', 4], 'lumen',
      { kind: 'heal', share: 0.1, to: 'team' }, { kind: 'condition', id: 'spdUp', turns: 2, to: 'team' }),
  },
} satisfies Record<string, Kit>;
