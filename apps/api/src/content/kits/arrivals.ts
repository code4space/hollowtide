import type { Kit } from '../effects.js';
import { BLOOM_KITS } from './bloom.js';
import { EMBER_KITS } from './ember.js';
import { FROST_KITS } from './frost.js';
import { GALE_KITS } from './gale.js';
import { GLOOM_KITS } from './gloom.js';
import { LUMEN_KITS } from './lumen.js';
import { SPARK_KITS } from './spark.js';
import { STONE_KITS } from './stone.js';
import { TIDE_KITS } from './tide.js';
import { VENOM_KITS } from './venom.js';

// STAND-IN: replaced by the kits of the new families
export const ARRIVAL_KITS = {
  nyumbra: GALE_KITS.nyaminyut, crumbino: EMBER_KITS.kilnadillo, chimlet: VENOM_KITS.nudibrat, capybarrow: STONE_KITS.mosshenge, aspicle: FROST_KITS.stoatiletto, egretful: GLOOM_KITS.lullamoth,
  hibernaut: TIDE_KITS.brinepup, chinchillow: FROST_KITS.erminkle, stingalong: SPARK_KITS.coilossus, monocalf: LUMEN_KITS.prismite, dragonflute: GALE_KITS.kitelet, astrolabrador: LUMEN_KITS.halcyora,
  waddlet: BLOOM_KITS.sporrow, jouley: SPARK_KITS.filabee,
} satisfies Record<string, Kit>;
