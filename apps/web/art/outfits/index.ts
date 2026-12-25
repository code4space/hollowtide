import type { Outfit } from '../kit/outfit.ts'
import { BLOOM_OUTFITS } from './bloom.ts'
import { EMBER_OUTFITS } from './ember.ts'
import { OUTFITS_A } from './new-a.ts'
import { OUTFITS_B } from './new-b.ts'
import { OUTFITS_C } from './new-c.ts'
import { TIDE_OUTFITS } from './tide.ts'

export const OUTFITS: Outfit[] = [...TIDE_OUTFITS, ...EMBER_OUTFITS, ...BLOOM_OUTFITS, ...OUTFITS_A, ...OUTFITS_B, ...OUTFITS_C]
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
