import type { Outfit } from '../kit/outfit.ts'
import { OUTFITS_A } from './new-a.ts'
import { OUTFITS_B } from './new-b.ts'

export const OUTFITS: Outfit[] = [...OUTFITS_A, ...OUTFITS_B]
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
