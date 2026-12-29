import type { Mastery } from '../masteries.js';
import { adds, addsInside, deepens } from './write.js';

export const SPARK_MASTERIES: Record<string, Mastery> = {
  boltDash: adds('Hot on Its Heels', 'The target has a 25% chance to be shocked', { kind: 'status', status: 'shock', chance: 0.25, to: 'target' }),
  chainSpark: adds('Blown Fuses', 'The other side loses 10 Momentum', { kind: 'sap', amount: 10 }),
  litFuse: deepens('Double Powder', 'The blast is another 25% stronger', 'condition', ({ id, amount = 0 }) => (id === 'fuse' ? { amount: amount + 0.25 } : {})),
  burnTheCandle: deepens('Wick to Spare', 'It costs you only half as much', 'recoil', ({ share }) => ({ share: share / 2 })),
  royalJelly: adds('A Spoon for the Bee', 'You restore 6% HP yourself', { kind: 'heal', share: 0.06, to: 'self' }),
  overcharge: adds('Fit to Burst', 'Its next hit chips 1 more Guard', { kind: 'ready', to: 'target', guard: 1 }),
  magnetFist: adds('Strong Field', 'Loose iron leaves you a thin barrier', { kind: 'barrier', scale: 0.35, to: 'self' }),
  groundingCoil: adds('Well Earthed', 'You take 15% less damage until your next turn', { kind: 'condition', id: 'guarded', turns: 0, to: 'self', amount: 0.15 }),
  slowMatch: addsInside('Still Smoking', 'The second hit has a 25% chance to burn', 'later', { kind: 'status', status: 'burn', chance: 0.25, to: 'target' }),
  grandFinale: adds('Stand Well Back', 'You take 20% less damage until it goes off', { kind: 'condition', id: 'guarded', turns: 0, to: 'self', amount: 0.2 }),
  castOff: adds('Barbed Hook', 'The target has 12% less defence for 2 turns', { kind: 'condition', id: 'defDown', turns: 2, to: 'target', amount: 0.12 }),
  reelIn: adds('Keep the Tension', 'The next teammate has 15% more attack for 1 turn', { kind: 'condition', id: 'atkUp', turns: 1, to: 'next', amount: 0.15 }),
};
