// Luck fixes every roll, for guided fights
export interface RngHolder { rng: number; luck?: number }

// Seedable mulberry32 generator
export function roll(holder: RngHolder): number {
  if (holder.luck !== undefined) return holder.luck;
  holder.rng = (holder.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(holder.rng ^ (holder.rng >>> 15), 1 | holder.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const chance = (holder: RngHolder, probability: number) => roll(holder) < probability;
export const between = (holder: RngHolder, min: number, max: number) => min + roll(holder) * (max - min);
export const pick = <T>(holder: RngHolder, list: readonly T[]): T => list[Math.floor(roll(holder) * list.length)]!;
