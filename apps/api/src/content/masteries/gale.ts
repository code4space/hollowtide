import type { Mastery } from '../masteries.js';
import { adds, deepens } from './write.js';

export const GALE_MASTERIES: Record<string, Mastery> = {
  loop: deepens('Loop the Loop', 'You slip another 10% of hits', 'condition', ({ id, amount = 0 }) => (id === 'evasion' ? { amount: amount + 0.1 } : {})),
  tailwind: adds('Swept Along', 'You gain 10 Momentum', { kind: 'momentum', amount: 10 }),
  slipVeil: deepens('Gone Again', 'After a slip, its next hit is critical', 'condition', ({ id }) => (id === 'evasion' ? { readies: true } : {})),
  polarCurtain: adds('Cool Shade', 'The team restores 3% HP', { kind: 'heal', share: 0.03, to: 'team' }),
  rainShare: adds('The Longest Drop', 'The weakest teammate restores another 5% HP', { kind: 'heal', share: 0.05, to: 'weakest' }),
  softLanding: adds('Cloud Nine', 'It takes 15% less damage for 1 turn', { kind: 'condition', id: 'guarded', turns: 1, to: 'target', amount: 0.15 }),
  drawIn: adds('What Goes In', 'You gain 6 Momentum', { kind: 'momentum', amount: 6 }),
  deepBreath: deepens('Hold It', 'Your next hit chips 1 more Guard', 'ready', ({ guard = 0 }) => ({ guard: guard + 1 })),
  nyam: adds('Licked Clean', 'You restore 4% HP', { kind: 'heal', share: 0.04, to: 'self' }),
  nyut: adds('Excuse Me', 'The other side loses 10 Momentum', { kind: 'sap', amount: 10 }),
  sweetTooth: adds('Sugar Rush', 'You gain 8 Momentum', { kind: 'momentum', amount: 8 }),
  musicBox: adds('Still Humming', 'The team restores another 3% HP on its next turn', { kind: 'condition', id: 'regen', turns: 1, to: 'team', amount: 0.03 }),
  openUp: adds('Inside Out', 'The target has a 25% chance to be poisoned', { kind: 'status', status: 'poison', chance: 0.25, to: 'target' }),
  cloudburst: deepens('Straight Through', 'Ignores 15% of the defence', 'hit', () => ({ ignoreDefence: 0.15 })),
};
