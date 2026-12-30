import { eq } from 'drizzle-orm';
import type { AdminAction, AuditChange, AuditEntry, Deed } from '@hollowtide/contracts/admin';
import type { Config } from '../../config.js';
import type { Db, Tx } from '../../db/client.js';
import { players, type PlayerRow } from '../../db/schema.js';
import { notFound, rejected } from '../../http/errors.js';
import type { Live } from '../../live/live.js';
import { refuseRepeat, writeLine, type Acting } from './audit.js';

export interface Office { db: Db; live: Live; config: Config }
export interface Outcome { summary: string; changes?: AuditChange[]; news?: string; next?: 'reload' | 'leave' }

export const noPlayer = () => notFound('There is no such player');

// The only way an administrator changes a player: one lock, one transaction, one line in the log
export async function act(
  { db, live }: Office, admin: Acting, playerId: string, { requestId, reason }: Deed, action: AdminAction, work: (tx: Tx, player: PlayerRow) => Promise<Outcome>,
): Promise<AuditEntry> {
  const { entry, news, next } = await db.transaction(async (tx) => {
    const [player] = await tx.select().from(players).where(eq(players.id, playerId)).for('update');
    if (!player) throw noPlayer();
    await refuseRepeat(tx, requestId);
    const { summary, changes, ...told } = await work(tx, player);
    return { ...told, entry: await writeLine(tx, { admin, player, action, summary, changes, reason, requestId }) };
  });
  live.hub.send(playerId, { t: 'office', text: news ?? null, next: next ?? 'stay' });
  return entry;
}

export function requireConfirmed(player: PlayerRow, confirm: string) {
  if (confirm !== player.username) throw rejected('not_confirmed', `Type ${player.username} to confirm`);
}

// Only what is different belongs in the log
export const changed = (pairs: [what: string, before: AuditChange['before'], after: AuditChange['after']][]): AuditChange[] =>
  pairs.filter(([, before, after]) => before !== after).map(([what, before, after]) => ({ what, before, after }));
export function requireChange(changes: AuditChange[]) {
  if (!changes.length) throw rejected('nothing_changed', 'Nothing would change');
  return changes;
}
