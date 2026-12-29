import type { Outfit } from '../kit/outfit.ts'
import { BLOOM_OUTFITS } from './bloom.ts'
import { OUTFITS_DREAMS } from './dreams.ts'
import { EMBER_OUTFITS } from './ember.ts'
import { OUTFITS_FROST } from './frost.ts'
import { OUTFITS_GALE } from './gale.ts'
import { OUTFITS_GLOOM } from './gloom.ts'
import { OUTFITS_LUMEN } from './lumen.ts'
import { OUTFITS_A } from './new-a.ts'
import { OUTFITS_B } from './new-b.ts'
import { OUTFITS_C } from './new-c.ts'
import { OUTFITS_SHORES_A } from './shores-a.ts'
import { SHORES_B_OUTFITS } from './shores-b.ts'
import { OUTFITS_SHORES_C } from './shores-c.ts'
import { OUTFITS_SPARK } from './spark.ts'
import { OUTFITS_STONE } from './stone.ts'
import { TIDE_OUTFITS } from './tide.ts'
import { OUTFITS_VENOM } from './venom.ts'

export const OUTFITS: Outfit[] = [
  ...TIDE_OUTFITS, ...EMBER_OUTFITS, ...BLOOM_OUTFITS, ...OUTFITS_GALE, ...OUTFITS_STONE, ...OUTFITS_SPARK, ...OUTFITS_FROST, ...OUTFITS_VENOM, ...OUTFITS_GLOOM, ...OUTFITS_LUMEN,
  ...OUTFITS_A, ...OUTFITS_B, ...OUTFITS_C, ...OUTFITS_DREAMS, ...SHORES_B_OUTFITS, ...OUTFITS_SHORES_C, ...OUTFITS_SHORES_A,
]
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
