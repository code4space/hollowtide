import { becomes, grows, skill, ultimate, type Kit } from '../effects.js';

export const FROST_KITS = {
  erminkle: {
    knack: skill('coldShoulder', 'Cold Shoulder', 'A 50% hit that lowers attack for 2 turns, with a 60% chance to chill', ['enemy', 'ranged', 1], 'frost',
      { kind: 'hit', power: 0.5 }, { kind: 'condition', id: 'atkDown', turns: 2, to: 'target' }, { kind: 'status', status: 'chill', chance: 0.6, to: 'target' }),
    signature: becomes(skill('hoarfrostCloak', 'Hoarfrost Cloak', 'Give a teammate a strong barrier and a coat that chills attackers for 3 turns', ['ally', 'support', 3], 'frost',
      { kind: 'barrier', scale: 2.8, to: 'target' }, { kind: 'condition', id: 'cloak', turns: 3, to: 'target' }),
    'Covers the whole team, a little thinner', 'Give the whole team a barrier and a coat that chills attackers for 3 turns',
    [{ kind: 'barrier', scale: 2, to: 'team' }, { kind: 'condition', id: 'cloak', turns: 3, to: 'team' }], 'team'),
    ultimate: ultimate('royalDecree', 'By Royal Decree', 'Silence in the hall: no foe can use skills on its next turn. The team gets a strong barrier and restores 12% HP', 'team', 'frost',
      { kind: 'condition', id: 'muffled', turns: 1, to: 'foes' }, { kind: 'heal', share: 0.12, to: 'team' }, { kind: 'barrier', scale: 2, to: 'team' }),
  },
  stoatiletto: {
    knack: skill('snowblind', 'Snowblind', 'Cannot be targeted until your next turn. Your next hit is critical', ['self', 'support', 2], 'frost',
      { kind: 'hide' }, { kind: 'ready', crit: true }),
    signature: skill('coldStiletto', 'Cold Stiletto', 'A 135% hit that ignores barriers, 70% harder on a chilled target', ['enemy', 'melee', 3], 'frost',
      { kind: 'hit', power: 1.35, piercing: true, bonus: { when: 'chill', by: 0.7 } }),
    ultimate: ultimate('curtainFalls', 'The Curtain Falls', 'One certain critical hit of 185% that goes through barriers. Then you are gone: nobody can target you until your next turn', 'enemy', 'gloom',
      { kind: 'ready', crit: true }, { kind: 'hit', power: 1.85, piercing: true }, { kind: 'hide' }),
  },
  yaklet: {
    knack: skill('huddle', 'Huddle', 'The team takes 40% less damage until your next turn, and restores 14% HP', ['team', 'guard', 2], 'frost',
      { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.4 }, { kind: 'heal', share: 0.14, to: 'team' }),
    signature: grows(skill('snowdrift', 'Snowdrift', 'Hit every foe for 45% and slow them for 2 turns. Raise a barrier', ['foes', 'area', 4], 'frost',
      { kind: 'hit', power: 0.45, to: 'foes' }, { kind: 'barrier', scale: 0.8, to: 'self' }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'foes' }),
    '30% chance to chill each foe', { kind: 'status', status: 'chill', chance: 0.3, to: 'foes' }),
    ultimate: ultimate('wholeHerd', 'The Whole Herd', 'Everybody in: the team takes 50% less damage until your next turn, restores 28% HP and is cured. Every foe is slowed for 2 turns', 'team', 'frost',
      { kind: 'cure', to: 'team' }, { kind: 'heal', share: 0.28, to: 'team' }, { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.5 }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'foes' }),
  },
  borealynx: {
    knack: skill('stalk', 'Stalk', 'A 130% hit that Marks for 3 turns: the target takes 25% more damage, and can neither slip nor hide from you', ['enemy', 'ranged', 3], 'lumen',
      { kind: 'hit', power: 1.3 }, { kind: 'condition', id: 'marked', turns: 3, to: 'target', keen: true }),
    signature: skill('auroraFang', 'Aurora Fang', 'A 270% hit that ignores 30% of the defence, or 100% while foes must target a teammate. Critical then, and on a Marked target', ['enemy', 'melee', 3], 'frost',
      { kind: 'hit', power: 2.7, ignoreDefence: 0.3, ignoresIfDrawn: 1, sureIfMarked: true }),
    ultimate: ultimate('polarNight', 'Polar Night', 'Mark the target, then strike it for 215%, a certain critical hit that ignores 40% of the defence. If it falls, you act again', 'enemy', 'frost',
      { kind: 'condition', id: 'marked', turns: 3, to: 'target', keen: true }, { kind: 'hit', power: 2.15, ignoreDefence: 0.4, sureIfMarked: true }, { kind: 'again' }),
  },
  floeling: {
    knack: skill('roomForOne', 'Room for One', 'Raise a barrier and give your whole barrier to a teammate. Aimed at yourself, you keep it', ['ally', 'guard', 1], 'frost',
      { kind: 'give', scale: 7.2, share: 1, to: 'target' }),
    signature: grows(skill('roomForAll', 'Room for All', 'Raise a barrier, then give it all up: each teammate gets a barrier as strong', ['team', 'guard', 3], 'tide',
      { kind: 'give', scale: 8.8, share: 1, to: 'team' }), 'Also restores 13% HP to the team', { kind: 'heal', share: 0.13, to: 'team' }),
    ultimate: ultimate('comeAboard', 'Come Aboard, All of You', 'Give up your whole barrier: every teammate gets one far stronger, and you a small one. The team also restores 6% HP a turn for 2 turns', 'team', 'tide',
      { kind: 'condition', id: 'regen', turns: 2, to: 'team', amount: 0.06 }, { kind: 'give', scale: 6.5, share: 1, to: 'team' }, { kind: 'barrier', scale: 2.2, to: 'self' }),
  },
} satisfies Record<string, Kit>;
