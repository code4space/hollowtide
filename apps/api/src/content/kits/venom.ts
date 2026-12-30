import { becomes, grows, skill, ultimate, type Kit } from '../effects.js';

export const VENOM_KITS = {
  nudibrat: {
    knack: skill('bitterTaste', 'Bitter Taste', 'A 135% hit. The target gets half as much from healing for 3 turns', ['enemy', 'melee', 1], 'venom',
      { kind: 'hit', power: 1.35 }, { kind: 'condition', id: 'withered', turns: 3, to: 'target' }),
    signature: grows(skill('slowPaint', 'Slow Paint', 'A 170% hit that poisons and Marks the target for 3 turns', ['enemy', 'ranged', 3], 'venom',
      { kind: 'hit', power: 1.7 }, { kind: 'status', status: 'poison', chance: 1, to: 'target' }, { kind: 'condition', id: 'marked', turns: 3, to: 'target' }),
    'Poisons every foe', { kind: 'status', status: 'poison', chance: 1, to: 'others' }),
    ultimate: ultimate('lastWarning', 'Last Warning', 'A 255% hit, 40% harder on a poisoned target. Every foe is poisoned and gets half as much from healing for 3 turns', 'enemy', 'venom',
      { kind: 'hit', power: 2.55, bonus: { when: 'poison', by: 0.4 } }, { kind: 'status', status: 'poison', chance: 1, to: 'foes' }, { kind: 'condition', id: 'withered', turns: 3, to: 'foes' }),
  },
  nudibastion: {
    knack: skill('toxicDare', 'Toxic Dare', 'Raise a thin barrier. Foes must target you until your next turn, with a 70% chance to be poisoned', ['self', 'guard', 2], 'venom',
      { kind: 'taunt' }, { kind: 'barrier', scale: 0.7, to: 'self' }, { kind: 'condition', id: 'toxin', turns: 0, to: 'self' }),
    signature: skill('livingReef', 'Living Reef', 'Bring Overgrowth and hit for 105%. Raise a barrier, 40% stronger for each poisoned foe', ['enemy', 'melee', 3], 'stone',
      { kind: 'weather', id: 'overgrowth' }, { kind: 'hit', power: 1.05 }, { kind: 'barrier', scale: 1.7, to: 'self', perFoe: { status: 'poison', by: 0.4 } }),
    ultimate: ultimate('coralCathedral', 'Coral Cathedral', 'Build in one breath: the team gets a barrier and wears a coat that may poison attackers for 2 turns. A 130% hit from your defence', 'enemy', 'stone',
      { kind: 'barrier', scale: 1.6, to: 'team' }, { kind: 'condition', id: 'toxin', turns: 2, to: 'team' }, { kind: 'hit', power: 1.3, uses: 'def' }),
  },
  tonicat: {
    knack: skill('secondOpinion', 'Second Opinion', 'Heal a teammate by 30% and move everything bad on it to the healthiest foe', ['ally', 'support', 1], 'venom',
      { kind: 'pass' }, { kind: 'heal', share: 0.3, to: 'target' }),
    signature: becomes(skill('bitterMedicine', 'Bitter Medicine', 'Heal a teammate by 38%, and 8% more for each poisoned foe. Slows it for 2 turns', ['ally', 'support', 3], 'venom',
      { kind: 'heal', share: 0.38, to: 'target', perFoe: { status: 'poison', by: 0.08 } }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'target' }),
    'No longer slows', 'Heal a teammate by 38%, and 8% more for each poisoned foe',
    [{ kind: 'heal', share: 0.38, to: 'target', perFoe: { status: 'poison', by: 0.08 } }]),
    ultimate: ultimate('strongMedicine', 'Strong Medicine', 'Everything bad on the team goes to the healthiest foe. The team restores 24% HP, and every foe is poisoned', 'team', 'venom',
      { kind: 'pass', to: 'team' }, { kind: 'heal', share: 0.24, to: 'team' }, { kind: 'status', status: 'poison', chance: 1, to: 'foes' }),
  },
  bogre: {
    knack: skill('gulp', 'Gulp', 'Eat the barrier of the target, heal yourself by as much, then hit for 135%', ['enemy', 'melee', 1], 'venom',
      { kind: 'devour' }, { kind: 'hit', power: 1.35 }),
    signature: skill('bogGrip', 'Bog Grip', 'A 110% hit, 50% harder on a poisoned target, that lowers attack and speed for 2 turns', ['enemy', 'melee', 3], 'bloom',
      { kind: 'hit', power: 1.1, bonus: { when: 'poison', by: 0.5 } }, { kind: 'condition', id: 'atkDown', turns: 2, to: 'target' }, { kind: 'condition', id: 'spdDown', turns: 2, to: 'target' }),
    ultimate: ultimate('swallowWhole', 'Swallow Whole', 'Eat the barrier of the target, then bite for 300% and restore HP equal to 60% of the damage. The target has less attack for 2 turns', 'enemy', 'bloom',
      { kind: 'devour' }, { kind: 'hit', power: 3, drain: 0.6 }, { kind: 'condition', id: 'atkDown', turns: 2, to: 'target' }),
  },
  threadle: {
    knack: skill('catchThread', 'Catch Thread', 'Heal a teammate by 25%. Until your next turn, threads catch 45% of each hit on it, and hand it back as healing', ['ally', 'support', 1], 'lumen',
      { kind: 'heal', share: 0.25, to: 'target' }, { kind: 'condition', id: 'threads', turns: 0, to: 'target', amount: 0.45 }),
    signature: grows(skill('morningLoom', 'Morning Loom', 'For 2 turns, threads catch 38% of each hit on the team, and hand it back as healing when they end', ['team', 'support', 4], 'lumen',
      { kind: 'condition', id: 'threads', turns: 2, to: 'team', amount: 0.38 }), 'Also heals the team by 10%', { kind: 'heal', share: 0.1, to: 'team' }),
    ultimate: ultimate('unpickTheDay', 'Unpick the Day', 'Undo it: the team gets back 80% of the HP it lost since your last turn, and 15% more. Threads catch 35% of each hit on it for 2 turns', 'team', 'lumen',
      { kind: 'restore', share: 0.8, to: 'team' }, { kind: 'heal', share: 0.15, to: 'team' }, { kind: 'condition', id: 'threads', turns: 2, to: 'team', amount: 0.35 }),
  },
} satisfies Record<string, Kit>;
