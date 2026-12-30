import type { CareAct, Food, Gift, NatureId, StoryLine } from '@hollowtide/contracts';
import { ARRIVALS } from './companions/arrivals.js';
import { BLOOM } from './companions/bloom.js';
import { EMBER } from './companions/ember.js';
import { FROST } from './companions/frost.js';
import { GALE } from './companions/gale.js';
import { GLOOM } from './companions/gloom.js';
import { LUMEN } from './companions/lumen.js';
import { SPARK } from './companions/spark.js';
import { STONE } from './companions/stone.js';
import { TIDE } from './companions/tide.js';
import { VENOM } from './companions/venom.js';
import type { MemoryKey } from './memories.js';
import { isGreatBeast, youngest, type Species } from './species.js';

export type IslandId = 'drybell' | 'lanternmire' | 'kiln' | 'vane' | 'stillwater';
export interface Scene { title: string; lines: StoryLine[] }
// Counted from the day it asks
export type ErrandNeed = { memory: MemoryKey; target: number } | { visit: IslandId; target: 1 } | { care: CareAct; target: number };
export interface Keepable { name: string; text: string }

// One for each family. Every form shares it, so no line depends on size or shape
export interface Companion {
  nature: NatureId;
  food: Food; gift: Gift; loves: CareAct; dislikes: CareAct;
  // Island it is happy to see again
  home: IslandId;
  // How it takes each act when it welcomes it
  acts: Record<CareAct, string>;
  // How it says no
  refuses: string;
  // What talking brings out at Wary, Curious, Close and Soulbound
  talk: [string, string, string, string];
  emote: Keepable; idle: Keepable; greeting: Keepable;
  accessory: Keepable; skin: Keepable; voice: Keepable;
  errand: { title: string; text: string; done: string; need: ErrandNeed };
  // One at Close, one at Soulbound
  scenes: [Scene, Scene];
  // Last page of the Almanac, opened by a soulbound friend
  page: { hint: string; text: string };
}

// Keyed by the youngest form
export const COMPANIONS: Record<string, Companion> = { ...TIDE, ...EMBER, ...BLOOM, ...GALE, ...STONE, ...SPARK, ...FROST, ...VENOM, ...GLOOM, ...LUMEN, ...ARRIVALS };
// Great beasts keep to themselves
export const natureOf = (species: Species): NatureId | null => (isGreatBeast(species) || species.source === 'part' ? null : companionOf(species).nature);
export function companionOf(species: Species): Companion {
  const { name } = youngest(species);
  const companion = COMPANIONS[name.toLowerCase()];
  if (!companion) throw new Error(`Nobody knows what ${name} likes`);
  return companion;
}
