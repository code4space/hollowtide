import type { Companion } from '../companions.js';
import { GALE } from './gale.js';

const NAMES = ['crumbino', 'chimlet', 'capybarrow', 'aspicle', 'egretful', 'hibernaut', 'chinchillow', 'stingalong', 'monocalf', 'dragonflute', 'astrolabrador', 'waddlet', 'jouley'];
// STAND-IN: replaced by the companions of the new families
export const ARRIVALS: Record<string, Companion> = Object.fromEntries(NAMES.map((name) => [name, GALE.kitelet!]));
