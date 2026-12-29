import type { Kit } from './effects.js';
import { ARRIVAL_KITS } from './kits/arrivals.js';
import { BLOOM_KITS } from './kits/bloom.js';
import { EMBER_KITS } from './kits/ember.js';
import { FROST_KITS } from './kits/frost.js';
import { GALE_KITS } from './kits/gale.js';
import { GLOOM_KITS } from './kits/gloom.js';
import { LUMEN_KITS } from './kits/lumen.js';
import { SLEEPER_KITS } from './kits/sleepers.js';
import { SPARK_KITS } from './kits/spark.js';
import { STONE_KITS } from './kits/stone.js';
import { TIDE_KITS } from './kits/tide.js';
import { VENOM_KITS } from './kits/venom.js';
import { WARDEN_KITS } from './kits/wardens.js';
import type { KitId } from './roster.js';

// One kit for each family line, in no other place
export const KITS: Record<KitId, Kit> = {
  ...TIDE_KITS, ...EMBER_KITS, ...BLOOM_KITS, ...GALE_KITS, ...STONE_KITS, ...SPARK_KITS, ...FROST_KITS, ...VENOM_KITS, ...GLOOM_KITS, ...LUMEN_KITS, ...WARDEN_KITS,
  ...SLEEPER_KITS, ...ARRIVAL_KITS,
};
