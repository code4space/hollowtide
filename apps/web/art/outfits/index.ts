import type { Outfit } from '../kit/outfit.ts'
import { BLOOM_OUTFITS } from './bloom.ts'
import { EMBER_OUTFITS } from './ember.ts'
import { OUTFITS_A } from './new-a.ts'
import { TIDE_OUTFITS } from './tide.ts'

export const OUTFITS: Outfit[] = [...OUTFITS_A, ...TIDE_OUTFITS, ...EMBER_OUTFITS, ...BLOOM_OUTFITS]
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
