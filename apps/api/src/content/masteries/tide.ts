import type { Mastery } from '../masteries.js';
import { adds, deepens } from './write.js';

export const TIDE_MASTERIES: Record<string, Mastery> = {
  shieldOath: adds('Sworn Twice', 'The teammate restores 5% HP', { kind: 'heal', share: 0.05, to: 'target' }),
  shellParry: adds('Riposte', 'You strike back at 40% when hit, until your next turn', { kind: 'condition', id: 'counter', turns: 0, to: 'self', amount: 0.4 }),
  feint: adds('Crowd Pleaser', 'You gain 8 Momentum', { kind: 'momentum', amount: 8 }),
  boardingAction: deepens('A Blade in Each Paw', 'A critical hit is 15% more likely', 'hit', ({ critBonus = 0 }) => ({ critBonus: critBonus + 0.15 })),
  ebbBack: adds('And a Little More', 'It restores 4% HP on top, whatever it lost', { kind: 'heal', share: 0.04, to: 'target' }),
  moonHum: adds('Moonrise', 'The team restores 3% HP at once', { kind: 'heal', share: 0.03, to: 'team' }),
  mirrorRun: adds('Two of Me', 'You slip 15% of hits until your next turn', { kind: 'condition', id: 'evasion', turns: 0, to: 'self', amount: 0.15 }),
  undertow: adds('Out of Breath', 'The target has 15% less attack for 1 turn', { kind: 'condition', id: 'atkDown', turns: 1, to: 'target', amount: 0.15 }),
  heartstring: deepens('Double Knot', 'The string carries another 15% of the healing', 'tie', ({ share }) => ({ share: share + 0.15 })),
  specialDelivery: adds('Postage Due', 'The other side loses 8 Momentum', { kind: 'sap', amount: 8 }),
  potOfTheDay: deepens('Extra Spice', 'That hit is another 12% harder', 'ready', ({ power = 0 }) => ({ power: power + 0.12 })),
  inkTheWindows: adds('Smudged Orders', 'The other side loses 10 Momentum', { kind: 'sap', amount: 10 }),
  stormWarning: deepens('Red Sky at Morning', 'The lightning strikes another 20% harder', 'storm', ({ power }) => ({ power: power + 0.2 })),
  swingBack: adds('Never Down for Long', 'You raise a thin barrier', { kind: 'barrier', scale: 0.4, to: 'self' }),
};
