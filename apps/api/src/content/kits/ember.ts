import { grows, skill, ultimate, type Kit } from '../effects.js';

export const EMBER_KITS = {
  cinderkid: {
    knack: skill('headlong', 'Headlong', 'A 190% hit that costs you 8% of your HP', ['enemy', 'melee', 2], 'ember',
      { kind: 'hit', power: 1.9 }, { kind: 'recoil', share: 0.08 }),
    signature: grows(skill('stoke', 'Stoke', 'A 155% hit, 80% harder on a burning target, and leaves it burning', ['enemy', 'melee', 3], 'ember',
      { kind: 'hit', power: 1.55, bonus: { when: 'burn', by: 0.8 } }, { kind: 'status', status: 'burn', chance: 1, to: 'target' }),
    'Also lowers its defence for 2 turns', { kind: 'condition', id: 'defDown', turns: 2, to: 'target' }),
    ultimate: ultimate('redHotExit', 'Red Hot Exit', 'Straight through the wall: a 365% hit that burns and costs you 12% of your HP', 'enemy', 'ember',
      { kind: 'hit', power: 3.65 }, { kind: 'status', status: 'burn', chance: 1, to: 'target' }, { kind: 'recoil', share: 0.12 }),
  },
  blazehart: {
    knack: skill('wildfireRun', 'Wildfire Run', 'Hit every foe for 45%, with a 35% chance to burn. Then any burn among them spreads to all', ['foes', 'area', 2], 'ember',
      { kind: 'hit', power: 0.45, to: 'foes' }, { kind: 'status', status: 'burn', chance: 0.35, to: 'foes' }, { kind: 'spread', status: 'burn', from: 'any' }),
    signature: skill('backdraft', 'Backdraft', 'Hit every foe for 40%, then put out every burn. Each burning foe takes another 120% hit', ['foes', 'area', 3], 'ember',
      { kind: 'hit', power: 0.4, to: 'foes' }, { kind: 'douse', status: 'burn', power: 1.2 }),
    ultimate: ultimate('brushfire', 'Brushfire Stampede', 'Run through every foe: 105%, half as much again on burning ones. Then all of them burn, and you are faster for 2 turns', 'foes', 'ember',
      { kind: 'hit', power: 1.05, to: 'foes', bonus: { when: 'burn', by: 0.5 } }, { kind: 'status', status: 'burn', chance: 1, to: 'foes' }, { kind: 'condition', id: 'spdUp', turns: 2, to: 'self' }),
  },
  kettlewren: {
    knack: skill('whistle', 'Whistle', 'A teammate restores 10% HP and acts next, or first next round. Its next hit is 35% harder and burns', ['ally', 'support', 2], 'ember',
      { kind: 'hurry', to: 'target' }, { kind: 'ready', to: 'target', power: 0.35, burns: true }, { kind: 'heal', share: 0.1, to: 'target' }),
    signature: grows(skill('warmDraught', 'Warm Draught', 'Heal a teammate by 18% and raise its attack for 2 turns', ['ally', 'support', 3], 'ember',
      { kind: 'heal', share: 0.18, to: 'target' }, { kind: 'condition', id: 'atkUp', turns: 2, to: 'target' }),
    'Also takes 1 turn off all its cooldowns', { kind: 'refresh', turns: 1, to: 'target' }),
    ultimate: ultimate('longPour', 'The Long Pour', 'A cup for everyone: the team restores 20% HP and is cured. The next hit of each is 40% harder and burns', 'team', 'ember',
      { kind: 'cure', to: 'team' }, { kind: 'heal', share: 0.2, to: 'team' }, { kind: 'ready', to: 'team', power: 0.4, burns: true }),
  },
  kilnadillo: {
    knack: skill('curlUp', 'Curl Up', 'Take 50% less damage for 2 turns. Your next hit is 85% harder', ['self', 'guard', 2], 'stone',
      { kind: 'condition', id: 'guarded', turns: 2, to: 'self', amount: 0.5 }, { kind: 'ready', power: 0.85 }),
    signature: skill('bankTheCoals', 'Bank the Coals', 'Bring Kiln Heat, hit every foe for 65%, and wear a coat that burns attackers for 3 turns', ['foes', 'area', 4], 'ember',
      { kind: 'weather', id: 'kilnHeat' }, { kind: 'hit', power: 0.65, to: 'foes' }, { kind: 'condition', id: 'cinders', turns: 3, to: 'self' }),
    ultimate: ultimate('openTheKiln', 'Open the Kiln', 'Hit every foe for 80% from your defence and burn them. The team takes 25% less damage until your next turn', 'foes', 'ember',
      { kind: 'hit', power: 0.8, to: 'foes', uses: 'def' }, { kind: 'status', status: 'burn', chance: 1, to: 'foes' }, { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.25 }),
  },
  snuffox: {
    knack: skill('snuffOut', 'Snuff Out', 'A 185% hit, 80% harder on a burning target. Puts the fire out, and the smoke lets you slip 35% of hits until your next turn', ['enemy', 'melee', 1], 'ember',
      { kind: 'hit', power: 1.85, bonus: { when: 'burn', by: 0.8 } }, { kind: 'snuff', status: 'burn', gives: [{ kind: 'condition', id: 'evasion', turns: 0, to: 'self', amount: 0.35 }] }),
    signature: grows(skill('lastLight', 'Last Light', 'A 235% hit, 70% harder on a burning target. Puts the fire out, with an 80% chance to put the target to sleep', ['enemy', 'ranged', 3], 'gloom',
      { kind: 'hit', power: 2.35, bonus: { when: 'burn', by: 0.7 } }, { kind: 'snuff', status: 'burn', gives: [{ kind: 'status', status: 'sleep', chance: 0.8, to: 'target' }] }),
    'Lowers its attack', { kind: 'condition', id: 'atkDown', turns: 2, to: 'target' }),
    ultimate: ultimate('lightsOut', 'Lights Out', 'A 280% hit, half as much again on a burning target. In the dark, each foe has a 50% chance to fall asleep, and nobody can find you', 'enemy', 'gloom',
      { kind: 'hit', power: 2.8, bonus: { when: 'burn', by: 0.5 } }, { kind: 'status', status: 'sleep', chance: 0.5, to: 'foes' }, { kind: 'hide' }),
  },
} satisfies Record<string, Kit>;
