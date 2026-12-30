import { becomes, grows, skill, ultimate, type Kit } from '../effects.js';

export const LUMEN_KITS = {
  lampinch: {
    knack: skill('brightShell', 'Bright Shell', 'Raise a barrier. For 2 turns, whoever hits anyone on the team is Marked', ['self', 'guard', 2], 'lumen',
      { kind: 'barrier', scale: 2.4, to: 'self' }, { kind: 'condition', id: 'glare', turns: 2, to: 'team' }),
    signature: grows(skill('guidingBeam', 'Guiding Beam', 'A 125% hit that Marks the target for 2 turns and gains 12 Momentum', ['enemy', 'ranged', 3], 'lumen',
      { kind: 'hit', power: 1.25 }, { kind: 'condition', id: 'marked', turns: 2, to: 'target' }, { kind: 'momentum', amount: 12 }),
    'Marks every foe', { kind: 'condition', id: 'marked', turns: 2, to: 'others' }),
    ultimate: ultimate('allLampsLit', 'All Lamps Lit', 'Hit every foe for 60% and Mark all of them for 2 turns. The team takes 20% less damage until your next turn, and you gain 20 Momentum', 'foes', 'lumen',
      { kind: 'hit', power: 0.6, to: 'foes' }, { kind: 'condition', id: 'marked', turns: 2, to: 'foes' }, { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.2 }, { kind: 'momentum', amount: 20 }),
  },
  wreckluse: {
    knack: skill('falseHarbour', 'False Harbour', 'Raise a barrier and strike back at 130% when hit, for 2 turns. Your next hit is 50% harder', ['self', 'guard', 3], 'gloom',
      { kind: 'barrier', scale: 2.2, to: 'self' }, { kind: 'condition', id: 'counter', turns: 2, to: 'self', amount: 1.3 }, { kind: 'ready', power: 0.5 }),
    signature: skill('shipbreaker', 'Shipbreaker', 'A 275% hit. Uses up your barrier and adds it to the damage', ['enemy', 'melee', 3], 'tide',
      { kind: 'hit', power: 2.75, spendsBarrier: true }),
    ultimate: ultimate('neverAHarbour', 'Never a Harbour', 'A 260% hit that adds your whole barrier. Then raise a new one, and strike back at 120% when hit, for 2 turns', 'enemy', 'tide',
      { kind: 'hit', power: 2.6, spendsBarrier: true }, { kind: 'barrier', scale: 1.8, to: 'self' }, { kind: 'condition', id: 'counter', turns: 2, to: 'self', amount: 1.2 }),
  },
  prismite: {
    knack: skill('focus', 'Focus', 'Your next hit lands 3 more times for 50%. Take 30% less damage until your next turn', ['self', 'support', 2], 'lumen',
      { kind: 'ready', hits: 3 }, { kind: 'condition', id: 'guarded', turns: 0, to: 'self', amount: 0.3 }),
    signature: becomes(skill('rainbowJab', 'Rainbow Jab', 'Three quick hits of 66%', ['enemy', 'melee', 3], 'lumen', { kind: 'hit', power: 0.66, hits: 3 }),
      'Four hits', 'Four quick hits of 45%', [{ kind: 'hit', power: 0.45, hits: 4 }]),
    ultimate: ultimate('sevenColours', 'Seven Colours', 'Seven punches of 42%, all on the same foe, each harder than the last', 'enemy', 'lumen',
      { kind: 'hit', power: 0.42, hits: 7 }),
  },
  halcyora: {
    knack: skill('halcyonDays', 'Halcyon Days', 'Clear the weather, heal a teammate by 15% and cure it', ['ally', 'support', 1], 'gale',
      { kind: 'weather', id: null }, { kind: 'heal', share: 0.15, to: 'target' }, { kind: 'cure', to: 'target' }),
    signature: skill('daybreak', 'Daybreak', 'Hang a Small Sun over the team for 3 rounds: it restores 5% HP to everyone each round. Raises team speed for 2 turns', ['team', 'support', 4], 'lumen',
      { kind: 'summon', id: 'smallSun', rounds: 3 }, { kind: 'condition', id: 'spdUp', turns: 2, to: 'team' }),
    ultimate: ultimate('secondSunrise', 'Second Sunrise', 'Clear the weather and cure the team. It restores 24% HP, is faster for 2 turns, and teammates still to act go next', 'team', 'lumen',
      { kind: 'weather', id: null }, { kind: 'cure', to: 'team' }, { kind: 'heal', share: 0.24, to: 'team' }, { kind: 'condition', id: 'spdUp', turns: 2, to: 'team' }, { kind: 'hurry', to: 'team' }),
  },
  insomnolotl: {
    knack: skill('bothEnds', 'Both Ends', 'Two hits of 90%. The candle has a 50% chance to burn the target', ['enemy', 'ranged', 1], 'ember',
      { kind: 'hit', power: 0.9, hits: 2 }, { kind: 'status', status: 'burn', chance: 0.5, to: 'target' }),
    signature: skill('nightShift', 'Night Shift', 'Cure the team, then a 215% hit, 45% harder on a burning target', ['enemy', 'ranged', 3], 'lumen',
      { kind: 'cure', to: 'team' }, { kind: 'hit', power: 2.15, bonus: { when: 'burn', by: 0.45 } }),
    ultimate: ultimate('stillUp', 'Is Anybody Still Up?', 'Every light goes on: hit every foe for 120%, shorten all cooldowns of the team by 1, and teammates still to act go next', 'foes', 'lumen',
      { kind: 'hit', power: 1.2, to: 'foes' }, { kind: 'refresh', turns: 1, to: 'team' }, { kind: 'hurry', to: 'team' }),
  },
} satisfies Record<string, Kit>;
