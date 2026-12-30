import { eq } from 'drizzle-orm';
import type { AuditEntry, Deed, RecoveryIssued, StatusBody } from '@hollowtide/contracts/admin';
import { players } from '../../db/schema.js';
import { rejected } from '../../http/errors.js';
import { endAllSessions, whyBlocked } from '../auth/access.js';
import { issueOfficeCode, OFFICE_CODE_HOURS, prepareCodes } from '../auth/recovery.js';
import { act, changed, requireChange, requireConfirmed, type Office } from './act.js';
import type { Acting } from './audit.js';

const DONE = { active: 'Reactivated', suspended: 'Suspended', banned: 'Banned' };

export async function setStatus(office: Office, admin: Acting, playerId: string, body: StatusBody): Promise<AuditEntry> {
  const { status, note } = body;
  const until = status === 'suspended' && body.until ? new Date(body.until) : null;
  const entry = await act(office, admin, playerId, body, 'status', async (tx, player) => {
    if (status !== 'active') requireConfirmed(player, body.confirm);
    if (until && until <= new Date()) throw rejected('in_the_past', 'Choose a moment that is still to come');
    const statusNote = status === 'active' ? null : note || null;
    const changes = requireChange(changed([
      ['Status', player.status, status], ['Until', player.statusUntil?.toISOString() ?? null, until?.toISOString() ?? null], ['Told the player', player.statusNote, statusNote],
    ]));
    await tx.update(players).set({ status, statusUntil: until, statusNote }).where(eq(players.id, playerId));
    if (status !== 'active') await endAllSessions(tx, playerId);
    return { summary: `${DONE[status]} ${player.username}`, changes, ...(status === 'active' ? {} : { news: whyBlocked({ status, statusUntil: until, statusNote })!, next: 'leave' as const }) };
  });
  if (status !== 'active') office.live.hub.hangUp(playerId);
  return entry;
}

export async function signOut(office: Office, admin: Acting, playerId: string, body: Deed): Promise<AuditEntry> {
  const entry = await act(office, admin, playerId, body, 'signout', async (tx, player) => {
    await endAllSessions(tx, playerId);
    return { summary: `Signed ${player.username} out everywhere`, news: 'The harbour office signed you out. Please log in again.', next: 'leave' };
  });
  office.live.hub.hangUp(playerId);
  return entry;
}

// The administrator passes the code on and never learns the password
export async function issueRecovery(office: Office, admin: Acting, playerId: string, body: Deed): Promise<RecoveryIssued & { entry: AuditEntry }> {
  const prepared = await prepareCodes(office.config.hashCost, 1);
  let until = new Date();
  const entry = await act(office, admin, playerId, body, 'recovery', async (tx, player) => {
    until = await issueOfficeCode(tx, playerId, prepared);
    return { summary: `Issued a reset code for ${player.username}, good for ${OFFICE_CODE_HOURS} hours` };
  });
  return { code: prepared.codes[0]!, until: until.toISOString(), entry };
}
