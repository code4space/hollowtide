import type { Outfit } from '../kit/outfit.ts'
import { OUTFITS_C } from './new-c.ts'

export const OUTFITS: Outfit[] = [...OUTFITS_C]
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
