import type { Mastery } from '../masteries.js';
import { adds, addsForWhom, deepens } from './write.js';

export const FROST_MASTERIES: Record<string, Mastery> = {
  coldShoulder: adds('Not Speaking', 'The other side loses 8 Momentum', { kind: 'sap', amount: 8 }),
  hoarfrostCloak: addsForWhom('Royal Lining', 'Whoever wears it takes 8% less damage until your next turn', 'barrier', (to) => ({ kind: 'condition', id: 'guarded', turns: 0, to, amount: 0.08 })),
  snowblind: adds('Held Breath', 'You restore 5% HP while nobody looks', { kind: 'heal', share: 0.05, to: 'self' }),
  coldStiletto: deepens('Between the Buttons', 'Ignores 20% of the defence', 'hit', () => ({ ignoreDefence: 0.2 })),
  huddle: adds('Cold Noses', 'Whoever hits the huddle has a 20% chance to be chilled', { kind: 'condition', id: 'cloak', turns: 0, to: 'team', amount: 0.2 }),
  snowdrift: adds('Up to the Elbows', 'Every foe has 8% less attack for 1 turn', { kind: 'condition', id: 'atkDown', turns: 1, to: 'foes', amount: 0.08 }),
  stalk: adds('Soft Paws', 'You go first next round', { kind: 'hurry', to: 'self' }),
  auroraFang: deepens('Fed by the Sky', 'Restores HP equal to 10% of the damage', 'hit', () => ({ drain: 0.1 })),
  roomForOne: adds('A Little for Me', 'You keep a thin barrier for yourself', { kind: 'barrier', scale: 0.35, to: 'self' }),
  roomForAll: adds('A Bigger Floe', 'The team takes 8% less damage until your next turn', { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.08 }),
};
