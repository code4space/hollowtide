import { and, eq, inArray, sql, type GetColumnData, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Bond } from '../../content/almanac.js';
import type { Facts } from '../../content/goals.js';
import { findIsland, ISLANDS } from '../../content/islands.js';
import { ROSTER } from '../../content/roster.js';
import { SPECIES, type Species } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { counters, creatures, goalClaims, islandProgress, players } from '../../db/schema.js';
import { unauthorized } from '../../http/errors.js';
import { dayOf, weekOf, type Period } from './calendar.js';
import { bondKey, kinKey, seenKey, winsKey } from './counters.js';
import { familiarityOf } from './familiarity.js';

export interface Snapshot { bondWith: (species: Species) => Bond; now: Date; day: Period; week: Period; titleId: string | null; facts: Facts; counts: Map<string, number>; claimed: Set<string> }
export const inPeriod = (id: string, period: string) => `${id}@${period}`;

// Everything in one round trip
export async function loadSnapshot(db: Db | Tx, playerId: string, now = new Date()): Promise<Snapshot> {
  const [day, week] = [dayOf(now), weekOf(now)];
  const periods = ['', day.id, week.id];
  const [player] = await db.select({
    titleId: players.titleId, towerBest: players.towerBest,
    counts: rowsOf(counters, { key: counters.key, period: counters.period, value: counters.value }, and(eq(counters.playerId, playerId), inArray(counters.period, periods))),
    claims: rowsOf(goalClaims, { goalId: goalClaims.goalId, period: goalClaims.period }, and(eq(goalClaims.playerId, playerId), inArray(goalClaims.period, periods))),
    islands: rowsOf(islandProgress, { id: islandProgress.islandId, cleared: islandProgress.cleared, completed: islandProgress.completed }, eq(islandProgress.playerId, playerId)),
    creatures: rowsOf(
      creatures, { speciesId: creatures.speciesId, level: creatures.level, star: creatures.star, signatureRank: creatures.signatureSkillRank, exiledAt: creatures.exiledAt },
      eq(creatures.playerId, playerId),
    ),
  }).from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  const counts = new Map(player.counts.map(({ key, period, value }) => [inPeriod(key, period), value]));
  const lifetime = (key: string) => counts.get(inPeriod(key, '')) ?? 0;
  const bondWith = bondsFrom(player.creatures, lifetime);
  return {
    now, day, week, titleId: player.titleId, counts, bondWith, facts: factsFrom(player, bondWith, lifetime),
    claimed: new Set(player.claims.map(({ goalId, period }) => inPeriod(goalId, period))),
  };
}

function rowsOf<C extends Record<string, PgColumn>>(table: PgTable, columns: C, where: SQL | undefined) {
  const fields = Object.entries(columns).flatMap(([name, column]) => [sql`${name}::text`, column]);
  return sql<{ [K in keyof C]: GetColumnData<C[K]> }[]>`(select coalesce(json_agg(json_build_object(${sql.join(fields, sql`, `)})), '[]') from ${table} where ${where})`;
}

interface Records {
  towerBest: number;
  islands: { id: string; cleared: string[]; completed: boolean }[];
  creatures: { speciesId: number; level: number; star: number; signatureRank: number; exiledAt: unknown }[];
}
type Lifetime = (key: string) => number;
const highest = (values: number[]) => Math.max(0, ...values);

// Exiled friends still count as known
function bondsFrom(creatures: Records['creatures'], lifetime: Lifetime) {
  return ({ id }: Species): Bond => {
    const own = creatures.filter(({ speciesId }) => speciesId === id);
    const befriended = Number(own.length > 0 || lifetime(kinKey(id)) > 0);
    return {
      befriended, met: Number(befriended > 0 || lifetime(seenKey(id)) > 0), wins: lifetime(winsKey(id)),
      level: highest(own.map(({ level }) => level)), star: highest(own.map(({ star }) => star)),
    };
  };
}

function factsFrom({ towerBest, islands, creatures }: Records, bondWith: Snapshot['bondWith'], lifetime: Lifetime): Facts {
  const owned = creatures.filter(({ exiledAt }) => exiledAt === null);
  const ownedSpecies = new Set(owned.map(({ speciesId }) => speciesId));
  const clearedOn = (islandId: string) => {
    const cleared = islands.find(({ id }) => id === islandId)?.cleared ?? [];
    return findIsland(islandId)?.nodes.filter(({ id }) => cleared.includes(id)) ?? [];
  };
  return {
    towerBest,
    // Old saves have creatures without a counter
    kin: SPECIES.filter((species) => bondWith(species).befriended),
    owned: SPECIES.filter(({ id }) => ownedSpecies.has(id)),
    met: new Set(ROSTER.filter((species) => bondWith(species).met).map(({ id }) => id)),
    familiarity: (species) => familiarityOf(species, bondWith(species), lifetime(bondKey(species.id))),
    topLevel: highest(owned.map(({ level }) => level)),
    topStar: highest(owned.map(({ star }) => star)),
    topSignature: highest(owned.map(({ signatureRank }) => signatureRank)),
    secrets: ISLANDS.flatMap(({ id }) => clearedOn(id)).filter(({ hidden }) => hidden).length,
    places: (islandId) => clearedOn(islandId).length,
    camps: (islandId) => clearedOn(islandId).filter(({ kind }) => kind === 'camp').length,
    finished: (islandId) => islands.some(({ id, completed }) => id === islandId && completed),
  };
}
