import type { Kit } from '../effects.js';
import { HARROWHULL_MOVES } from '../sleepers/harrowhull.js';

// Three of its moves for the Almanac. In a fight it follows its pattern
export const SLEEPER_KITS = {
  harrowhull: { knack: HARROWHULL_MOVES.loosePlanks, signature: HARROWHULL_MOVES.inkBroadside, ultimate: HARROWHULL_MOVES.everybodyUnder },
} satisfies Record<string, Kit>;
