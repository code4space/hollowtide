import { becomes, grows, skill, ultimate, type Kit } from '../effects.js';

export const TIDE_KITS = {
  brinepup: {
    knack: skill('shieldOath', 'Shield Oath', 'Take every hit aimed at a teammate until your next turn, raise a barrier, and make its next hit 25% harder', ['ally', 'guard', 2], 'tide',
      { kind: 'cover' }, { kind: 'barrier', scale: 1.1, to: 'self' }, { kind: 'ready', to: 'target', power: 0.25 }),
    signature: becomes(skill('shellParry', 'Shell Parry', 'Raise a strong barrier. For 2 turns, the whole team returns 35% of each hit', ['self', 'guard', 3], 'tide',
      { kind: 'barrier', scale: 1.6, to: 'self' }, { kind: 'condition', id: 'thorns', turns: 2, to: 'team' }),
    'Attackers are slowed', 'Raise a strong barrier. For 2 turns, the whole team returns 35% of each hit and slows the attacker',
    [{ kind: 'barrier', scale: 1.6, to: 'self' }, { kind: 'condition', id: 'thorns', turns: 2, to: 'team', slows: true }]),
    ultimate: ultimate('underOath', 'Under Oath', 'Plant the shield: a 160% hit that chips 2 Guard. The whole team gets a barrier, and foes must target you until your next turn', 'enemy', 'tide',
      { kind: 'hit', power: 1.6, guardDamage: 2 }, { kind: 'barrier', scale: 1.4, to: 'team' }, { kind: 'taunt' }),
  },
  buccanotter: {
    knack: skill('feint', 'Feint', 'Foes must target you until your next turn, and you slip 50% of their hits. After a slip, your next hit is critical', ['self', 'support', 2], 'gale',
      { kind: 'taunt' }, { kind: 'condition', id: 'evasion', turns: 0, to: 'self', amount: 0.5, readies: true }),
    signature: skill('boardingAction', 'Boarding Action', 'Two hits of 48%. Two more if you are faster than the target', ['enemy', 'melee', 3], 'tide',
      { kind: 'hit', power: 0.48, hits: 2, hitsIfFaster: 2 }),
    ultimate: ultimate('fullBroadside', 'Full Broadside', 'Seven cannonballs of 58% at random foes, the first at your target, each with a higher critical chance', 'enemy', 'tide',
      { kind: 'volley', power: 0.58, shots: 7, critBonus: 0.25 }),
  },
  dewmote: {
    knack: skill('ebbBack', 'Ebb Back', 'Give a teammate back 85% of the HP it lost since your last turn', ['ally', 'support', 1], 'tide',
      { kind: 'restore', share: 0.85, to: 'target' }),
    signature: grows(skill('moonHum', 'Moon Hum', 'The team restores 9% HP a turn for 3 turns', ['team', 'support', 4], 'tide',
      { kind: 'condition', id: 'regen', turns: 3, to: 'team', amount: 0.09 }), 'Also brings Spring Tide', { kind: 'weather', id: 'springTide' }),
    ultimate: ultimate('highC', 'High C', 'One note that breaks glass: foes lose their barriers and one buff. The team restores 20% HP, and 8% more a turn for 2 turns', 'team', 'tide',
      { kind: 'strip', to: 'foes' }, { kind: 'heal', share: 0.2, to: 'team' }, { kind: 'condition', id: 'regen', turns: 2, to: 'team', amount: 0.08 }),
  },
  strandelope: {
    knack: skill('mirrorRun', 'Mirror Run', 'Take over one helpful effect of the target and hit it for 120%', ['enemy', 'melee', 2], 'bloom',
      { kind: 'steal', what: 'boon' }, { kind: 'hit', power: 1.2 }),
    signature: skill('undertow', 'Undertow', 'A 165% hit that moves the target to the end of the round', ['enemy', 'melee', 3], 'tide',
      { kind: 'hit', power: 1.65 }, { kind: 'delay' }),
    ultimate: ultimate('alreadyLanded', 'Already Landed', 'Hit every foe for 115%, slow them for 2 turns, and go first next round', 'foes', 'tide',
      { kind: 'condition', id: 'spdDown', turns: 2, to: 'foes' }, { kind: 'hit', power: 1.15, to: 'foes' }, { kind: 'hurry', to: 'self' }),
  },
  cupidkodok: {
    knack: skill('heartstring', 'Heartstring', 'Tie a teammate to the weakest other for 3 turns: healing one also heals the other by 50%. Then heal it by 18%', ['ally', 'support', 2], 'tide',
      { kind: 'tie', share: 0.5, turns: 3 }, { kind: 'heal', share: 0.18, to: 'target' }),
    signature: skill('specialDelivery', 'Special Delivery', 'A 120% hit. The target is Smitten for 2 turns: it hits you 40% more softly, and must target you on its next turn', ['enemy', 'ranged', 3], 'lumen',
      { kind: 'hit', power: 1.2 }, { kind: 'condition', id: 'smitten', turns: 2, to: 'target', amount: 0.4 }, { kind: 'lure' }),
    ultimate: ultimate('everyLetter', 'Every Letter, Delivered', 'An arrow for everyone: every foe is Smitten for 2 turns, and the team restores 24% HP and has 25% more attack for 2 turns', 'team', 'lumen',
      { kind: 'condition', id: 'smitten', turns: 2, to: 'foes', amount: 0.4 }, { kind: 'heal', share: 0.24, to: 'team' }, { kind: 'condition', id: 'atkUp', turns: 2, to: 'team', amount: 0.25 }),
  },
  tboy: {
    knack: skill('stormWarning', 'Storm Warning', 'A 110% hit. Whoever acts first next round, friend or foe, is struck for 130%, if you still stand', ['enemy', 'melee', 2], 'spark',
      { kind: 'hit', power: 1.1 }, { kind: 'storm', power: 1.3 }),
    signature: grows(skill('swingBack', 'Swing Back', 'A 170% hit, 40% harder once you have tipped over', ['enemy', 'melee', 3], 'tide',
      { kind: 'hit', power: 1.7, bonus: { when: 'risen', by: 0.4 } }), 'Also gives 15 Momentum', { kind: 'momentum', amount: 15 }),
    ultimate: ultimate('nobodySinks', 'Nobody Sinks Today', 'Ring every bell: hit every foe for 90% with a 50% chance to shock. Nobody on the team can fall until their next turn', 'foes', 'spark',
      { kind: 'hit', power: 0.9, to: 'foes' }, { kind: 'status', status: 'shock', chance: 0.5, to: 'foes' }, { kind: 'anchor', to: 'team' }),
  },
} satisfies Record<string, Kit>;
