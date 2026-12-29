import type { Lore } from '../lore.js';
import { GALE } from './gale.js';

const NAMES = [
  'crumbino', 'rotinoo', 'chimlet', 'fumigator', 'capybarrow', 'aspicle', 'cobrrra', 'egretful', 'hibernaut', 'chinchillow', 'eiderdowager', 'stingalong', 'scorpylon', 'monocalf', 'telescopard',
  'dragonflute', 'astrolabrador', 'waddlet', 'mallardroit', 'jouley', 'wombattery',
];
// STAND-IN: replaced by the pages of the new families
export const ARRIVALS: Record<string, Lore> = Object.fromEntries(NAMES.map((name) => [name, GALE.kitelet!]));
