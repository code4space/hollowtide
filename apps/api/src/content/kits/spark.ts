import { becomes, grows, skill, ultimate, type Kit } from '../effects.js';

export const SPARK_KITS = {
  hopfuse: {
    knack: skill('boltDash', 'Bolt Dash', 'A 160% hit, 80% harder while foes must target a teammate. You go first next round', ['enemy', 'melee', 1], 'spark',
      { kind: 'hit', power: 1.6, bonus: { when: 'drawn', by: 0.8 } }, { kind: 'hurry', to: 'self' }),
    signature: grows(skill('chainSpark', 'Chain Spark', 'A 190% hit that jumps to the other foes for half', ['enemy', 'ranged', 3], 'spark',
      { kind: 'hit', power: 1.9, splash: 0.5 }), '30% chance to shock each foe it jumps to', { kind: 'status', status: 'shock', chance: 0.3, to: 'others' }),
    ultimate: ultimate('beforeTheThunder', 'Before the Thunder', 'Four strikes of 80% before anyone hears one, at random foes, the first at your target. Each foe has a 35% chance to be shocked, and you go first next round', 'enemy', 'spark',
      { kind: 'volley', power: 0.8, shots: 4 }, { kind: 'status', status: 'shock', chance: 0.35, to: 'foes' }, { kind: 'hurry', to: 'self' }),
  },
  shortfuse: {
    knack: skill('litFuse', 'Lit Fuse', 'Plant a fuse that goes off after the next turn of its bearer, for 190% and 40% more per hit until then. If the bearer falls, it jumps', ['enemy', 'ranged', 2], 'spark',
      { kind: 'condition', id: 'fuse', turns: 1, to: 'target', amount: 1.9 }),
    signature: skill('burnTheCandle', 'Burn the Candle', 'A 235% hit that costs you 16% of your HP', ['enemy', 'melee', 3], 'gloom',
      { kind: 'hit', power: 2.35 }, { kind: 'recoil', share: 0.16 }),
    ultimate: ultimate('burnItAll', 'Burn It All', 'Everything at once: a 470% hit that costs you 25% of your HP', 'enemy', 'gloom',
      { kind: 'hit', power: 4.7 }, { kind: 'recoil', share: 0.25 }),
  },
  filabee: {
    knack: skill('royalJelly', 'Royal Jelly', 'Take 2 turns off all cooldowns of a teammate, and heal it by 33%', ['ally', 'support', 2], 'spark',
      { kind: 'refresh', turns: 2, to: 'target' }, { kind: 'heal', share: 0.33, to: 'target' }),
    signature: grows(skill('overcharge', 'Overcharge', 'Raise the attack of a teammate by 60% for 3 turns and gain 25 Momentum', ['ally', 'support', 3], 'spark',
      { kind: 'condition', id: 'atkUp', turns: 3, to: 'target', amount: 0.6 }, { kind: 'momentum', amount: 25 }), 'Also raises its speed', { kind: 'condition', id: 'spdUp', turns: 3, to: 'target' }),
    ultimate: ultimate('swarmSeason', 'Swarm Season', 'The team restores 12% HP and has 30% more attack for 2 turns. A Swarm joins for 3 rounds and stings random foes each round', 'team', 'spark',
      { kind: 'heal', share: 0.12, to: 'team' }, { kind: 'condition', id: 'atkUp', turns: 2, to: 'team', amount: 0.3 }, { kind: 'summon', id: 'swarm', rounds: 3 }),
  },
  coilossus: {
    knack: skill('magnetFist', 'Magnet Fist', 'Take over the barrier of the target, hit it for 150%, and make it target you on its next turn', ['enemy', 'melee', 2], 'spark',
      { kind: 'steal', what: 'barrier' }, { kind: 'hit', power: 1.5 }, { kind: 'lure' }),
    signature: skill('groundingCoil', 'Grounding Coil', 'Foes must target you until your next turn. Raise a barrier, and a coat that shocks attackers for 3 turns', ['self', 'guard', 4], 'spark',
      { kind: 'taunt' }, { kind: 'barrier', scale: 1.3, to: 'self' }, { kind: 'condition', id: 'static', turns: 3, to: 'self' }),
    ultimate: ultimate('groundZero', 'Ground Zero', 'Let the whole charge go: hit every foe for 100%, with a 60% chance to shock. Raise a strong barrier', 'foes', 'spark',
      { kind: 'hit', power: 1, to: 'foes' }, { kind: 'status', status: 'shock', chance: 0.6, to: 'foes' }, { kind: 'barrier', scale: 2.2, to: 'self' }),
  },
  fizzard: {
    knack: skill('slowMatch', 'Slow Match', 'A 130% hit now, and another of 130% at the start of your next turn', ['enemy', 'ranged', 1], 'spark',
      { kind: 'hit', power: 1.3 }, { kind: 'later', style: 'ranged', effects: [{ kind: 'hit', power: 1.3 }] }),
    signature: becomes(skill('grandFinale', 'Grand Finale', 'Light it now. At the start of your next turn it hits every foe for 200%, unless you faint first', ['foes', 'support', 4], 'spark',
      { kind: 'later', style: 'area', effects: [{ kind: 'hit', power: 2, to: 'foes' }] }),
    'A Pinwheel spins until then', 'Light it now. At the start of your next turn it hits every foe for 200%, unless you faint first. A Pinwheel spits sparks for 2 rounds',
    [{ kind: 'summon', id: 'pinwheel', rounds: 2 }, { kind: 'later', style: 'area', effects: [{ kind: 'hit', power: 2, to: 'foes' }] }]),
    ultimate: ultimate('lastOneTruly', 'The Last One, Truly', 'Hit every foe for 100%. It was not the last one: at the start of your next turn, every foe is hit for 145% more', 'foes', 'spark',
      { kind: 'hit', power: 1, to: 'foes' }, { kind: 'later', style: 'area', effects: [{ kind: 'hit', power: 1.45, to: 'foes' }] }),
  },
  reelectric: {
    knack: skill('castOff', 'Cast Off', 'A 125% hit that slows the target for 2 turns and sends it to the end of the round', ['enemy', 'ranged', 2], 'frost',
      { kind: 'hit', power: 1.25 }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'target' }, { kind: 'delay' }),
    signature: skill('reelIn', 'Reel In', 'A 215% hit with a 35% chance to shock. The teammate whose turn is nearest acts next', ['enemy', 'melee', 3], 'spark',
      { kind: 'hit', power: 2.15 }, { kind: 'status', status: 'shock', chance: 0.35, to: 'target' }, { kind: 'hurry', to: 'next' }),
    ultimate: ultimate('wholeLine', 'The Whole Line', 'Everybody on one line: hit every foe for 100% and send them to the end of the round. You go first next round', 'foes', 'spark',
      { kind: 'hit', power: 1, to: 'foes' }, { kind: 'delay', to: 'foes' }, { kind: 'hurry', to: 'self' }),
  },
} satisfies Record<string, Kit>;
