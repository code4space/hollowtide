import { grows, skill, type Kit } from '../effects.js';

export const STONE_KITS = {
  cairnlet: {
    knack: skill('stoneStare', 'Stone Stare', 'Raise a full barrier. Foes must target you until your next turn', ['self', 'guard', 1], 'stone',
      { kind: 'taunt' }, { kind: 'barrier', scale: 2.5, to: 'self' }),
    signature: grows(skill('standingStones', 'Standing Stones', 'Give the whole team a barrier and mend 1 Guard', ['team', 'guard', 3], 'stone',
      { kind: 'barrier', scale: 2.5, to: 'team' }, { kind: 'mend', guard: 1, to: 'team' }), 'The other side loses 15 Momentum', { kind: 'sap', amount: 15 }),
  },
  mosshenge: {
    knack: skill('mossBed', 'Moss Bed', 'Heal a teammate by 28% and mend 2 Guard. Ends Broken', ['ally', 'support', 1], 'bloom',
      { kind: 'heal', share: 0.28, to: 'target' }, { kind: 'mend', guard: 2, to: 'target' }),
    signature: skill('circleOfStones', 'Circle of Stones', 'For 2 turns the team shares all damage, and 40% of it is lost on the way', ['team', 'guard', 4], 'stone',
      { kind: 'condition', id: 'linked', turns: 2, to: 'team', amount: 0.4 }),
  },
  quarrat: {
    knack: skill('digIn', 'Dig In', 'Cannot be targeted until your next turn. Your next hit is 90% harder and chips 1 more Guard', ['self', 'support', 2], 'stone',
      { kind: 'hide' }, { kind: 'ready', power: 0.9, guard: 1 }),
    signature: grows(skill('undermine', 'Undermine', 'A 200% hit that chips 1 more Guard and lowers defence for 2 turns', ['enemy', 'melee', 3], 'stone',
      { kind: 'hit', power: 2, guardDamage: 1 }, { kind: 'condition', id: 'defDown', turns: 2, to: 'target' }),
    'Also burns', { kind: 'status', status: 'burn', chance: 1, to: 'target' }),
  },
  amethowl: {
    knack: skill('geodeGift', 'Geode Gift', 'Heal a teammate by 8%, and give it a barrier and a mirror: the whole next hit goes back to the attacker', ['ally', 'guard', 1], 'stone',
      { kind: 'heal', share: 0.08, to: 'target' }, { kind: 'barrier', scale: 1.4, to: 'target' }, { kind: 'condition', id: 'mirror', turns: 2, to: 'target', amount: 1 }),
    signature: skill('crystalResonance', 'Crystal Resonance', 'Cure the team, heal it by 17% and raise its defence for 3 turns', ['team', 'support', 4], 'lumen',
      { kind: 'cure', to: 'team' }, { kind: 'heal', share: 0.17, to: 'team' }, { kind: 'condition', id: 'defUp', turns: 3, to: 'team' }),
  },
  tumbleslate: {
    knack: skill('roll', 'Roll', 'An 85% hit. Each turn in a row makes it 25% harder, up to 100%. Any other move ends the roll', ['enemy', 'melee', 0], 'stone',
      { kind: 'hit', power: 0.85, roll: 1 }, { kind: 'roll', by: 0.25, upTo: 1 }),
    signature: skill('fullStop', 'Full Stop', 'A 130% hit to which your roll counts double. Ends the roll', ['enemy', 'melee', 3], 'gale',
      { kind: 'hit', power: 1.3, roll: 2 }),
  },
} satisfies Record<string, Kit>;
