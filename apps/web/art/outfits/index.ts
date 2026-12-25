import type { Outfit } from '../kit/outfit.ts'
import { OUTFITS_A } from './new-a.ts'

export const OUTFITS: Outfit[] = [...OUTFITS_A]
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
