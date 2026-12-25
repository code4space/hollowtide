import { grows, skill, type Kit } from '../effects.js';

export const GLOOM_KITS = {
  mopewing: {
    knack: skill('dirge', 'Dirge', 'A 110% hit. The target cannot use skills on its next turn', ['enemy', 'ranged', 2], 'gloom',
      { kind: 'hit', power: 1.1 }, { kind: 'condition', id: 'muffled', turns: 1, to: 'target' }),
    signature: grows(skill('requiem', 'Requiem', 'Lower the attack of every foe by 12% for 2 turns', ['foes', 'area', 4], 'gloom',
      { kind: 'condition', id: 'atkDown', turns: 2, to: 'foes', amount: 0.12 }), 'Also hits them for 20%', { kind: 'hit', power: 0.2, to: 'foes' }),
  },
  lullamoth: {
    knack: skill('hush', 'Hush', 'A 70% hit, then a 90% chance to put the target to sleep', ['enemy', 'ranged', 3], 'gloom',
      { kind: 'hit', power: 0.7 }, { kind: 'status', status: 'sleep', chance: 0.9, to: 'target' }),
    signature: skill('dreamDust', 'Dream Dust', 'Bring Long Dusk. Heal the team by 18%, and 8% more for each sleeping foe', ['team', 'support', 4], 'lumen',
      { kind: 'weather', id: 'longDusk' }, { kind: 'heal', share: 0.18, to: 'team', perFoe: { status: 'sleep', by: 0.08 } }),
  },
  lurelet: {
    knack: skill('bait', 'Bait', 'Foes must target you until your next turn, and you strike back at 100%. Raise a barrier. Your next hit is 60% harder', ['self', 'guard', 3], 'gloom',
      { kind: 'taunt' }, { kind: 'condition', id: 'counter', turns: 0, to: 'self', amount: 1 }, { kind: 'barrier', scale: 1.2, to: 'self' }, { kind: 'ready', power: 0.6 }),
    signature: grows(skill('falseLight', 'False Light', 'A 150% hit that restores HP equal to 55% of the damage', ['enemy', 'melee', 3], 'gloom',
      { kind: 'hit', power: 1.5, drain: 0.55 }), 'Also takes over one helpful effect', { kind: 'steal', what: 'boon' }),
  },
  hollowulf: {
    knack: skill('packCall', 'Pack Call', 'A 110% hit, and every teammate strikes the same target for 60%, or 120% if it is Marked', ['enemy', 'melee', 2], 'bloom',
      { kind: 'hit', power: 1.1 }, { kind: 'assist', power: 0.6, ifMarked: 1.2 }),
    signature: skill('hollowHowl', 'Hollow Howl', 'A 160% hit, 60% harder on a target below half HP', ['enemy', 'ranged', 3], 'gloom',
      { kind: 'hit', power: 1.6, bonus: { when: 'wounded', by: 0.6 } }),
  },
} satisfies Record<string, Kit>;
