import type { Mastery } from '../masteries.js';
import { adds, deepens } from './write.js';

export const GLOOM_MASTERIES: Record<string, Mastery> = {
  dirge: adds('Second Verse', 'The target has 10% less attack for 2 turns', { kind: 'condition', id: 'atkDown', turns: 2, to: 'target', amount: 0.1 }),
  requiem: adds('For the Living', 'The team restores 3% HP', { kind: 'heal', share: 0.03, to: 'team' }),
  hush: adds('Sleep Well', 'The weakest teammate restores 5% HP in the quiet', { kind: 'heal', share: 0.05, to: 'weakest' }),
  dreamDust: adds('Sand in the Eyes', 'Each foe has a 10% chance to fall asleep', { kind: 'status', status: 'sleep', chance: 0.1, to: 'foes' }),
  bait: deepens('Shorter Line', 'You strike back 25% harder', 'condition', ({ id, amount = 0 }) => (id === 'counter' ? { amount: amount + 0.25 } : {})),
  falseLight: deepens('Nothing Wasted', 'Another 20% of the damage comes back as HP', 'hit', ({ drain = 0 }) => ({ drain: drain + 0.2 })),
  packCall: deepens('The Whole Pack', 'Each teammate strikes 10% harder', 'assist', ({ power, ifMarked }) => ({ power: power + 0.1, ifMarked: ifMarked + 0.1 })),
  hollowHowl: adds('Warm Trail', 'The target is Marked for 1 turn', { kind: 'condition', id: 'marked', turns: 1, to: 'target' }),
};
