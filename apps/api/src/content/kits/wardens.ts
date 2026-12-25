import { skill, ultimate, type Kit } from '../effects.js';

export const WARDEN_KITS = {
  tollgrim: {
    knack: skill('ropeAndHush', 'Rope and Hush', 'An 80% hit. The target cannot use skills on its next turn', ['enemy', 'melee', 2], 'stone',
      { kind: 'hit', power: 0.8 }, { kind: 'condition', id: 'muffled', turns: 1, to: 'target' }),
    signature: skill('clapper', 'Clapper', 'Hit every foe for 70% and lower their defence for 2 turns', ['foes', 'area', 3], 'stone',
      { kind: 'hit', power: 0.7, to: 'foes' }, { kind: 'condition', id: 'defDown', turns: 2, to: 'foes' }),
    ultimate: ultimate('lastBell', 'The Last Bell', 'Hit every foe for 85%. None of them can use skills on its next turn', 'foes', 'stone',
      { kind: 'hit', power: 0.85, to: 'foes' }, { kind: 'condition', id: 'muffled', turns: 1, to: 'foes' }),
  },
  murkmother: {
    knack: skill('wetSeeds', 'Wet Seeds', 'A 70% hit that seeds the target for 3 turns', ['enemy', 'ranged', 2], 'bloom',
      { kind: 'hit', power: 0.7 }, { kind: 'condition', id: 'seeded', turns: 3, to: 'target' }),
    signature: skill('drinkDeep', 'Drink Deep', 'Hit every foe for 60%, and restore 3% HP for each poisoned foe', ['foes', 'area', 3], 'venom',
      { kind: 'hit', power: 0.6, to: 'foes' }, { kind: 'heal', share: 0, to: 'self', perFoe: { status: 'poison', by: 0.03 } }),
    ultimate: ultimate('lowWater', 'The Marsh Drinks', 'Hit every foe for 60% and Seed all of them for 3 turns. Restore 10% HP', 'foes', 'bloom',
      { kind: 'hit', power: 0.6, to: 'foes' }, { kind: 'condition', id: 'seeded', turns: 3, to: 'foes' }, { kind: 'heal', share: 0.1, to: 'self' }),
  },
  slagmaw: {
    knack: skill('glassTeeth', 'Glass Teeth', 'A 130% bite that ignores barriers', ['enemy', 'melee', 2], 'ember', { kind: 'hit', power: 1.3, piercing: true }),
    signature: skill('openFlue', 'Open Flue', 'Bring Kiln Heat and hit every foe for 60%, with a 40% chance to burn', ['foes', 'area', 3], 'ember',
      { kind: 'weather', id: 'kilnHeat' }, { kind: 'hit', power: 0.6, to: 'foes' }, { kind: 'status', status: 'burn', chance: 0.4, to: 'foes' }),
    ultimate: ultimate('meltdown', 'Meltdown', 'Hit every foe for 95%, through barriers, with a 60% chance to burn', 'foes', 'ember',
      { kind: 'hit', power: 0.95, to: 'foes', piercing: true }, { kind: 'status', status: 'burn', chance: 0.6, to: 'foes' }),
  },
  vanegloria: {
    knack: skill('pointNorth', 'Point North', 'A 110% hit that moves the target to the end of the round. Goes first next round', ['enemy', 'melee', 2], 'spark',
      { kind: 'hit', power: 1.1 }, { kind: 'delay' }, { kind: 'hurry', to: 'self' }),
    signature: skill('fullTurn', 'Full Turn', 'Bring a Thunderhead and hit every foe for 70%', ['foes', 'area', 3], 'gale',
      { kind: 'weather', id: 'thunderhead' }, { kind: 'hit', power: 0.7, to: 'foes' }),
    ultimate: ultimate('allPoints', 'All Points at Once', 'Six gusts of 55% at random foes. Then every foe moves to the end of the round', 'foes', 'gale',
      { kind: 'volley', power: 0.55, shots: 6 }, { kind: 'delay', to: 'foes' }),
  },
  thalassar: {
    knack: skill('undertoll', 'Undertoll', 'A 110% hit that takes 15 Momentum from the other side', ['enemy', 'melee', 2], 'tide',
      { kind: 'hit', power: 1.1 }, { kind: 'sap', amount: 15 }),
    signature: skill('springAndNeap', 'Spring and Neap', 'Hit every foe for 70% and slow them for 2 turns', ['foes', 'area', 3], 'gloom',
      { kind: 'hit', power: 0.7, to: 'foes' }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'foes' }),
    ultimate: ultimate('tideComesHome', 'The Tide Comes Home', 'Hit every foe for 90% and slow them for 2 turns. The other side loses 40 Momentum', 'foes', 'tide',
      { kind: 'hit', power: 0.9, to: 'foes' }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'foes' }, { kind: 'sap', amount: 40 }),
  },
} satisfies Record<string, Kit>;
