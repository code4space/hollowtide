import type { Mastery } from '../masteries.js';
import { adds, deepens } from './write.js';

export const ELEMENT_MASTERIES: Record<string, Mastery> = {
  riptideCoil: adds('Drag Under', 'The other side loses 8 Momentum', { kind: 'sap', amount: 8 }),
  kindlebrand: deepens('White Embers', 'Ignores 15% of the defence', 'hit', () => ({ ignoreDefence: 0.15 })),
  sapLash: deepens('Sweet Sap', 'Another 15% of the damage comes back as HP', 'hit', ({ drain = 0 }) => ({ drain: drain + 0.15 })),
  squallDive: adds('Out of Nowhere', 'You go first next round', { kind: 'hurry', to: 'self' }),
  screeFall: deepens('Loose Stones', 'The other foes take 10% of it', 'hit', () => ({ splash: 0.1 })),
  arcLash: deepens('Short Circuit', 'Chips 1 more Guard', 'hit', ({ guardDamage = 0 }) => ({ guardDamage: guardDamage + 1 })),
  rimebite: deepens('Frostbite', '20% harder on a chilled target', 'hit', () => ({ bonus: { when: 'chill', by: 0.2 } })),
  murkNeedle: adds('Bitter Drip', 'The target gets 25% less from healing for 2 turns', { kind: 'condition', id: 'withered', turns: 2, to: 'target', amount: 0.25 }),
  dreamSnare: deepens('Heavy Eyes', 'Sleep comes 10% more often', 'status', ({ chance }) => ({ chance: Math.min(1, chance + 0.1) })),
  daystarLance: deepens('High Noon', 'The Mark stays 1 turn longer', 'condition', ({ turns }) => ({ turns: turns + 1 })),
};
