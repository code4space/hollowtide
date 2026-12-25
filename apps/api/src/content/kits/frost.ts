import { becomes, grows, skill, type Kit } from '../effects.js';

export const FROST_KITS = {
  erminkle: {
    knack: skill('coldShoulder', 'Cold Shoulder', 'A 50% hit that lowers attack for 2 turns, with a 60% chance to chill', ['enemy', 'ranged', 1], 'frost',
      { kind: 'hit', power: 0.5 }, { kind: 'condition', id: 'atkDown', turns: 2, to: 'target' }, { kind: 'status', status: 'chill', chance: 0.6, to: 'target' }),
    signature: becomes(skill('hoarfrostCloak', 'Hoarfrost Cloak', 'Give a teammate a strong barrier and a coat that chills attackers for 3 turns', ['ally', 'support', 3], 'frost',
      { kind: 'barrier', scale: 2.8, to: 'target' }, { kind: 'condition', id: 'cloak', turns: 3, to: 'target' }),
    'Covers the whole team, a little thinner', 'Give the whole team a barrier and a coat that chills attackers for 3 turns',
    [{ kind: 'barrier', scale: 2, to: 'team' }, { kind: 'condition', id: 'cloak', turns: 3, to: 'team' }], 'team'),
  },
  stoatiletto: {
    knack: skill('snowblind', 'Snowblind', 'Cannot be targeted until your next turn. Your next hit is critical', ['self', 'support', 2], 'frost',
      { kind: 'hide' }, { kind: 'ready', crit: true }),
    signature: skill('coldStiletto', 'Cold Stiletto', 'A 135% hit that ignores barriers, 70% harder on a chilled target', ['enemy', 'melee', 3], 'frost',
      { kind: 'hit', power: 1.35, piercing: true, bonus: { when: 'chill', by: 0.7 } }),
  },
  yaklet: {
    knack: skill('huddle', 'Huddle', 'The team takes 40% less damage until your next turn, and restores 12% HP', ['team', 'guard', 2], 'frost',
      { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.4 }, { kind: 'heal', share: 0.12, to: 'team' }),
    signature: grows(skill('snowdrift', 'Snowdrift', 'Hit every foe for 30% and slow them for 2 turns. Raise a barrier', ['foes', 'area', 4], 'frost',
      { kind: 'hit', power: 0.3, to: 'foes' }, { kind: 'barrier', scale: 0.8, to: 'self' }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'foes' }),
    '30% chance to chill each foe', { kind: 'status', status: 'chill', chance: 0.3, to: 'foes' }),
  },
  borealynx: {
    knack: skill('stalk', 'Stalk', 'A 130% hit that Marks for 3 turns: the target takes 25% more damage, and can neither slip nor hide from you', ['enemy', 'ranged', 3], 'lumen',
      { kind: 'hit', power: 1.3 }, { kind: 'condition', id: 'marked', turns: 3, to: 'target', keen: true }),
    signature: skill('auroraFang', 'Aurora Fang', 'A 270% hit that ignores 30% of the defence, or 100% while foes must target a teammate. Critical then, and on a Marked target', ['enemy', 'melee', 3], 'frost',
      { kind: 'hit', power: 2.7, ignoreDefence: 0.3, ignoresIfDrawn: 1, sureIfMarked: true }),
  },
  floeling: {
    knack: skill('roomForOne', 'Room for One', 'Raise a barrier and give your whole barrier to a teammate. Aimed at yourself, you keep it', ['ally', 'guard', 1], 'frost',
      { kind: 'give', scale: 2.2, share: 1, to: 'target' }),
    signature: grows(skill('roomForAll', 'Room for All', 'Raise a barrier, then give it all up: each teammate gets a barrier 80% as strong', ['team', 'guard', 3], 'tide',
      { kind: 'give', scale: 2, share: 0.8, to: 'team' }), 'Also restores 8% HP to the team', { kind: 'heal', share: 0.08, to: 'team' }),
  },
} satisfies Record<string, Kit>;
