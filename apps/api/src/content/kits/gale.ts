import { grows, skill, type Kit } from '../effects.js';

export const GALE_KITS = {
  kitelet: {
    knack: skill('loop', 'Loop', 'A 150% hit, then a 35% chance to slip each hit until your next turn', ['enemy', 'melee', 1], 'gale',
      { kind: 'hit', power: 1.5 }, { kind: 'condition', id: 'evasion', turns: 0, to: 'self' }),
    signature: grows(skill('tailwind', 'Tailwind', 'A 215% hit that raises team speed for 2 turns', ['enemy', 'melee', 2], 'gale',
      { kind: 'hit', power: 2.15 }, { kind: 'condition', id: 'spdUp', turns: 2, to: 'team' }), 'Also brings a Thunderhead', { kind: 'weather', id: 'thunderhead' }),
  },
  auroray: {
    knack: skill('slipVeil', 'Slip Veil', 'Heal a teammate by 16% and give it a 35% chance to slip each hit for 2 turns', ['ally', 'support', 2], 'gale',
      { kind: 'heal', share: 0.16, to: 'target' }, { kind: 'condition', id: 'evasion', turns: 2, to: 'target', amount: 0.35 }),
    signature: skill('polarCurtain', 'Polar Curtain', 'The team has a 20% chance to slip each hit for 2 turns. Each foe has a 70% chance to be chilled', ['team', 'support', 4], 'frost',
      { kind: 'condition', id: 'evasion', turns: 2, to: 'team', amount: 0.2 }, { kind: 'status', status: 'chill', chance: 0.7, to: 'foes' }),
  },
  cumulamb: {
    knack: skill('rainShare', 'Rain Share', 'Bring Spring Tide and heal the team by 14%', ['team', 'support', 2], 'tide',
      { kind: 'weather', id: 'springTide' }, { kind: 'heal', share: 0.14, to: 'team' }),
    signature: grows(skill('softLanding', 'Soft Landing', 'Give a teammate a barrier, and 12% HP a turn for 3 turns', ['ally', 'support', 3], 'gale',
      { kind: 'barrier', scale: 2, to: 'target' }, { kind: 'condition', id: 'regen', turns: 3, to: 'target', amount: 0.12 }), 'Also cures it', { kind: 'cure', to: 'target' }),
  },
  bellowhale: {
    knack: skill('drawIn', 'Draw In', 'Foes must target you until your next turn. Raise a barrier and take 12 Momentum from them', ['self', 'guard', 1], 'gale',
      { kind: 'taunt' }, { kind: 'barrier', scale: 1.6, to: 'self' }, { kind: 'sap', amount: 12 }),
    signature: skill('deepBreath', 'Deep Breath', 'Restore 16% HP. Your next hit deals double damage', ['self', 'support', 4], 'tide',
      { kind: 'heal', share: 0.16, to: 'self' }, { kind: 'ready', power: 1 }),
  },
} satisfies Record<string, Kit>;
