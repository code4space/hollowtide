import type { Mastery } from '../masteries.js';
import { adds, deepens } from './write.js';

export const STONE_MASTERIES: Record<string, Mastery> = {
  stoneStare: adds('Rough Edges', 'You return 12% of each hit until your next turn', { kind: 'condition', id: 'thorns', turns: 0, to: 'self', amount: 0.12 }),
  standingStones: adds('Shoulder to Shoulder', 'The team takes 8% less damage until your next turn', { kind: 'condition', id: 'guarded', turns: 0, to: 'team', amount: 0.08 }),
  mossBed: adds('Soft Ground', 'It restores another 3% HP a turn for 2 turns', { kind: 'condition', id: 'regen', turns: 2, to: 'target', amount: 0.03 }),
  circleOfStones: adds('Keystone', 'The team restores 3% HP', { kind: 'heal', share: 0.03, to: 'team' }),
  digIn: adds('Found a Coin', 'You gain 8 Momentum', { kind: 'momentum', amount: 8 }),
  undermine: adds('No Floor Left', 'The target moves to the end of the round', { kind: 'delay' }),
  geodeGift: adds('Rough Diamond', 'It has 15% more defence for 2 turns', { kind: 'condition', id: 'defUp', turns: 2, to: 'target', amount: 0.15 }),
  crystalResonance: adds('Perfect Pitch', 'You gain 10 Momentum', { kind: 'momentum', amount: 10 }),
  roll: deepens('Steeper Hill', 'Each turn in a row adds another 5%', 'roll', ({ by }) => ({ by: by + 0.05 })),
  fullStop: adds('Cloud of Dust', 'You slip 15% of hits until your next turn', { kind: 'condition', id: 'evasion', turns: 0, to: 'self', amount: 0.15 }),
};
