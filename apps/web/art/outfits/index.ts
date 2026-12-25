import type { Outfit } from '../kit/outfit.ts'

export const OUTFITS: Outfit[] = []
export const outfitOf = (id: string) => OUTFITS.find(({ ids }) => ids.includes(id))
