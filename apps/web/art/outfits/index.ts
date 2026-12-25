import type { Outfit } from '../kit/outfit.ts'
import { OUTFITS_A } from './new-a.ts'
import { TIDE_OUTFITS } from './tide.ts'

export const OUTFITS: Outfit[] = [...OUTFITS_A, ...TIDE_OUTFITS]
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
