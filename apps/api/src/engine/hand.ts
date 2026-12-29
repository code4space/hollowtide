import { chooseCommand, chooseIntent } from './ai.js';
import type { Pilot } from './pilot.js';

// Looks again before every turn, and speaks up when it helps
export const sensibleHand: Pilot = (state, unit) => {
  const word = chooseCommand(state, unit);
  return word ? { type: 'command', commandId: word.id, target: word.target } : chooseIntent(state, unit, 'elite', 0).action;
};
