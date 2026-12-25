import { becomes, grows, skill, type Kit } from '../effects.js';

export const SPARK_KITS = {
  hopfuse: {
    knack: skill('boltDash', 'Bolt Dash', 'A 160% hit, 80% harder while foes must target a teammate. You go first next round', ['enemy', 'melee', 1], 'spark',
      { kind: 'hit', power: 1.6, bonus: { when: 'drawn', by: 0.8 } }, { kind: 'hurry', to: 'self' }),
    signature: grows(skill('chainSpark', 'Chain Spark', 'A 190% hit that jumps to the other foes for half', ['enemy', 'ranged', 3], 'spark',
      { kind: 'hit', power: 1.9, splash: 0.5 }), '30% chance to shock each foe it jumps to', { kind: 'status', status: 'shock', chance: 0.3, to: 'others' }),
  },
  shortfuse: {
    knack: skill('litFuse', 'Lit Fuse', 'Plant a fuse that goes off after the next turn of its bearer, for 190% and 40% more per hit until then. If the bearer falls, it jumps', ['enemy', 'ranged', 2], 'spark',
      { kind: 'condition', id: 'fuse', turns: 1, to: 'target', amount: 1.9 }),
    signature: skill('burnTheCandle', 'Burn the Candle', 'A 235% hit that costs you 16% of your HP', ['enemy', 'melee', 3], 'gloom',
      { kind: 'hit', power: 2.35 }, { kind: 'recoil', share: 0.16 }),
  },
  filabee: {
    knack: skill('royalJelly', 'Royal Jelly', 'Take 2 turns off all cooldowns of a teammate, and heal it by 33%', ['ally', 'support', 2], 'spark',
      { kind: 'refresh', turns: 2, to: 'target' }, { kind: 'heal', share: 0.33, to: 'target' }),
    signature: grows(skill('overcharge', 'Overcharge', 'Raise the attack of a teammate by 60% for 3 turns and gain 25 Momentum', ['ally', 'support', 3], 'spark',
      { kind: 'condition', id: 'atkUp', turns: 3, to: 'target', amount: 0.6 }, { kind: 'momentum', amount: 25 }), 'Also raises its speed', { kind: 'condition', id: 'spdUp', turns: 3, to: 'target' }),
  },
  coilossus: {
    knack: skill('magnetFist', 'Magnet Fist', 'Take over the barrier of the target, hit it for 150%, and make it target you on its next turn', ['enemy', 'melee', 2], 'spark',
      { kind: 'steal', what: 'barrier' }, { kind: 'hit', power: 1.5 }, { kind: 'lure' }),
    signature: skill('groundingCoil', 'Grounding Coil', 'Foes must target you until your next turn. Raise a barrier, and a coat that shocks attackers for 3 turns', ['self', 'guard', 4], 'spark',
      { kind: 'taunt' }, { kind: 'barrier', scale: 1.3, to: 'self' }, { kind: 'condition', id: 'static', turns: 3, to: 'self' }),
  },
  fizzard: {
    knack: skill('slowMatch', 'Slow Match', 'A 95% hit now, and another of 90% at the start of your next turn', ['enemy', 'ranged', 1], 'spark',
      { kind: 'hit', power: 0.95 }, { kind: 'later', style: 'ranged', effects: [{ kind: 'hit', power: 0.9 }] }),
    signature: becomes(skill('grandFinale', 'Grand Finale', 'Light it now. At the start of your next turn it hits every foe for 120%, unless you faint first', ['foes', 'support', 4], 'spark',
      { kind: 'later', style: 'area', effects: [{ kind: 'hit', power: 1.2, to: 'foes' }] }),
    'It may also burn them', 'Light it now. At the start of your next turn it hits every foe for 120%, with a 50% chance to burn, unless you faint first',
    [{ kind: 'later', style: 'area', effects: [{ kind: 'hit', power: 1.2, to: 'foes' }, { kind: 'status', status: 'burn', chance: 0.5, to: 'foes' }] }]),
  },
} satisfies Record<string, Kit>;
