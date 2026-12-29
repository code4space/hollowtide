import type { SkillEffect } from './effects.js';
import { ARRIVAL_MASTERIES } from './masteries/arrivals.js';

// What rank 5 makes of one ability. Text stands on the card, without a full stop
export interface Mastery { name: string; text: string; add?: SkillEffect[]; change?: (effects: SkillEffect[]) => SkillEffect[]; sooner?: number }
// By the id of the ability
export const MASTERIES: Record<string, Mastery> = { ...ARRIVAL_MASTERIES };
