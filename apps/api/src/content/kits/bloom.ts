import { grows, skill, type Kit } from '../effects.js';

export const BLOOM_KITS = {
  thimbloom: {
    knack: skill('nectar', 'Nectar', 'Heal a teammate by 34%. What it does not need becomes a barrier', ['ally', 'support', 1], 'bloom',
      { kind: 'heal', share: 0.34, to: 'target', spills: true }),
    signature: grows(skill('petalShelter', 'Petal Shelter', 'Heal the team by 15% and cure it', ['team', 'support', 3], 'bloom',
      { kind: 'heal', share: 0.15, to: 'team' }, { kind: 'cure', to: 'team' }),
    'The team also takes 15% less damage until your next turn', { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.15 }),
  },
  briarmour: {
    knack: skill('brambleDare', 'Bramble Dare', 'Foes must target you until your next turn. Take 50% less damage and return 70% of each hit', ['self', 'guard', 1], 'bloom',
      { kind: 'taunt' }, { kind: 'condition', id: 'guarded', turns: 0, to: 'self', amount: 0.5 }, { kind: 'condition', id: 'thorns', turns: 0, to: 'self', amount: 0.7 }),
    signature: skill('thornHarvest', 'Thorn Harvest', 'A 155% hit that uses your defence instead of your attack, 40% harder on a poisoned target', ['enemy', 'melee', 3], 'bloom',
      { kind: 'hit', power: 1.55, uses: 'def', bonus: { when: 'poison', by: 0.4 } }),
  },
  sporrow: {
    knack: skill('sporeCloud', 'Spore Cloud', 'A 140% hit that poisons. If the target is poisoned already, the poison spreads to all', ['enemy', 'ranged', 2], 'bloom',
      { kind: 'spread', status: 'poison', from: 'target' }, { kind: 'hit', power: 1.4 }, { kind: 'status', status: 'poison', chance: 1, to: 'target' }),
    signature: grows(skill('sporeDive', 'Spore Dive', 'A 205% hit, 45% harder for each poisoned foe', ['enemy', 'melee', 3], 'bloom',
      { kind: 'hit', power: 2.05, perFoe: { status: 'poison', by: 0.45 } }),
    'Restores 8% HP for each poisoned foe', { kind: 'heal', share: 0, to: 'self', perFoe: { status: 'poison', by: 0.08 } }),
  },
  mangrave: {
    knack: skill('graveSeeds', 'Grave Seeds', 'Seed a foe: it loses 6% HP a turn for 3 turns, and your weakest teammate gets it', ['enemy', 'ranged', 2], 'gloom',
      { kind: 'condition', id: 'seeded', turns: 3, to: 'target' }),
    signature: skill('deepRoots', 'Deep Roots', 'Bring Overgrowth. Restore 25% HP and raise team defence for 2 turns', ['team', 'support', 4], 'bloom',
      { kind: 'weather', id: 'overgrowth' }, { kind: 'heal', share: 0.25, to: 'self' }, { kind: 'condition', id: 'defUp', turns: 2, to: 'team' }),
  },
  trumpetal: {
    knack: skill('playIn', 'Play In', 'Your next teammate acts right after you, or first next round. It restores 18% HP and has 25% more attack for 1 turn', ['team', 'support', 1], 'bloom',
      { kind: 'heal', share: 0.18, to: 'next' }, { kind: 'condition', id: 'atkUp', turns: 1, to: 'next', amount: 0.25 }, { kind: 'hurry', to: 'next' }),
    signature: grows(skill('parade', 'Parade', 'The team restores 14% HP. Everyone still to act goes right after you, one after another', ['team', 'support', 4], 'spark',
      { kind: 'heal', share: 0.14, to: 'team' }, { kind: 'hurry', to: 'team' }), 'Also raises team speed for 2 turns', { kind: 'condition', id: 'spdUp', turns: 2, to: 'team' }),
  },
  glasshush: {
    knack: skill('underGlass', 'Under Glass', 'For 3 turns your glass takes 30% of each hit on the team. It breaks once it has taken 35% of your HP', ['self', 'guard', 3], 'frost',
      { kind: 'glass', share: 0.3, scale: 0.35, turns: 3 }),
    signature: skill('shakeTheGlobe', 'Shake the Globe', 'Hit every foe for 55%, 50% harder if chilled, and raise a barrier', ['foes', 'area', 3], 'bloom',
      { kind: 'hit', power: 0.55, to: 'foes', bonus: { when: 'chill', by: 0.5 } }, { kind: 'barrier', scale: 1.4, to: 'self' }),
  },
} satisfies Record<string, Kit>;
