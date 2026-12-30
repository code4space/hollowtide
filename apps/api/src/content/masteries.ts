import type { SkillEffect } from './effects.js';
import { ARRIVAL_MASTERIES } from './masteries/arrivals.js';
import { BLOOM_MASTERIES } from './masteries/bloom.js';
import { ELEMENT_MASTERIES } from './masteries/elements.js';
import { EMBER_MASTERIES } from './masteries/ember.js';
import { FROST_MASTERIES } from './masteries/frost.js';
import { GALE_MASTERIES } from './masteries/gale.js';
import { GLOOM_MASTERIES } from './masteries/gloom.js';
import { LUMEN_MASTERIES } from './masteries/lumen.js';
import { SPARK_MASTERIES } from './masteries/spark.js';
import { STONE_MASTERIES } from './masteries/stone.js';
import { TIDE_MASTERIES } from './masteries/tide.js';
import { VENOM_MASTERIES } from './masteries/venom.js';

// What rank 5 makes of one ability. Text stands on the card, without a full stop
export interface Mastery { name: string; text: string; add?: SkillEffect[]; change?: (effects: SkillEffect[]) => SkillEffect[]; sooner?: number }
// By the id of the ability
export const MASTERIES: Record<string, Mastery> = {
  ...ELEMENT_MASTERIES, ...BLOOM_MASTERIES, ...EMBER_MASTERIES, ...FROST_MASTERIES, ...GALE_MASTERIES, ...GLOOM_MASTERIES,
  ...LUMEN_MASTERIES, ...SPARK_MASTERIES, ...STONE_MASTERIES, ...TIDE_MASTERIES, ...VENOM_MASTERIES, ...ARRIVAL_MASTERIES,
};
