import type { Role, Tier } from '@hollowtide/contracts';
import { ENCOUNTER_WEIGHTS } from '../src/content/capture.js';
import { perksOf } from '../src/content/perks.js';
import { SPECIES, SPECIES_BY_TIER, WILD_SPECIES, type Species } from '../src/content/species.js';
import { pick, roll, type RngHolder } from '../src/engine/rng.js';
import { unitSetup } from '../src/engine/setup.js';
import { creatureStats, powerRating } from '../src/engine/stats.js';
import type { UnitSetup } from '../src/engine/types.js';

export const FULL_CREW: Role[] = ['Tanker', 'Combat', 'Support'];
export const member = (s: Species, level: number, star = 1, rank = 1): UnitSetup => unitSetup(s, level, creatureStats(s, level, star, 'even'), rank, { creatureId: String(s.id), perks: perksOf(star) });
export const strongest = (role: Role, howMany: number) => SPECIES.filter((s) => s.role === role)
  .sort((a, b) => powerRating(creatureStats(b, 30, 1, 'even')) - powerRating(creatureStats(a, 30, 1, 'even'))).slice(0, howMany);
// Teams as real players grow them
export const GROWTH = [[8, 1, 1], [20, 2, 2], [35, 3, 3], [60, 5, 5]] as const;
export const grownCrew = (rng: RngHolder, howMany: number, [level, star, rank]: readonly [number, number, number]) =>
  FULL_CREW.map((role) => ({ ...member(pick(rng, strongest(role, howMany)), level, star, rank), star }));

// What bots have by then, a little lower
export interface Grown { catches: number; star: number; rank: number }
export const GROWN: Record<string, Grown> = {
  drybell: { catches: 8, star: 1, rank: 1 }, lanternmire: { catches: 20, star: 2, rank: 2 }, kiln: { catches: 26, star: 3, rank: 2 },
  vane: { catches: 32, star: 3, rank: 3 }, stillwater: { catches: 38, star: 4, rank: 4 },
};
// Best three of the catches
export function likelyTeam(rng: RngHolder, level: number, { catches, star, rank }: Grown): UnitSetup[] {
  const total = Object.values(ENCOUNTER_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
  const caught = new Set<Species>();
  while (caught.size < catches) {
    let left = roll(rng) * total;
    const tier = ([1, 2, 3, 4, 5, 6, 7, 8] as Tier[]).find((t) => (left -= ENCOUNTER_WEIGHTS[t]) < 0) ?? 1;
    caught.add(pick(rng, SPECIES_BY_TIER.get(tier)!));
  }
  return [...caught].map((s) => member(s, level, star, rank)).sort((a, b) => powerRating(b.stats) - powerRating(a.stats)).slice(0, 3);
}

// What somebody brings into the deep who has just got that far
const brings = (level: number): { star: number; rank: number; tiers: [number, number] } => ({
  star: Math.min(4, Math.ceil(level / 15)), rank: level < 15 ? 1 : level < 35 ? 2 : 3, tiers: level < 15 ? [2, 5] : level < 35 ? [3, 6] : [4, 7],
});
export function divers(rng: RngHolder, level: number): UnitSetup[] {
  const { star, rank, tiers: [low, high] } = brings(level);
  return FULL_CREW.map((role) => member(pick(rng, WILD_SPECIES.filter((species) => species.role === role && species.tier >= low && species.tier <= high)), level, star, rank));
}
