import { eq } from 'drizzle-orm';
import type { Charm } from '@hollowtide/contracts';
import { favouredOn, LURES } from '../../content/capture.js';
import { passingAt, placeNamed } from '../../content/places.js';
import type { Tx } from '../../db/client.js';
import { encounters, players, type EncounterRow, type PlayerRow } from '../../db/schema.js';
import { spend } from '../../economy/ledger.js';
import { rejected } from '../../http/errors.js';
import { count, seenKey } from '../journal/counters.js';
import { loadSnapshot, type Snapshot } from '../journal/snapshot.js';
import { rollEncounter, type Random, type Search } from './odds.js';
import { leadingTo, trailsOf, type Trail } from './trails.js';

export const searchFrom = ({ place, lens, drawsSinceRare }: Pick<PlayerRow, 'place' | 'lens' | 'drawsSinceRare'>, { facts, day, week }: Snapshot, trails: Trail[]): Search => ({
  place, drawsSinceRare, kinds: facts.kin.length, befriended: new Set(facts.kin.map(({ id }) => id)), favoured: favouredOn(day.index),
  passing: passingAt(place, week.index), lens: placeNamed(place).habit.id === 'lens' ? lens : null, trails: leadingTo(place, trails),
});

export async function search(tx: Tx, random: Random, player: PlayerRow, lure?: Charm): Promise<EncounterRow> {
  const { id: playerId, place } = player;
  const price = lure ? LURES.find(({ charm }) => charm === lure) : { charm: 'draw' as const, cost: 1 };
  if (!price) throw rejected('no_lure', 'Nobody comes for that');
  const { species, other, trail, favoured, grownLevel, drawsSinceRare } = rollEncounter(random, { ...searchFrom(player, await loadSnapshot(tx, playerId), await trailsOf(tx, playerId)), lure });
  // Neither side says who was found first
  const shadows = other && (random() < 0.5 ? [species.id, other.id] : [other.id, species.id]);
  const [created] = await tx.insert(encounters).values({ playerId, place, speciesId: species.id, trail, favoured, grownLevel, shadows }).returning();
  await spend(tx, playerId, price.charm, price.cost, 'draw', `draw:${created!.id}`);
  // A shadow is met once it is called
  await count(tx, playerId, { draws: 1, ...(!shadows && { [seenKey(species.id)]: 1 }) });
  await tx.update(players).set({ drawsSinceRare }).where(eq(players.id, playerId));
  return created!;
}
