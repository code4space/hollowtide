import { inArray } from 'drizzle-orm';
import type { CreatureView, StarUpView } from '@hollowtide/contracts';
import { starUpCost } from '../../content/economy.js';
import { masteryRank } from '../../content/mastery.js';
import { perksOf, STAR_RUNGS } from '../../content/perks.js';
import { getSpecies, youngest, type Species } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { creatures, type CreatureRow } from '../../db/schema.js';
import { creatureStats, levelCap, MAX_STAR } from '../../engine/stats.js';
import type { UnitSetup } from '../../engine/types.js';
import { loadMarks } from './mastery.js';

export const starRungsOf = (star: number): CreatureView['starRungs'] => STAR_RUNGS.map((rung) => ({ ...rung, reached: star >= rung.star }));
export function starUpOf({ star, level, temperament }: CreatureRow, species: Species): StarUpView | null {
  if (star >= MAX_STAR) return null;
  const at = (stars: number) => creatureStats(species, level, stars, temperament);
  const opened = STAR_RUNGS.find((rung) => rung.star === star + 1);
  return {
    star: star + 1, shards: starUpCost(star), levelCap: { from: levelCap(star), to: levelCap(star + 1) }, stats: { from: at(star), to: at(star + 1) },
    opens: opened ? { name: opened.name, text: opened.text } : null,
  };
}

// What stars and mastery bring to a fight. Duels never ask for it
export async function withPerks(tx: Db | Tx, playerId: string, team: UnitSetup[]): Promise<UnitSetup[]> {
  const ids = team.flatMap(({ creatureId }) => creatureId ?? []);
  if (!ids.length) return team;
  const [rows, marks] = [await tx.select({ id: creatures.id, star: creatures.star }).from(creatures).where(inArray(creatures.id, ids)), await loadMarks(tx, playerId)];
  const stars = new Map(rows.map(({ id, star }) => [id, star]));
  return team.map((setup) => {
    const perks = perksOf(stars.get(setup.creatureId ?? '') ?? 1, masteryRank(marks(youngest(getSpecies(setup.speciesId)).id)));
    return Object.keys(perks).length ? { ...setup, perks } : setup;
  });
}
