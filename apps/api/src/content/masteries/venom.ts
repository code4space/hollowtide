import type { Mastery } from '../masteries.js';
import { adds, deepens } from './write.js';

export const VENOM_MASTERIES: Record<string, Mastery> = {
  bitterTaste: deepens('An Acquired Taste', 'Restores HP equal to 12% of the damage', 'hit', () => ({ drain: 0.12 })),
  slowPaint: adds('Thick Layers', 'The target has 10% less attack for 2 turns', { kind: 'condition', id: 'atkDown', turns: 2, to: 'target', amount: 0.1 }),
  toxicDare: adds('Dare You Twice', 'You take 12% less damage until your next turn', { kind: 'condition', id: 'guarded', turns: 0, to: 'self', amount: 0.12 }),
  livingReef: adds('Fire Coral', 'The target has a 25% chance to be poisoned', { kind: 'status', status: 'poison', chance: 0.25, to: 'target' }),
  secondOpinion: adds('Taste It First', 'You restore 6% HP yourself', { kind: 'heal', share: 0.06, to: 'self' }),
  bitterMedicine: adds('Hair on Your Chest', 'It has 10% more attack for 2 turns', { kind: 'condition', id: 'atkUp', turns: 2, to: 'target', amount: 0.1 }),
  gulp: deepens('Second Helping', 'Restores HP equal to 12% of the damage', 'hit', () => ({ drain: 0.12 })),
  bogGrip: adds('Up to the Knees', 'The target moves to the end of the round', { kind: 'delay' }),
  catchThread: deepens('Tighter Weave', 'The threads catch another 8% of each hit', 'condition', ({ id, amount = 0 }) => (id === 'threads' ? { amount: amount + 0.08 } : {})),
  morningLoom: adds('Mended by Noon', 'The weakest teammate is cured', { kind: 'cure', to: 'weakest' }),
};
