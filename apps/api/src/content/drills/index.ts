import type { PracticeId } from '@hollowtide/contracts';
import { captain } from './captain.js';
import { elements } from './elements.js';
import { together } from './together.js';
import { turns } from './turns.js';
import { ultimates } from './ultimates.js';
import type { Drill } from './types.js';
import { weather } from './weather.js';

export const DRILLS: Partial<Record<PracticeId, Drill>> = { turns, captain, together, weather, elements, ultimates };
