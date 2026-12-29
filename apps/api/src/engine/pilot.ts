import type { BattleAction, Stance } from '@hollowtide/contracts';
import { chooseIntent } from './ai.js';
import type { BattleState, Unit } from './types.js';

// What the first mate would do now, from what the player can see. A command comes before the move and never ends the turn
export type Pilot = (state: BattleState, unit: Unit, stance: Stance) => BattleAction;

// STAND-IN: replaced by the first mate
export const pilot: Pilot = (state, unit) => chooseIntent(state, unit, 'elite', 0).action;
