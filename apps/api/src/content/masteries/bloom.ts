import type { Mastery } from '../masteries.js';
import { adds, deepens } from './write.js';

export const BLOOM_MASTERIES: Record<string, Mastery> = {
  nectar: adds('The Last Drop', 'The weakest teammate restores 5% HP as well', { kind: 'heal', share: 0.05, to: 'weakest' }),
  petalShelter: adds('Evergreen', 'Each of them restores another 3% HP on its next turn', { kind: 'condition', id: 'regen', turns: 1, to: 'team', amount: 0.03 }),
  brambleDare: adds('Rusty Thorns', 'Whoever hits you has a 25% chance to be poisoned', { kind: 'condition', id: 'toxin', turns: 0, to: 'self', amount: 0.25 }),
  thornHarvest: deepens('Winter Store', 'Restores HP equal to 15% of the damage', 'hit', () => ({ drain: 0.15 })),
  sporeCloud: adds('Fairy Ring', 'The target has 10% less attack for 2 turns', { kind: 'condition', id: 'atkDown', turns: 2, to: 'target', amount: 0.1 }),
  sporeDive: deepens('Straight Down', 'A critical hit is 20% more likely', 'hit', ({ critBonus = 0 }) => ({ critBonus: critBonus + 0.2 })),
  graveSeeds: adds('First Fruits', 'Your weakest teammate restores 5% HP at once', { kind: 'heal', share: 0.05, to: 'weakest' }),
  deepRoots: adds('Holding Ground', 'The roots mend 1 Guard for the whole team', { kind: 'mend', guard: 1, to: 'team' }),
  playIn: adds('Upbeat', 'You gain 8 Momentum', { kind: 'momentum', amount: 8 }),
  parade: adds('Drum Major', 'The team has 10% more attack for 1 turn', { kind: 'condition', id: 'atkUp', turns: 1, to: 'team', amount: 0.1 }),
  underGlass: deepens('Double Glazing', 'The glass holds another 10% of your HP', 'glass', ({ scale }) => ({ scale: scale + 0.1 })),
  shakeTheGlobe: adds('First Flurry', 'Each foe has a 25% chance to be chilled', { kind: 'status', status: 'chill', chance: 0.25, to: 'foes' }),
  aMinuteAgo: adds('Before You Knew It', 'It restores 5% HP on top, whatever it lost', { kind: 'heal', share: 0.05, to: 'target' }),
  teaAtFour: adds('Good Biscuits', 'You gain 10 Momentum', { kind: 'momentum', amount: 10 }),
};
