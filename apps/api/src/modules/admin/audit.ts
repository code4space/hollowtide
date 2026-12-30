import { and, count, desc, eq, gte, ilike, lt, type SQL, ne } from 'drizzle-orm';
import type { AdminAction, AuditChange, AuditEntry, AuditQuery, Paged } from '@hollowtide/contracts/admin';
import type { Db, Tx } from '../../db/client.js';
import { auditLog, type AuditRow } from '../../db/schema.js';
import { conflict } from '../../http/errors.js';

export const PAGE_SIZE = 25;
const DAY = 86_400_000;

export interface Acting { id: string; name: string; address: string }
export interface Line {
  admin: Acting | { id: null; name: string; address: string };
  action: AdminAction; summary: string; player?: { id: string; username: string }; changes?: AuditChange[]; reason?: string; requestId?: string;
}

export const entryOf = (row: AuditRow): AuditEntry => ({
  id: row.id, at: row.createdAt.toISOString(), admin: row.adminName, player: row.playerId ? { id: row.playerId, name: row.playerName ?? '' } : null,
  action: row.action, summary: row.summary, changes: row.changes, reason: row.reason, address: row.address,
});

export async function writeLine(tx: Db | Tx, { admin, player, action, summary, changes = [], reason = '', requestId }: Line): Promise<AuditEntry> {
  const [row] = await tx.insert(auditLog).values({
    adminId: admin.id, adminName: admin.name, address: admin.address, playerId: player?.id, playerName: player?.username, action, summary, changes, reason, requestId,
  }).returning();
  return entryOf(row!);
}

export async function refuseRepeat(tx: Tx, requestId: string) {
  const [line] = await tx.select({ id: auditLog.id }).from(auditLog).where(eq(auditLog.requestId, requestId));
  if (line) throw conflict('already_done', 'That was already done');
}

export async function readAudit(db: Db, { page: asked, player, admin, action, from, to }: AuditQuery): Promise<Paged<AuditEntry>> {
  const isId = player && /^[0-9a-f-]{36}$/i.test(player);
  const where: (SQL | undefined)[] = [
    player ? (isId ? eq(auditLog.playerId, player) : ilike(auditLog.playerName, likely(player))) : undefined,
    admin ? ilike(auditLog.adminName, likely(admin)) : undefined,
    action ? eq(auditLog.action, action) : undefined,
    from ? gte(auditLog.createdAt, new Date(from)) : undefined,
    to ? lt(auditLog.createdAt, new Date(new Date(to).getTime() + DAY)) : undefined,
  ];
  return paged(asked, async () => (await db.select({ value: count() }).from(auditLog).where(and(...where)))[0]!.value,
    async (limit, offset) => (await db.select().from(auditLog).where(and(...where)).orderBy(desc(auditLog.id)).limit(limit).offset(offset)).map(entryOf));
}
export const latest = async (db: Db, limit: number) =>
  (await db.select().from(auditLog).where(ne(auditLog.action, 'admin.refused')).orderBy(desc(auditLog.id)).limit(limit)).map(entryOf);

export const likely = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;
export async function paged<T>(asked: number, total: () => Promise<number>, rows: (limit: number, offset: number) => Promise<T[]>): Promise<Paged<T>> {
  const all = await total();
  const pageCount = Math.max(1, Math.ceil(all / PAGE_SIZE));
  const page = Math.min(asked, pageCount);
  return { rows: await rows(PAGE_SIZE, (page - 1) * PAGE_SIZE), total: all, page, pageCount };
}
