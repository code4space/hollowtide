import { and, count, desc, eq, gt, ilike, inArray, isNotNull, isNull, ne, or, sql, type SQL } from 'drizzle-orm';
import type { Feature, Resource } from '@hollowtide/contracts';
import type { LedgerLine, OverviewView, Paged, PlayerLine, PlayerSheet, PlayersQuery } from '@hollowtide/contracts/admin';
import { trainerExpToNext } from '../../content/economy.js';
import { ISLANDS } from '../../content/islands.js';
import { FEATURE_NAMES, FEATURES, JOURNEY, lockText, openWith } from '../../content/journey.js';
import { SLEEPERS } from '../../content/sleepers.js';
import { getSpecies } from '../../content/species.js';
import { titleName } from '../../content/titles.js';
import type { Db } from '../../db/client.js';
import { balances, creatures, islandProgress, ledger, lineups, players, recoveryCodes, sessions, type PlayerRow } from '../../db/schema.js';
import { readBalances } from '../../economy/ledger.js';
import type { Hub } from '../../live/hub.js';
import { allProgress } from '../adventure/progress.js';
import { isBlocked } from '../auth/access.js';
import { CODES } from '../auth/recovery.js';
import { progressOf } from '../deep/progress.js';
import { stepFrom } from '../guide/progress.js';
import { loadSnapshot } from '../journal/snapshot.js';
import { noPlayer } from './act.js';
import { latest, likely, paged } from './audit.js';
import { familiarLine } from './familiars.js';
import { whereabouts } from './whereabouts.js';

const DAY = 86_400_000;
const JOINED_DAYS = 14;
const NEWEST = 6;
const RECENT = 8;

// Bare, a selected column loses its table name
const theirs = sql`${players.id}`;
const amountOf = (resource: Resource) => sql<number>`coalesce((select ${balances.amount} from ${balances} where ${balances.playerId} = ${theirs} and ${balances.resource} = ${resource}), 0)`.mapWith(Number);
const familiarsOf = sql<number>`(select count(*) from ${creatures} where ${creatures.playerId} = ${theirs} and ${creatures.exiledAt} is null)`.mapWith(Number);
const columns = {
  id: players.id, username: players.username, status: players.status, statusUntil: players.statusUntil, statusNote: players.statusNote, level: players.trainerLevel, createdAt: players.createdAt, lastSeenAt: players.lastSeenAt,
  familiars: familiarsOf, dust: amountOf('dust'), shards: amountOf('shard'),
  finished: sql<string[]>`array(select ${islandProgress.islandId} from ${islandProgress} where ${islandProgress.playerId} = ${theirs} and ${islandProgress.completed})`,
};
type Row = Pick<PlayerRow, 'id' | 'username' | 'status' | 'statusUntil' | 'statusNote' | 'createdAt' | 'lastSeenAt'> & { level: number; familiars: number; dust: number; shards: number; finished: string[] };

// A suspension that ran out is none
const standing = (row: Pick<PlayerRow, 'status' | 'statusUntil' | 'statusNote'>) => (isBlocked(row) ? row.status : 'active');
const lineOf = (hub: Hub) => ({ finished, statusUntil, statusNote, ...row }: Row): PlayerLine => ({
  ...row, status: standing({ status: row.status, statusUntil, statusNote }), online: hub.isPresent(row.id), createdAt: row.createdAt.toISOString(), lastSeenAt: row.lastSeenAt?.toISOString() ?? null,
  island: ISLANDS.find(({ id }) => !finished.includes(id))?.name ?? null,
});

const blockedNow = and(ne(players.status, 'active'), or(isNull(players.statusUntil), gt(players.statusUntil, sql`now()`)));
const withStatus = (status: PlayersQuery['status'], hub: Hub): SQL | undefined => {
  if (!status) return undefined;
  if (status === 'online') return inArray(players.id, hub.present());
  return status === 'active' ? sql`not coalesce(${blockedNow}, false)` : and(eq(players.status, status), blockedNow);
};
const matching = (search?: string) => {
  if (!search) return undefined;
  return or(ilike(players.username, likely(search)), sql`${players.id}::text like ${`${search.toLowerCase().replace(/[^0-9a-f-]/g, '~')}%`}`);
};
const ORDERS: Record<PlayersQuery['sort'], SQL> = {
  seen: sql`${players.lastSeenAt}`, joined: sql`${players.createdAt}`, level: sql`${players.trainerLevel}`, name: sql`lower(${players.username})`, familiars: familiarsOf,
};

export async function listPlayers(db: Db, hub: Hub, { page, search, status, sort, way }: PlayersQuery): Promise<Paged<PlayerLine>> {
  const where = and(matching(search?.trim()), withStatus(status, hub));
  return paged(page, async () => (await db.select({ value: count() }).from(players).where(where))[0]!.value,
    async (limit, offset) => (await db.select(columns).from(players).where(where)
      .orderBy(way === 'up' ? sql`${ORDERS[sort]} asc nulls last` : sql`${ORDERS[sort]} desc nulls last`, players.id).limit(limit).offset(offset)).map(lineOf(hub)));
}

export async function readOverview(db: Db, hub: Hub): Promise<OverviewView> {
  const since = (days: number) => sql`now() - ${`${days} days`}::interval`;
  const [totals] = await db.select({
    players: count(), today: sql<number>`count(*) filter (where ${players.lastSeenAt} > ${since(1)})`.mapWith(Number), week: sql<number>`count(*) filter (where ${players.lastSeenAt} > ${since(7)})`.mapWith(Number),
    joinedWeek: sql<number>`count(*) filter (where ${players.createdAt} > ${since(7)})`.mapWith(Number), blocked: sql<number>`count(*) filter (where ${blockedNow})`.mapWith(Number),
  }).from(players);
  const [codes] = await db.select({ value: count() }).from(recoveryCodes).where(and(eq(recoveryCodes.kind, 'office'), isNull(recoveryCodes.usedAt), gt(recoveryCodes.expiresAt, new Date())));
  const dayOf = sql<string>`to_char(${players.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;
  const joined = new Map((await db.select({ day: dayOf, value: count() }).from(players).where(sql`${players.createdAt} > ${since(JOINED_DAYS)}`).groupBy(dayOf)).map(({ day, value }) => [day, value]));
  const days = Array.from({ length: JOINED_DAYS }, (_, i) => new Date(Date.now() - (JOINED_DAYS - 1 - i) * DAY).toISOString().slice(0, 10));
  const newest = await db.select(columns).from(players).orderBy(desc(players.createdAt)).limit(NEWEST);
  return {
    ...totals!, online: hub.present().length, openRecoveries: codes!.value, joined: days.map((day) => ({ day, count: joined.get(day) ?? 0 })),
    newest: newest.map(lineOf(hub)), recent: await latest(db, RECENT),
  };
}

export async function readPlayer(db: Db, hub: Hub, playerId: string): Promise<PlayerSheet> {
  const [player] = await db.select().from(players).where(eq(players.id, playerId));
  if (!player) throw noPlayer();
  const [rows, purse, islands, sleepers, saved, snapshot, where] = await Promise.all([
    db.select().from(creatures).where(and(eq(creatures.playerId, playerId), isNull(creatures.exiledAt))), readBalances(db, playerId), allProgress(db, playerId), progressOf(db, playerId),
    db.select().from(lineups).where(eq(lineups.playerId, playerId)).orderBy(lineups.slot), loadSnapshot(db, playerId), whereabouts(db, playerId),
  ]);
  const codes = await db.select().from(recoveryCodes).where(and(eq(recoveryCodes.playerId, playerId), isNull(recoveryCodes.usedAt)));
  const [open] = await db.select({ value: sql<number>`count(distinct ${sessions.family})`.mapWith(Number) }).from(sessions).where(and(eq(sessions.playerId, playerId), gt(sessions.expiresAt, new Date())));
  const step = stepFrom(player.journeyStep, snapshot.facts);
  const features = new Set<Feature>(openWith(step, snapshot.facts));
  const nameOf = (id: string) => { const row = rows.find((each) => each.id === id); return row ? getSpecies(row.speciesId).name : null; };
  const officeCode = codes.find(({ kind, expiresAt }) => kind === 'office' && expiresAt! > new Date());
  const { of: _of, ...busy } = where;
  return {
    id: player.id, username: player.username, status: standing(player), online: hub.isPresent(playerId), statusUntil: player.statusUntil?.toISOString() ?? null, statusNote: player.statusNote,
    createdAt: player.createdAt.toISOString(), lastSeenAt: player.lastSeenAt?.toISOString() ?? null, lastLoginAt: player.lastLoginAt?.toISOString() ?? null, sessions: open!.value,
    level: player.trainerLevel, exp: player.trainerExp, expToNext: trainerExpToNext(player.trainerLevel), balances: purse, familiars: rows.length, kinds: new Set(rows.map(({ speciesId }) => speciesId)).size,
    team: player.loadout.flatMap((id) => rows.find((row) => row.id === id) ?? []).map((row) => familiarLine(row, player.loadout, where)),
    lineups: saved.map(({ slot, name, creatureIds }) => ({ slot, name, team: creatureIds.map((id) => ({ id, name: nameOf(id) })) })),
    record: { wins: player.wins, losses: player.losses }, duels: { rating: player.rating, won: player.duelsWon, lost: player.duelsLost },
    title: titleName(player.titleId), place: player.place, millLevel: player.millLevel, towerBest: player.towerBest,
    guide: { step, of: JOURNEY.length, title: JOURNEY[step]?.title ?? null },
    islands: ISLANDS.map(({ id, name, nodes }) => {
      const { cleared, completed } = islands(id);
      return {
        id, name, cleared: nodes.filter((node) => cleared.includes(node.id)).length, of: nodes.length, finished: completed,
        camps: nodes.filter(({ kind }) => kind === 'camp').map((node) => ({ id: node.id, name: node.name, reached: cleared.includes(node.id) })),
      };
    }),
    sleepers: SLEEPERS.map(({ id, species }) => { const { depth, wins, tries } = sleepers(id); return { id, name: species, depth, wins, tries }; }),
    features: FEATURES.map((id) => ({ id, name: FEATURE_NAMES[id], open: features.has(id), granted: player.granted.includes(id), opensWith: lockText(id) })),
    recovery: { left: codes.filter(({ kind }) => kind === 'own').length, of: CODES, saved: player.codesSaved, officeCodeUntil: officeCode?.expiresAt?.toISOString() ?? null },
    busy,
  };
}

export async function readLedger(db: Db, playerId: string, page: number, resource?: Resource): Promise<Paged<LedgerLine>> {
  const where = and(eq(ledger.playerId, playerId), resource ? eq(ledger.resource, resource) : isNotNull(ledger.resource));
  return paged(page, async () => (await db.select({ value: count() }).from(ledger).where(where))[0]!.value,
    async (limit, offset) => (await db.select().from(ledger).where(where).orderBy(desc(ledger.id)).limit(limit).offset(offset))
      .map(({ id, createdAt, resource: what, delta, source }) => ({ id, at: createdAt.toISOString(), resource: what, delta, source })));
}
