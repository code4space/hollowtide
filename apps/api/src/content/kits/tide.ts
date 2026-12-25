import { becomes, grows, skill, type Kit } from '../effects.js';

export const TIDE_KITS = {
  brinepup: {
    knack: skill('shieldOath', 'Shield Oath', 'Take every hit aimed at a teammate until your next turn, raise a barrier, and make its next hit 25% harder', ['ally', 'guard', 2], 'tide',
      { kind: 'cover' }, { kind: 'barrier', scale: 1.1, to: 'self' }, { kind: 'ready', to: 'target', power: 0.25 }),
    signature: becomes(skill('shellParry', 'Shell Parry', 'Raise a strong barrier. For 2 turns, the whole team returns 35% of each hit', ['self', 'guard', 3], 'tide',
      { kind: 'barrier', scale: 1.6, to: 'self' }, { kind: 'condition', id: 'thorns', turns: 2, to: 'team' }),
    'Attackers are slowed', 'Raise a strong barrier. For 2 turns, the whole team returns 35% of each hit and slows the attacker',
    [{ kind: 'barrier', scale: 1.6, to: 'self' }, { kind: 'condition', id: 'thorns', turns: 2, to: 'team', slows: true }]),
  },
  buccanotter: {
    knack: skill('feint', 'Feint', 'Foes must target you until your next turn, and you slip 50% of their hits. After a slip, your next hit is critical', ['self', 'support', 2], 'gale',
      { kind: 'taunt' }, { kind: 'condition', id: 'evasion', turns: 0, to: 'self', amount: 0.5, readies: true }),
    signature: skill('boardingAction', 'Boarding Action', 'Two hits of 48%. Two more if you are faster than the target', ['enemy', 'melee', 3], 'tide',
      { kind: 'hit', power: 0.48, hits: 2, hitsIfFaster: 2 }),
  },
  dewmote: {
    knack: skill('ebbBack', 'Ebb Back', 'Give a teammate back 85% of the HP it lost since your last turn', ['ally', 'support', 1], 'tide',
      { kind: 'restore', share: 0.85, to: 'target' }),
    signature: grows(skill('moonHum', 'Moon Hum', 'The team restores 9% HP a turn for 3 turns', ['team', 'support', 4], 'tide',
      { kind: 'condition', id: 'regen', turns: 3, to: 'team', amount: 0.09 }), 'Also brings Spring Tide', { kind: 'weather', id: 'springTide' }),
  },
  strandelope: {
    knack: skill('mirrorRun', 'Mirror Run', 'Take over one helpful effect of the target and hit it for 120%', ['enemy', 'melee', 2], 'bloom',
      { kind: 'steal', what: 'boon' }, { kind: 'hit', power: 1.2 }),
    signature: skill('undertow', 'Undertow', 'A 165% hit that moves the target to the end of the round', ['enemy', 'melee', 3], 'tide',
      { kind: 'hit', power: 1.65 }, { kind: 'delay' }),
  },
  cupidkodok: {
    knack: skill('heartstring', 'Heartstring', 'Tie a teammate to the weakest other for 3 turns: healing one also heals the other by 50%. Then heal it by 18%', ['ally', 'support', 2], 'tide',
      { kind: 'tie', share: 0.5, turns: 3 }, { kind: 'heal', share: 0.18, to: 'target' }),
    signature: skill('specialDelivery', 'Special Delivery', 'A 120% hit. The target is Smitten for 2 turns: it hits you 40% more softly, and must target you on its next turn', ['enemy', 'ranged', 3], 'lumen',
      { kind: 'hit', power: 1.2 }, { kind: 'condition', id: 'smitten', turns: 2, to: 'target', amount: 0.4 }, { kind: 'lure' }),
  },
  tboy: {
    knack: skill('stormWarning', 'Storm Warning', 'A 110% hit. Whoever acts first next round, friend or foe, is struck for 130%, if you still stand', ['enemy', 'melee', 2], 'spark',
      { kind: 'hit', power: 1.1 }, { kind: 'storm', power: 1.3 }),
    signature: grows(skill('swingBack', 'Swing Back', 'A 195% hit, 50% harder once you have tipped over', ['enemy', 'melee', 3], 'tide',
      { kind: 'hit', power: 1.95, bonus: { when: 'risen', by: 0.5 } }), 'Also gives 15 Momentum', { kind: 'momentum', amount: 15 }),
  },
} satisfies Record<string, Kit>;
