import { and, count, desc, eq, getTableColumns, isNull, notInArray, sql } from 'drizzle-orm';
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core';
import type { BackupLine, ConfirmedDeed } from '@hollowtide/contracts/admin';
import { WELCOME } from '../../content/economy.js';
import type { Db, Tx } from '../../db/client.js';
import {
  balances, battles, counters, creatures, duelInvites, encounters, expeditions, families, goalClaims, islandProgress, ledger, lineups, playerBackups, players, shifts, sleeperProgress, towerRecords, towerRuns, trails,
  type PlayerRow,
} from '../../db/schema.js';
import { grantReward } from '../../economy/ledger.js';
import { notFound, rejected } from '../../http/errors.js';
import { act, changed, requireConfirmed, type Office } from './act.js';
import type { Acting } from './audit.js';
import { whereabouts } from './whereabouts.js';

// In an order that satisfies the links between them
export const PROGRESS = [
  balances, ledger, creatures, encounters, trails, families, lineups, shifts, expeditions, islandProgress, sleeperProgress, towerRuns, towerRecords, counters, goalClaims, battles,
] as const;
// What stays the same person after a reset
export const IDENTITY = ['id', 'username', 'passwordHash', 'status', 'statusUntil', 'statusNote', 'sessionEpoch', 'codesSaved', 'lastLoginAt', 'lastSeenAt', 'createdAt'] as const satisfies (keyof PlayerRow)[];
const KEPT_BACKUPS = 10;

const nameOf = (table: PgTable) => getTableConfig(table).name;
const progressColumns = () => Object.entries(getTableColumns(players)).filter(([key]) => !(IDENTITY as readonly string[]).includes(key)).map(([, column]) => column.name);
const names = (columns: string[]) => sql.join(columns.map((column) => sql.identifier(column)), sql`, `);
type Rows = Record<string, unknown>[];

async function copyOf(tx: Tx, playerId: string): Promise<Record<string, Rows>> {
  const data: Record<string, Rows> = {};
  for (const table of PROGRESS) {
    const { rows } = await tx.execute<{ rows: Rows }>(sql`select coalesce(json_agg(t), '[]') as rows from ${table} t where t.player_id = ${playerId}`);
    data[nameOf(table)] = rows[0]!.rows;
  }
  const { rows } = await tx.execute<{ rows: Rows }>(sql`select json_agg(t) as rows from (select ${names(progressColumns())} from ${players} where id = ${playerId}) t`);
  data.players = rows[0]!.rows;
  return data;
}

// Answers how many Familiars are in it
async function keepCopy(tx: Tx, player: PlayerRow, adminName: string, reason: string): Promise<number> {
  const [owned] = await tx.select({ value: count() }).from(creatures).where(and(eq(creatures.playerId, player.id), isNull(creatures.exiledAt)));
  await tx.insert(playerBackups).values({ playerId: player.id, adminName, reason, level: player.trainerLevel, familiars: owned!.value, data: await copyOf(tx, player.id) });
  const newest = tx.select({ id: playerBackups.id }).from(playerBackups).where(eq(playerBackups.playerId, player.id)).orderBy(desc(playerBackups.createdAt)).limit(KEPT_BACKUPS);
  await tx.delete(playerBackups).where(and(eq(playerBackups.playerId, player.id), notInArray(playerBackups.id, newest)));
  return owned!.value;
}
const difference = (player: PlayerRow, familiars: number, after: { level: number; familiars: number }) => changed([['Level', player.trainerLevel, after.level], ['Familiars', familiars, after.familiars]]);

async function wipe(tx: Tx, playerId: string) {
  for (const table of [...PROGRESS].reverse()) await tx.delete(table).where(eq(table.playerId, playerId));
  await tx.delete(duelInvites).where(eq(duelInvites.hostId, playerId));
  const defaults = progressColumns().map((column) => sql`${sql.identifier(column)} = default`);
  await tx.execute(sql`update ${players} set ${sql.join(defaults, sql`, `)} where id = ${playerId}`);
}

// Columns that came later keep their defaults
async function putBack(tx: Tx, playerId: string, data: Record<string, Rows>) {
  for (const table of PROGRESS) {
    const rows = data[nameOf(table)] ?? [];
    if (!rows.length) continue;
    const known = new Set(Object.values(getTableColumns(table)).map((column) => column.name));
    const columns = Object.keys(rows[0]!).filter((column) => known.has(column));
    await tx.execute(sql`insert into ${table} (${names(columns)}) select ${names(columns)} from json_populate_recordset(null::${table}, ${JSON.stringify(rows)}::json)`);
  }
  const [own] = data.players ?? [];
  const columns = progressColumns().filter((column) => own && column in own);
  if (!columns.length) return;
  const values = columns.map((column) => sql`${sql.identifier(column)} = old.${sql.identifier(column)}`);
  await tx.execute(sql`update ${players} set ${sql.join(values, sql`, `)} from json_populate_record(null::${players}, ${JSON.stringify(own)}::json) old where ${players.id} = ${playerId}`);
}

async function requireFree(tx: Tx, playerId: string) {
  if ((await whereabouts(tx, playerId)).duel) throw rejected('busy', 'The player is in a duel. Wait until it is over');
}

export const resetPlayer = (office: Office, admin: Acting, playerId: string, body: ConfirmedDeed) => act(office, admin, playerId, body, 'reset', async (tx, player) => {
  requireConfirmed(player, body.confirm);
  await requireFree(tx, playerId);
  const familiars = await keepCopy(tx, player, admin.name, body.reason);
  await wipe(tx, playerId);
  await grantReward(tx, playerId, WELCOME, 'welcome', 'welcome');
  return { summary: `Reset all progress of ${player.username}`, changes: difference(player, familiars, { level: 1, familiars: 0 }), next: 'reload' };
});

export const restorePlayer = (office: Office, admin: Acting, playerId: string, backupId: string, body: ConfirmedDeed) => act(office, admin, playerId, body, 'restore', async (tx, player) => {
  requireConfirmed(player, body.confirm);
  await requireFree(tx, playerId);
  const [backup] = await tx.select().from(playerBackups).where(and(eq(playerBackups.id, backupId), eq(playerBackups.playerId, playerId)));
  if (!backup) throw notFound('There is no such backup');
  const familiars = await keepCopy(tx, player, admin.name, `Before going back: ${body.reason}`);
  await wipe(tx, playerId);
  await putBack(tx, playerId, backup.data);
  return {
    summary: `Brought back the progress of ${player.username} from ${backup.createdAt.toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    changes: difference(player, familiars, backup), next: 'reload',
  };
});

export const readBackups = async (db: Db, playerId: string): Promise<BackupLine[]> =>
  (await db.select({ id: playerBackups.id, at: playerBackups.createdAt, admin: playerBackups.adminName, reason: playerBackups.reason, level: playerBackups.level, familiars: playerBackups.familiars })
    .from(playerBackups).where(eq(playerBackups.playerId, playerId)).orderBy(desc(playerBackups.createdAt))).map(({ at, ...line }) => ({ ...line, at: at.toISOString() }));
