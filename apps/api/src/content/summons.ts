import type { Element, SummonId } from '@hollowtide/contracts';
import type { SkillEffect } from './effects.js';

export interface SummonDef { name: string; description: string; element: Element; effects: SkillEffect[] }

// Each acts at the start of a round, as long as whoever called it stands
export const SUMMONS: Record<SummonId, SummonDef> = {
  swarm: {
    name: 'Swarm', description: 'Three stings of 26% on random foes, and 4 Momentum', element: 'spark',
    effects: [{ kind: 'volley', power: 0.26, shots: 3 }, { kind: 'momentum', amount: 4 }],
  },
  shade: { name: 'Old Pack', description: 'Strikes a random foe for 70%', element: 'gloom', effects: [{ kind: 'volley', power: 0.7, shots: 1 }] },
  snowman: { name: 'Snowman', description: 'Stands before the weakest teammate as a barrier', element: 'frost', effects: [{ kind: 'barrier', scale: 1.1, to: 'weakest' }] },
  smallSun: { name: 'Small Sun', description: 'Warms the team: everyone restores 5% HP', element: 'lumen', effects: [{ kind: 'heal', share: 0.05, to: 'team' }] },
  pinwheel: {
    name: 'Pinwheel', description: 'Spits a 35% spark at a random foe, with a 35% chance to burn each', element: 'ember',
    effects: [{ kind: 'volley', power: 0.35, shots: 1 }, { kind: 'status', status: 'burn', chance: 0.35, to: 'foes' }],
  },
};
