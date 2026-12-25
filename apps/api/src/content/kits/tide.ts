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
} satisfies Record<string, Kit>;
