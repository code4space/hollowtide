import type { Amounts } from '../economy/ledger.js';
import type { Counter } from '../modules/journal/counters.js';

// Each gives amber once, and counts it
export type AmberFind = 'warden' | 'depth' | 'spire';
export const AMBER_FINDS: Record<AmberFind, Counter> = { warden: 'amberWardens', depth: 'amberDepths', spire: 'amberSpire' };
export const AMBER: Amounts = { amber: 1 };
