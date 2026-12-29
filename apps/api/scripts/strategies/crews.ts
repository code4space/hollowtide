import type { Tier } from '@hollowtide/contracts';
import { ENCOUNTER_WEIGHTS } from '../../src/content/capture.js';
import { SPECIES, SPECIES_BY_TIER, WILD_SPECIES, type Species } from '../../src/content/species.js';
import { TEMPERAMENT_IDS } from '../../src/content/temperaments.js';
import type { CreatureRow } from '../../src/db/schema.js';
import { pick, roll, type RngHolder } from '../../src/engine/rng.js';

interface Stage { name: string; kinds: number; level: number; star: number; rank: number; grown: number }
// What people have after some days, some weeks and some months
export const STAGES: Stage[] = [
  { name: 'early', kinds: 12, level: 10, star: 1, rank: 1, grown: 0 },
  { name: 'middle', kinds: 30, level: 28, star: 2, rank: 2, grown: 0.25 },
  { name: 'late', kinds: 80, level: 52, star: 3, rank: 4, grown: 0.5 },
];
const GROWN_TOGETHER = 9;

function caught(rng: RngHolder): Species {
  const total = Object.values(ENCOUNTER_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
  let left = roll(rng) * total;
  const tier = ([1, 2, 3, 4, 5, 6, 7, 8] as Tier[]).find((each) => (left -= ENCOUNTER_WEIGHTS[each]) < 0) ?? 1;
  return pick(rng, SPECIES_BY_TIER.get(tier) ?? WILD_SPECIES);
}
const evolved = (rng: RngHolder, species: Species, chance: number): Species => {
  const next = species.evolvesTo.map((id) => SPECIES.find((each) => each.id === id)).filter((each) => each !== undefined);
  return next.length && roll(rng) < chance ? evolved(rng, pick(rng, next), chance) : species;
};

export function crewOf({ kinds, level, star, rank, grown }: Stage, seed: number): CreatureRow[] {
  const rng = { rng: seed * 7919 + kinds };
  const chosen = new Set<Species>();
  while (chosen.size < kinds) chosen.add(evolved(rng, caught(rng), grown));
  return [...chosen].map((species, i): CreatureRow => {
    // A few fight all the time, the rest stays behind
    const often = i < GROWN_TOGETHER || roll(rng) < 0.2;
    const near = (top: number) => Math.max(1, often ? top - Math.floor(roll(rng) * 2) : Math.ceil(top * (0.4 + roll(rng) * 0.5)));
    return {
      id: `${seed}-${species.id}`, playerId: 'sim', speciesId: species.id, level: near(level), exp: 0, star: near(star + 1), temperament: pick(rng, TEMPERAMENT_IDS),
      roleSkillRank: Math.min(5, near(rank)), elementSkillRank: Math.min(5, near(rank)), signatureSkillRank: Math.min(5, near(rank)), affinity: 0, memories: {}, care: {}, trials: {}, caughtAt: new Date(0), exiledAt: null,
    } as unknown as CreatureRow;
  });
}
