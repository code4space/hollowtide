import { and, eq, inArray, sql, type GetColumnData, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Feature, Origin, PlaceId, PracticeId, SleeperId } from '@hollowtide/contracts';
import type { Standing } from '../../content/almanac.js';
import { rankOf } from '../../content/affinity.js';
import { LANDMARKS } from '../../content/cove.js';
import type { Facts } from '../../content/goals.js';
import { findIsland, ISLANDS } from '../../content/islands.js';
import { masteryRank } from '../../content/mastery.js';
import { ROSTER } from '../../content/roster.js';
import { getSpecies, SPECIES, type Species } from '../../content/species.js';
import type { Db, Tx } from '../../db/client.js';
import { counters, creatures, encounters, families, goalClaims, islandProgress, players, sleeperProgress } from '../../db/schema.js';
import { unauthorized } from '../../http/errors.js';
import { dayOf, weekOf, type Period } from './calendar.js';
import { careKey, findKey, kinKey, knowledgeKey, landmarkKey, seenKey, winsKey } from './counters.js';
import { knowledgeOf } from './knowledge.js';

export interface Snapshot {
  journeyStep: number; standingWith: (species: Species) => Standing; now: Date; day: Period; week: Period; titleId: string | null; facts: Facts; counts: Map<string, number>; claimed: Set<string>;
}
export const inPeriod = (id: string, period: string) => `${id}@${period}`;

// Everything in one round trip
export async function loadSnapshot(db: Db | Tx, playerId: string, now = new Date()): Promise<Snapshot> {
  const [day, week] = [dayOf(now), weekOf(now)];
  const periods = ['', day.id, week.id];
  const [player] = await db.select({
    titleId: players.titleId, towerBest: players.towerBest, journeyStep: players.journeyStep, practised: players.practised, granted: players.granted, wins: players.wins,
    visited: sql<PlaceId[]>`array(select distinct ${encounters.place} from ${encounters} where ${encounters.playerId} = ${playerId})`,
    families: rowsOf(families, { echoes: families.echoes, earned: families.earned }, eq(families.playerId, playerId)),
    counts: rowsOf(counters, { key: counters.key, period: counters.period, value: counters.value }, and(eq(counters.playerId, playerId), inArray(counters.period, periods))),
    claims: rowsOf(goalClaims, { goalId: goalClaims.goalId, period: goalClaims.period }, and(eq(goalClaims.playerId, playerId), inArray(goalClaims.period, periods))),
    islands: rowsOf(islandProgress, { id: islandProgress.islandId, cleared: islandProgress.cleared, completed: islandProgress.completed }, eq(islandProgress.playerId, playerId)),
    sleepers: rowsOf(sleeperProgress, { id: sleeperProgress.sleeperId, depth: sleeperProgress.depth, feats: sleeperProgress.feats }, eq(sleeperProgress.playerId, playerId)),
    creatures: rowsOf(
      creatures, { speciesId: creatures.speciesId, level: creatures.level, star: creatures.star, signatureRank: creatures.signatureSkillRank, affinity: creatures.affinity, exiledAt: creatures.exiledAt, origin: creatures.origin },
      eq(creatures.playerId, playerId),
    ),
  }).from(players).where(eq(players.id, playerId));
  if (!player) throw unauthorized();
  const counts = new Map(player.counts.map(({ key, period, value }) => [inPeriod(key, period), value]));
  const lifetime = (key: string) => counts.get(inPeriod(key, '')) ?? 0;
  const standingWith = standingsFrom(player.creatures, lifetime);
  return {
    now, day, week, journeyStep: player.journeyStep, titleId: player.titleId, counts, standingWith, facts: factsFrom(player, standingWith, lifetime),
    claimed: new Set(player.claims.map(({ goalId, period }) => inPeriod(goalId, period))),
  };
}

function rowsOf<C extends Record<string, PgColumn>>(table: PgTable, columns: C, where: SQL | undefined) {
  const fields = Object.entries(columns).flatMap(([name, column]) => [sql`${name}::text`, column]);
  return sql<{ [K in keyof C]: GetColumnData<C[K]> }[]>`(select coalesce(json_agg(json_build_object(${sql.join(fields, sql`, `)})), '[]') from ${table} where ${where})`;
}

interface Records {
  granted: Feature[]; wins: number; visited: PlaceId[]; families: { echoes: number; earned: number }[]; towerBest: number; practised: PracticeId[];
  sleepers: { id: SleeperId; depth: number; feats: string[] }[];
  islands: { id: string; cleared: string[]; completed: boolean }[];
  creatures: { speciesId: number; level: number; star: number; signatureRank: number; affinity: number; exiledAt: unknown; origin: Origin | null }[];
}
type Lifetime = (key: string) => number;
const highest = (values: number[]) => Math.max(0, ...values);

// Exiled friends still count as known
function standingsFrom(creatures: Records['creatures'], lifetime: Lifetime) {
  return ({ id }: Species): Standing => {
    const own = creatures.filter(({ speciesId }) => speciesId === id);
    const befriended = Number(own.length > 0 || lifetime(kinKey(id)) > 0);
    return {
      befriended, met: Number(befriended > 0 || lifetime(seenKey(id)) > 0), wins: lifetime(winsKey(id)),
      level: highest(own.map(({ level }) => level)), star: highest(own.map(({ star }) => star)),
    };
  };
}

// Before anybody came grown, every later form was raised
const isRaised = ({ speciesId, origin }: Records['creatures'][number]) => {
  const { evolvesFrom, evolvesTo } = getSpecies(speciesId);
  return origin !== 'grown' && evolvesFrom !== null && !evolvesTo.length;
};
function factsFrom({ granted, wins, visited, families, towerBest, practised, sleepers, islands, creatures }: Records, standingWith: Snapshot['standingWith'], lifetime: Lifetime): Facts {
  const owned = creatures.filter(({ exiledAt }) => exiledAt === null);
  const ownedSpecies = new Set(owned.map(({ speciesId }) => speciesId));
  const clearedOn = (islandId: string) => {
    const cleared = islands.find(({ id }) => id === islandId)?.cleared ?? [];
    return findIsland(islandId)?.nodes.filter(({ id }) => cleared.includes(id)) ?? [];
  };
  return {
    granted, towerBest, visited: (place) => visited.includes(place),
    raised: Math.max(lifetime('raised'), creatures.filter(isRaised).length), mastery: families.reduce((sum, marks) => sum + masteryRank(marks), 0),
    // Wins are older than the counters
    tally: (counter) => (counter === 'battlesWon' ? Math.max(wins, lifetime(counter)) : lifetime(counter)), cared: (act) => lifetime(careKey(act)), found: (id) => lifetime(findKey(id)) > 0,
    landmarks: Object.keys(LANDMARKS).filter((id) => lifetime(landmarkKey(id)) > 0),
    bonds: (rank) => creatures.filter(({ affinity }) => rankOf(affinity) >= rank).length,
    // Old saves have creatures without a counter
    kin: SPECIES.filter((species) => standingWith(species).befriended),
    owned: SPECIES.filter(({ id }) => ownedSpecies.has(id)),
    winners: SPECIES.filter((species) => standingWith(species).wins > 0),
    met: new Set(ROSTER.filter((species) => standingWith(species).met).map(({ id }) => id)),
    knowledge: (species) => knowledgeOf(species, standingWith(species), lifetime(knowledgeKey(species.id))),
    topLevel: highest(owned.map(({ level }) => level)),
    topStar: highest(owned.map(({ star }) => star)),
    topSignature: highest(owned.map(({ signatureRank }) => signatureRank)),
    secrets: ISLANDS.flatMap(({ id }) => clearedOn(id)).filter(({ hidden }) => hidden).length,
    places: (islandId) => clearedOn(islandId).length,
    camps: (islandId) => clearedOn(islandId).filter(({ kind }) => kind === 'camp').length,
    finished: (islandId) => islands.some(({ id, completed }) => id === islandId && completed),
    practised: (lesson) => practised.includes(lesson),
    depth: (sleeper) => sleepers.find(({ id }) => id === sleeper)?.depth ?? 0,
    feats: sleepers.flatMap(({ feats }) => feats),
  };
}
