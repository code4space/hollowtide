import type { Outfit } from '../kit/outfit.ts'
import { OUTFITS_GALE } from './gale.ts'
import { OUTFITS_A } from './new-a.ts'
import { OUTFITS_B } from './new-b.ts'
import { OUTFITS_STONE } from './stone.ts'

export const OUTFITS: Outfit[] = [...OUTFITS_A, ...OUTFITS_B, ...OUTFITS_GALE, ...OUTFITS_STONE]
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
