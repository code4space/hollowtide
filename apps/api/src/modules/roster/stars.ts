import type { CreatureView, StarUpView } from '@hollowtide/contracts';
import { starUpCost } from '../../content/economy.js';
import type { Species } from '../../content/species.js';
import type { CreatureRow } from '../../db/schema.js';
import { creatureStats, levelCap, MAX_STAR } from '../../engine/stats.js';

export const starRungsOf = (_star: number): CreatureView['starRungs'] => [];
export function starUpOf({ star, level, temperament }: CreatureRow, species: Species): StarUpView | null {
  if (star >= MAX_STAR) return null;
  const at = (stars: number) => creatureStats(species, level, stars, temperament);
  return { star: star + 1, shards: starUpCost(star), levelCap: { from: levelCap(star), to: levelCap(star + 1) }, stats: { from: at(star), to: at(star + 1) }, opens: null };
}
