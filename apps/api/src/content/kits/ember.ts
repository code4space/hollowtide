import { grows, skill, type Kit } from '../effects.js';

export const EMBER_KITS = {
  cinderkid: {
    knack: skill('headlong', 'Headlong', 'A 190% hit that costs you 8% of your HP', ['enemy', 'melee', 2], 'ember',
      { kind: 'hit', power: 1.9 }, { kind: 'recoil', share: 0.08 }),
    signature: grows(skill('stoke', 'Stoke', 'A 155% hit, 80% harder on a burning target, and leaves it burning', ['enemy', 'melee', 3], 'ember',
      { kind: 'hit', power: 1.55, bonus: { when: 'burn', by: 0.8 } }, { kind: 'status', status: 'burn', chance: 1, to: 'target' }),
    'Also lowers its defence for 2 turns', { kind: 'condition', id: 'defDown', turns: 2, to: 'target' }),
  },
  blazehart: {
    knack: skill('wildfireRun', 'Wildfire Run', 'Hit every foe for 45%, with a 35% chance to burn. Then any burn among them spreads to all', ['foes', 'area', 2], 'ember',
      { kind: 'hit', power: 0.45, to: 'foes' }, { kind: 'status', status: 'burn', chance: 0.35, to: 'foes' }, { kind: 'spread', status: 'burn', from: 'any' }),
    signature: skill('backdraft', 'Backdraft', 'Hit every foe for 40%, then put out every burn. Each burning foe takes another 120% hit', ['foes', 'area', 3], 'ember',
      { kind: 'hit', power: 0.4, to: 'foes' }, { kind: 'douse', status: 'burn', power: 1.2 }),
  },
  kettlewren: {
    knack: skill('whistle', 'Whistle', 'A teammate restores 10% HP and acts next, or first next round. Its next hit is 35% harder and burns', ['ally', 'support', 2], 'ember',
      { kind: 'hurry', to: 'target' }, { kind: 'ready', to: 'target', power: 0.35, burns: true }, { kind: 'heal', share: 0.1, to: 'target' }),
    signature: grows(skill('warmDraught', 'Warm Draught', 'Heal a teammate by 18% and raise its attack for 2 turns', ['ally', 'support', 3], 'ember',
      { kind: 'heal', share: 0.18, to: 'target' }, { kind: 'condition', id: 'atkUp', turns: 2, to: 'target' }),
    'Also takes 1 turn off all its cooldowns', { kind: 'refresh', turns: 1, to: 'target' }),
  },
  kilnadillo: {
    knack: skill('curlUp', 'Curl Up', 'Take 50% less damage for 2 turns. Your next hit is 85% harder', ['self', 'guard', 2], 'stone',
      { kind: 'condition', id: 'guarded', turns: 2, to: 'self', amount: 0.5 }, { kind: 'ready', power: 0.85 }),
    signature: skill('bankTheCoals', 'Bank the Coals', 'Bring Kiln Heat, hit every foe for 65%, and wear a coat that burns attackers for 3 turns', ['foes', 'area', 4], 'ember',
      { kind: 'weather', id: 'kilnHeat' }, { kind: 'hit', power: 0.65, to: 'foes' }, { kind: 'condition', id: 'cinders', turns: 3, to: 'self' }),
  },
  snuffox: {
    knack: skill('snuffOut', 'Snuff Out', 'A 130% hit, 70% harder on a burning target. Puts the fire out, and the smoke lets you slip 35% of hits until your next turn', ['enemy', 'melee', 1], 'ember',
      { kind: 'hit', power: 1.3, bonus: { when: 'burn', by: 0.7 } }, { kind: 'snuff', status: 'burn', gives: [{ kind: 'condition', id: 'evasion', turns: 0, to: 'self', amount: 0.35 }] }),
    signature: grows(skill('lastLight', 'Last Light', 'A 170% hit, 60% harder on a burning target. Puts the fire out, with an 80% chance to put the target to sleep', ['enemy', 'ranged', 3], 'gloom',
      { kind: 'hit', power: 1.7, bonus: { when: 'burn', by: 0.6 } }, { kind: 'snuff', status: 'burn', gives: [{ kind: 'status', status: 'sleep', chance: 0.8, to: 'target' }] }),
    'Lowers its attack', { kind: 'condition', id: 'atkDown', turns: 2, to: 'target' }),
  },
} satisfies Record<string, Kit>;
