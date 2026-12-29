import { grows, skill, ultimate, type Kit } from '../effects.js';

export const GLOOM_KITS = {
  mopewing: {
    knack: skill('dirge', 'Dirge', 'A 105% hit. The target cannot use skills on its next turn', ['enemy', 'ranged', 2], 'gloom',
      { kind: 'hit', power: 1.05 }, { kind: 'condition', id: 'muffled', turns: 1, to: 'target' }),
    signature: grows(skill('requiem', 'Requiem', 'Lower the attack of every foe by 10% for 2 turns', ['foes', 'area', 4], 'gloom',
      { kind: 'condition', id: 'atkDown', turns: 2, to: 'foes', amount: 0.1 }), 'Also hits them for 20%', { kind: 'hit', power: 0.2, to: 'foes' }),
    ultimate: ultimate('playThemHome', 'Play Them Home', 'The team restores 14% HP, and a fallen teammate stands up with 25% HP. With nobody to call, the team has 25% more attack for 2 turns', 'team', 'gloom',
      { kind: 'heal', share: 0.14, to: 'team' }, { kind: 'revive', share: 0.25, otherwise: [{ kind: 'condition', id: 'atkUp', turns: 2, to: 'team', amount: 0.25 }] }),
  },
  lullamoth: {
    knack: skill('hush', 'Hush', 'A 70% hit, then a 90% chance to put the target to sleep', ['enemy', 'ranged', 3], 'gloom',
      { kind: 'hit', power: 0.7 }, { kind: 'status', status: 'sleep', chance: 0.9, to: 'target' }),
    signature: skill('dreamDust', 'Dream Dust', 'Bring Long Dusk. Heal the team by 18%, and 8% more for each sleeping foe', ['team', 'support', 4], 'lumen',
      { kind: 'weather', id: 'longDusk' }, { kind: 'heal', share: 0.18, to: 'team', perFoe: { status: 'sleep', by: 0.08 } }),
    ultimate: ultimate('goodNightAll', 'Good Night, All', 'Each foe has a 75% chance to fall asleep. The team restores 20% HP', 'team', 'gloom',
      { kind: 'status', status: 'sleep', chance: 0.75, to: 'foes' }, { kind: 'heal', share: 0.2, to: 'team' }),
  },
  lurelet: {
    knack: skill('bait', 'Bait', 'Foes must target you until your next turn, and you strike back at 100%. Raise a barrier. Your next hit is 60% harder', ['self', 'guard', 3], 'gloom',
      { kind: 'taunt' }, { kind: 'condition', id: 'counter', turns: 0, to: 'self', amount: 1 }, { kind: 'barrier', scale: 1.2, to: 'self' }, { kind: 'ready', power: 0.6 }),
    signature: grows(skill('falseLight', 'False Light', 'A 150% hit that restores HP equal to 55% of the damage', ['enemy', 'melee', 3], 'gloom',
      { kind: 'hit', power: 1.5, drain: 0.55 }), 'Also takes over one helpful effect', { kind: 'steal', what: 'boon' }),
    ultimate: ultimate('comeCloser', 'Come a Little Closer', 'The deep opens its mouth: a 265% hit that restores HP equal to 35% of the damage and takes over one buff. The others take 30% of it', 'enemy', 'gloom',
      { kind: 'steal', what: 'boon' }, { kind: 'hit', power: 2.65, drain: 0.35, splash: 0.3 }),
  },
  hollowulf: {
    knack: skill('packCall', 'Pack Call', 'A 145% hit, and every teammate strikes the same target for 70%, or 120% if it is Marked', ['enemy', 'melee', 2], 'bloom',
      { kind: 'hit', power: 1.45 }, { kind: 'assist', power: 0.7, ifMarked: 1.2 }),
    signature: skill('hollowHowl', 'Hollow Howl', 'A 225% hit, 60% harder on a target below half HP', ['enemy', 'ranged', 3], 'gloom',
      { kind: 'hit', power: 2.25, bonus: { when: 'wounded', by: 0.6 } }),
    ultimate: ultimate('oldPack', 'The Old Pack', 'A 210% hit. Then the pack is there again: for 3 rounds it strikes a random foe each round', 'enemy', 'gloom',
      { kind: 'hit', power: 2.1 }, { kind: 'summon', id: 'shade', rounds: 3 }),
  },
} satisfies Record<string, Kit>;
