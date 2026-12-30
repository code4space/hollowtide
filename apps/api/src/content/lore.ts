import type { PersonId } from './cast.js';
import { ARRIVALS } from './lore/arrivals.js';
import { BLOOM } from './lore/bloom.js';
import { EMBER } from './lore/ember.js';
import { FROST } from './lore/frost.js';
import { GALE } from './lore/gale.js';
import { GLOOM } from './lore/gloom.js';
import { LUMEN } from './lore/lumen.js';
import { SLEEPERS } from './lore/sleepers.js';
import { SPARK } from './lore/spark.js';
import { STONE } from './lore/stone.js';
import { TIDE } from './lore/tide.js';
import { VENOM } from './lore/venom.js';
import { WARDENS } from './lore/wardens.js';
import type { Species } from './species.js';

export interface Secret { hint: string; text: string }
export interface Lore {
  epithet: string; size: string; diet: string; habitat: string;
  // Never names it, unmet players read this
  rumour: string;
  origin: string; nature: string; gift: string; growth: string;
  secrets: [Secret, Secret]; note: { by: PersonId; text: string };
}

export const LORE: Record<string, Lore> = { ...TIDE, ...EMBER, ...BLOOM, ...GALE, ...STONE, ...SPARK, ...FROST, ...VENOM, ...GLOOM, ...LUMEN, ...WARDENS, ...SLEEPERS, ...ARRIVALS };
export const loreOf = ({ name }: Species): Lore => {
  const lore = LORE[name.toLowerCase()];
  if (!lore) throw new Error(`Nobody wrote about ${name}`);
  return lore;
};
