import { grows, skill, ultimate, type Kit } from '../effects.js';

export const BLOOM_KITS = {
  thimbloom: {
    knack: skill('nectar', 'Nectar', 'Heal a teammate by 38%. What it does not need becomes a barrier', ['ally', 'support', 1], 'bloom',
      { kind: 'heal', share: 0.38, to: 'target', spills: true }),
    signature: grows(skill('petalShelter', 'Petal Shelter', 'Heal the team by 15% and cure it', ['team', 'support', 3], 'bloom',
      { kind: 'heal', share: 0.15, to: 'team' }, { kind: 'cure', to: 'team' }),
    'The team also takes 15% less damage until your next turn', { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.15 }),
    ultimate: ultimate('fullBloom', 'Full Bloom', 'The team is cured, restores 38% HP, and 6% a turn for 2 turns. Whatever is not needed becomes a barrier', 'team', 'bloom',
      { kind: 'cure', to: 'team' }, { kind: 'heal', share: 0.38, to: 'team', spills: true }, { kind: 'condition', id: 'regen', turns: 2, to: 'team', amount: 0.06 }),
  },
  briarmour: {
    knack: skill('brambleDare', 'Bramble Dare', 'Foes must target you until your next turn. Take 50% less damage and return 70% of each hit', ['self', 'guard', 1], 'bloom',
      { kind: 'taunt' }, { kind: 'condition', id: 'guarded', turns: 0, to: 'self', amount: 0.5 }, { kind: 'condition', id: 'thorns', turns: 0, to: 'self', amount: 0.7 }),
    signature: skill('thornHarvest', 'Thorn Harvest', 'A 155% hit that uses your defence instead of your attack, 40% harder on a poisoned target', ['enemy', 'melee', 3], 'bloom',
      { kind: 'hit', power: 1.55, uses: 'def', bonus: { when: 'poison', by: 0.4 } }),
    ultimate: ultimate('roseCage', 'Rose Cage', 'Thorns from below: hit every foe for 60% and poison them. For 2 turns the whole team returns 50% of each hit', 'foes', 'bloom',
      { kind: 'hit', power: 0.6, to: 'foes' }, { kind: 'status', status: 'poison', chance: 1, to: 'foes' }, { kind: 'condition', id: 'thorns', turns: 2, to: 'team', amount: 0.5 }),
  },
  sporrow: {
    knack: skill('sporeCloud', 'Spore Cloud', 'A 165% hit that poisons. If the target is poisoned already, the poison spreads to all', ['enemy', 'ranged', 2], 'bloom',
      { kind: 'spread', status: 'poison', from: 'target' }, { kind: 'hit', power: 1.65 }, { kind: 'status', status: 'poison', chance: 1, to: 'target' }),
    signature: grows(skill('sporeDive', 'Spore Dive', 'A 265% hit, 45% harder for each poisoned foe', ['enemy', 'melee', 3], 'bloom',
      { kind: 'hit', power: 2.65, perFoe: { status: 'poison', by: 0.45 } }),
    'Restores 12% HP for each poisoned foe', { kind: 'heal', share: 0, to: 'self', perFoe: { status: 'poison', by: 0.12 } }),
    ultimate: ultimate('mushroomWeather', 'Mushroom Weather', 'Poison every foe and let it ripen: 2 turns of poison hurt at once. Then hit every foe for 95%', 'foes', 'venom',
      { kind: 'status', status: 'poison', chance: 1, to: 'foes' }, { kind: 'ripen', status: 'poison' }, { kind: 'hit', power: 0.95, to: 'foes' }),
  },
  mangrave: {
    knack: skill('graveSeeds', 'Grave Seeds', 'Seed a foe: it loses 9% HP a turn for 3 turns, and your weakest teammate gets it', ['enemy', 'ranged', 2], 'gloom',
      { kind: 'condition', id: 'seeded', turns: 3, to: 'target', amount: 0.09 }),
    signature: skill('deepRoots', 'Deep Roots', 'Bring Overgrowth. Restore 30% HP and raise team defence for 2 turns', ['team', 'support', 4], 'bloom',
      { kind: 'weather', id: 'overgrowth' }, { kind: 'heal', share: 0.3, to: 'self' }, { kind: 'condition', id: 'defUp', turns: 2, to: 'team' }),
    ultimate: ultimate('groveRemembers', 'The Grove Remembers', 'Roots take hold of every foe: 90%, and all of them are Seeded for 3 turns. The team has more defence for 2 turns', 'foes', 'bloom',
      { kind: 'hit', power: 0.9, to: 'foes' }, { kind: 'condition', id: 'seeded', turns: 3, to: 'foes' }, { kind: 'condition', id: 'defUp', turns: 2, to: 'team' }),
  },
  trumpetal: {
    knack: skill('playIn', 'Play In', 'Your next teammate acts right after you, or first next round. It restores 22% HP and has 30% more attack for 1 turn', ['team', 'support', 1], 'bloom',
      { kind: 'heal', share: 0.22, to: 'next' }, { kind: 'condition', id: 'atkUp', turns: 1, to: 'next', amount: 0.3 }, { kind: 'hurry', to: 'next' }),
    signature: grows(skill('parade', 'Parade', 'The team restores 14% HP. Everyone still to act goes right after you, one after another', ['team', 'support', 4], 'spark',
      { kind: 'heal', share: 0.14, to: 'team' }, { kind: 'hurry', to: 'team' }), 'Also raises team speed for 2 turns', { kind: 'condition', id: 'spdUp', turns: 2, to: 'team' }),
    ultimate: ultimate('grandParade', 'Grand Parade', 'Everybody up: teammates still to act go next, all cooldowns drop by 2, and the team restores 15% HP and has 40% more attack for 1 turn', 'team', 'spark',
      { kind: 'heal', share: 0.15, to: 'team' }, { kind: 'refresh', turns: 2, to: 'team' }, { kind: 'condition', id: 'atkUp', turns: 1, to: 'team', amount: 0.4 }, { kind: 'hurry', to: 'team' }),
  },
  glasshush: {
    knack: skill('underGlass', 'Under Glass', 'For 3 turns your glass takes 45% of each hit on the team. It breaks once it has taken 55% of your HP', ['self', 'guard', 3], 'frost',
      { kind: 'glass', share: 0.45, scale: 0.55, turns: 3 }),
    signature: skill('shakeTheGlobe', 'Shake the Globe', 'Hit every foe for 90%, 60% harder if chilled, and raise a barrier', ['foes', 'area', 3], 'bloom',
      { kind: 'hit', power: 0.9, to: 'foes', bonus: { when: 'chill', by: 0.6 } }, { kind: 'barrier', scale: 2.2, to: 'self' }),
    ultimate: ultimate('letItSnow', 'Let It Snow', 'It finally snows: hit every foe for 75% and chill them. A Snowman stands guard for 3 rounds', 'foes', 'frost',
      { kind: 'hit', power: 0.75, to: 'foes' }, { kind: 'status', status: 'chill', chance: 1, to: 'foes' }, { kind: 'summon', id: 'snowman', rounds: 3 }),
  },
} satisfies Record<string, Kit>;
