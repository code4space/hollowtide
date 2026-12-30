import { and, asc, count, desc, eq, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { getSpecies, spriteOf } from '../../content/species.js';
import { titleName } from '../../content/titles.js';
import type { LeaderboardEntry, LeaderboardView } from '@hollowtide/contracts';
import type { Db, Tx } from '../../db/client.js';
import { players, towerRecords } from '../../db/schema.js';
import { flagNamed } from '../deep/progress.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { thisSeason } from './run.js';

const BOARD_SIZE = 50;

type TowerRecord = Omit<typeof towerRecords.$inferSelect, 'reachedAt'>;
// Higher first, then fewer rounds, then earlier
export async function keepBest(tx: Tx, record: TowerRecord) {
  const { floor, rounds } = towerRecords;
  await tx.insert(towerRecords).values(record).onConflictDoUpdate({
    target: [towerRecords.playerId, towerRecords.season],
    set: { floor: record.floor, rounds: record.rounds, speciesId: record.speciesId, reachedAt: new Date() },
    setWhere: sql`${floor} < ${record.floor} or (${floor} = ${record.floor} and ${rounds} > ${record.rounds})`,
  });
}

export async function seasonBest(db: Db | Tx, playerId: string, season: string): Promise<number> {
  const [record] = await db.select({ floor: towerRecords.floor }).from(towerRecords).where(and(eq(towerRecords.playerId, playerId), eq(towerRecords.season, season)));
  return record?.floor ?? 0;
}

async function ranked(db: Db | Tx, wanted: SQL | undefined) {
  const { playerId, floor, rounds, reachedAt, speciesId } = towerRecords;
  return db.select({ owner: playerId, floor, rounds, speciesId, username: players.username, titleId: players.titleId, flag: players.flag })
    .from(towerRecords).innerJoin(players, eq(players.id, playerId)).where(wanted)
    .orderBy(desc(floor), asc(rounds), asc(reachedAt), asc(playerId)).limit(BOARD_SIZE);
}

// Compared in the database: dates lose precision here
async function rankOf(db: Db | Tx, playerId: string, season: string): Promise<number> {
  const mine = alias(towerRecords, 'mine');
  const ahead = sql`(-${towerRecords.floor}, ${towerRecords.rounds}, ${towerRecords.reachedAt}, ${towerRecords.playerId}) < (-${mine.floor}, ${mine.rounds}, ${mine.reachedAt}, ${mine.playerId})`;
  const [better] = await db.select({ players: count() }).from(towerRecords)
    .innerJoin(mine, and(eq(mine.season, season), eq(mine.playerId, playerId))).where(and(eq(towerRecords.season, season), ahead));
  return better!.players + 1;
}

export async function leaderboard(db: Db | Tx, playerId: string): Promise<LeaderboardView> {
  const { met } = (await loadSnapshot(db, playerId)).facts;
  const season = thisSeason();
  const inSeason = eq(towerRecords.season, season.id);
  const entryOf = (row: Awaited<ReturnType<typeof ranked>>[number], rank: number): LeaderboardEntry => ({
    rank, username: row.username, title: titleName(row.titleId), flag: flagNamed(row.flag), floor: row.floor, rounds: row.rounds, you: row.owner === playerId,
    sprite: row.owner === playerId || met.has(row.speciesId) ? spriteOf(getSpecies(row.speciesId)) : null,
  });
  const entries = (await ranked(db, inSeason)).map((row, index) => entryOf(row, index + 1));
  const listed = entries.find(({ you }) => you);
  if (listed) return { season, entries, you: listed };
  const [own] = await ranked(db, and(inSeason, eq(towerRecords.playerId, playerId)));
  return { season, entries, you: own ? entryOf(own, await rankOf(db, playerId, season.id)) : null };
}
