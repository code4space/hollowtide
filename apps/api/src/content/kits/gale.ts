import { forAnyone, grows, skill, type Kit } from '../effects.js';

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
  nyaminyut: {
    knack: forAnyone(skill('nyam', 'Nyam', 'Swallow one effect from anyone on the field: the bad first from friends, the good first from foes. Raise a barrier', ['ally', 'support', 1], 'gloom',
      { kind: 'swallow' }, { kind: 'barrier', scale: 1.6, to: 'self' })),
    signature: grows(skill('nyut', 'Nyut', 'Hit every foe for 45%, 45% harder for each effect you hold. Lets them all out', ['foes', 'area', 3], 'gale',
      { kind: 'hit', power: 0.45, to: 'foes', perHeld: 0.45 }, { kind: 'release' }), 'Also brings Long Dusk', { kind: 'weather', id: 'longDusk' }),
  },
  nyamelody: {
    knack: forAnyone(skill('sweetTooth', 'Sweet Tooth', 'Swallow one effect from anyone: the bad first from friends, the good first from foes. Heal the weakest teammate by 22%', ['ally', 'support', 1], 'gale',
      { kind: 'swallow' }, { kind: 'heal', share: 0.22, to: 'weakest' })),
    signature: skill('musicBox', 'Music Box', 'Heal the team by 12%, and 6% more for each effect you hold. Lets them all out', ['team', 'support', 3], 'lumen',
      { kind: 'heal', share: 0.12, to: 'team', perHeld: 0.06 }, { kind: 'release' }),
  },
  parasquall: {
    knack: skill('openUp', 'Open Up', 'A 140% hit. Brings a Thunderhead, or keeps the weather that is up for 2 more rounds', ['enemy', 'ranged', 2], 'gale',
      { kind: 'hit', power: 1.4 }, { kind: 'weather', id: 'thunderhead', keeps: 2 }),
    signature: grows(skill('cloudburst', 'Cloudburst', 'A 175% hit. In any weather, the other foes take half of it too', ['enemy', 'ranged', 3], 'gale',
      { kind: 'hit', power: 1.75, splash: 0.5, splashInWeather: true }), 'Also poisons the target', { kind: 'status', status: 'poison', chance: 1, to: 'target' }),
  },
} satisfies Record<string, Kit>;
