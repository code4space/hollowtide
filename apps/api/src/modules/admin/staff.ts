import { createHash, randomBytes, randomInt } from 'node:crypto';
import { and, asc, eq, gt, sql } from 'drizzle-orm';
import type { AddStaffBody, AdminLoginBody, AdminPasswordBody, AdminRole, AdminSelf, AdminSetupBody, Deed, EditStaffBody, SetupIssued, StaffLine } from '@hollowtide/contracts/admin';
import type { Config } from '../../config.js';
import { CODE_LETTERS } from '../../content/duels.js';
import type { Db, Tx } from '../../db/client.js';
import { admins, adminSessions, type AdminRow } from '../../db/schema.js';
import { AppError, conflict, notFound, rejected, unauthorized } from '../../http/errors.js';
import { hashSecret, isOutdated, matchesSecret, nobodysHash, requireGoodPassword } from '../auth/passwords.js';
import { changed, requireChange } from './act.js';
import { refuseRepeat, writeLine, type Acting } from './audit.js';
import { ROLES } from './permissions.js';

const HOUR = 3_600_000;
export const SESSION_HOURS = 12;
const IDLE_MINUTES = 60;
export const SETUP_HOURS = 48;
const digest = (secret: string) => createHash('sha256').update(secret).digest('hex');

export interface SignedIn { self: AdminSelf; token: string }
const selfOf = ({ id, name, role }: AdminRow, endsAt: Date): AdminSelf => ({ id, name, role, permissions: ROLES[role].permissions, endsAt: endsAt.toISOString() });

async function openSession(tx: Db | Tx, admin: AdminRow): Promise<SignedIn> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_HOURS * HOUR);
  await tx.delete(adminSessions).where(and(eq(adminSessions.adminId, admin.id), sql`${adminSessions.expiresAt} < now()`));
  await tx.insert(adminSessions).values({ adminId: admin.id, tokenHash: digest(token), expiresAt });
  await tx.update(admins).set({ lastLoginAt: new Date() }).where(eq(admins.id, admin.id));
  return { token, self: selfOf(admin, expiresAt) };
}

// Hashing takes a while, and somebody may have been dismissed meanwhile
async function isUnchanged(tx: Tx, { id, passwordHash }: AdminRow) {
  const [admin] = await tx.select().from(admins).where(eq(admins.id, id)).for('update');
  return Boolean(admin?.active) && admin!.passwordHash === passwordHash;
}

export async function signIn(db: Db, { hashCost }: Config, { name, password }: AdminLoginBody, address: string, worthNoting: () => boolean): Promise<SignedIn> {
  const [admin] = await db.select().from(admins).where(eq(sql`lower(${admins.name})`, name.toLowerCase()));
  const matches = await matchesSecret(password, admin?.passwordHash ?? await nobodysHash(hashCost));
  const refused = () => unauthorized('Wrong name or password');
  if (!admin?.passwordHash || !matches || !admin.active) {
    // A stranger's typing may hold a password, so it is not written down
    if (worthNoting()) await writeLine(db, { admin: { id: null, name: admin?.name ?? 'unknown', address }, action: 'admin.refused', summary: 'Sign-in refused' });
    throw refused();
  }
  const passwordHash = isOutdated(admin.passwordHash, hashCost) ? await hashSecret(password, hashCost) : null;
  return db.transaction(async (tx) => {
    if (!(await isUnchanged(tx, admin))) throw refused();
    if (passwordHash) await tx.update(admins).set({ passwordHash }).where(eq(admins.id, admin.id));
    const session = await openSession(tx, admin);
    await writeLine(tx, { admin: { ...admin, address }, action: 'admin.signin', summary: 'Signed in' });
    return session;
  });
}

// Looked up on every request, so whoever is dismissed is out at once
export async function readSession(db: Db, token: string): Promise<AdminSelf | null> {
  const [found] = await db.select({ admin: admins, session: adminSessions }).from(adminSessions).innerJoin(admins, eq(admins.id, adminSessions.adminId))
    .where(and(eq(adminSessions.tokenHash, digest(token)), eq(admins.active, true), gt(adminSessions.expiresAt, new Date()), gt(adminSessions.usedAt, new Date(Date.now() - IDLE_MINUTES * 60_000))));
  if (!found) return null;
  const { admin, session } = found;
  if (session.usedAt.getTime() < Date.now() - 60_000) await db.update(adminSessions).set({ usedAt: new Date() }).where(eq(adminSessions.id, session.id));
  return selfOf(admin, session.expiresAt);
}
export const endSession = (db: Db, token: string) => db.delete(adminSessions).where(eq(adminSessions.tokenHash, digest(token)));

function newSetup() {
  const code = Array.from({ length: 5 }, () => Array.from({ length: 4 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('')).join('-');
  return { code, values: { setupHash: digest(code.replaceAll('-', '')), setupExpiresAt: new Date(Date.now() + SETUP_HOURS * HOUR) } };
}
const issued = (name: string, { code, values }: ReturnType<typeof newSetup>): SetupIssued => ({ name, code, until: values.setupExpiresAt.toISOString() });

// Whoever holds the code chooses the password, nobody else ever sees it
export async function setUp(db: Db, { hashCost }: Config, { code, password }: AdminSetupBody, address: string): Promise<SignedIn> {
  const setupHash = digest(code.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  const waiting = and(eq(admins.setupHash, setupHash), eq(admins.active, true), gt(admins.setupExpiresAt, new Date()));
  const [invited] = await db.select().from(admins).where(waiting);
  const refused = () => unauthorized('That code is wrong or no longer good');
  if (!invited) throw refused();
  requireGoodPassword(password, invited.name);
  const passwordHash = await hashSecret(password, hashCost);
  return db.transaction(async (tx) => {
    const [admin] = await tx.update(admins).set({ passwordHash, setupHash: null, setupExpiresAt: null }).where(waiting).returning();
    if (!admin) throw refused();
    await tx.delete(adminSessions).where(eq(adminSessions.adminId, admin.id));
    await writeLine(tx, { admin: { ...admin, address }, action: 'admin.setup', summary: 'Chose a password with a setup code' });
    return openSession(tx, admin);
  });
}

export async function changePassword(db: Db, { hashCost }: Config, acting: Acting, { current, password }: AdminPasswordBody): Promise<SignedIn> {
  const [admin] = await db.select().from(admins).where(eq(admins.id, acting.id));
  if (!admin?.passwordHash || !(await matchesSecret(current, admin.passwordHash))) throw new AppError(422, 'wrong_password', 'That is not your password', { current: 'That is not your password' });
  requireGoodPassword(password, admin.name);
  const passwordHash = await hashSecret(password, hashCost);
  return db.transaction(async (tx) => {
    if (!(await isUnchanged(tx, admin))) throw unauthorized('Please sign in');
    await tx.update(admins).set({ passwordHash }).where(eq(admins.id, admin.id));
    await tx.delete(adminSessions).where(eq(adminSessions.adminId, admin.id));
    await writeLine(tx, { admin: acting, action: 'admin.password', summary: 'Changed the own password' });
    return openSession(tx, admin);
  });
}

export const readStaff = async (db: Db, selfId: string): Promise<StaffLine[]> => (await db.select().from(admins).orderBy(asc(admins.createdAt))).map((admin) => ({
  id: admin.id, name: admin.name, role: admin.role, active: admin.active, ready: admin.passwordHash !== null, self: admin.id === selfId,
  codeUntil: admin.setupExpiresAt && admin.setupExpiresAt > new Date() ? admin.setupExpiresAt.toISOString() : null, lastLoginAt: admin.lastLoginAt?.toISOString() ?? null, createdAt: admin.createdAt.toISOString(),
}));

// Also called from the command line, where the first owner comes from
export async function invite(tx: Tx, name: string, role: AdminRole): Promise<SetupIssued> {
  const setup = newSetup();
  const [created] = await tx.insert(admins).values({ name, role, ...setup.values }).onConflictDoNothing().returning();
  if (!created) throw conflict('name_taken', 'There is an administrator with that name already');
  return issued(name, setup);
}
// Whoever knew the old password is out at once
export async function renew(tx: Tx, name: string): Promise<SetupIssued> {
  const setup = newSetup();
  const [admin] = await tx.update(admins).set({ ...setup.values, passwordHash: null }).where(eq(sql`lower(${admins.name})`, name.toLowerCase())).returning();
  if (!admin) throw notFound('There is no such administrator');
  await tx.delete(adminSessions).where(eq(adminSessions.adminId, admin.id));
  return issued(admin.name, setup);
}

// Owners change the staff one after another, so one is always left
const asOwner = <T>(db: Db, acting: Acting, work: (tx: Tx) => Promise<T>) => db.transaction(async (tx) => {
  const owners = await tx.select({ id: admins.id }).from(admins).where(and(eq(admins.role, 'owner'), eq(admins.active, true))).orderBy(asc(admins.id)).for('update');
  if (!owners.some(({ id }) => id === acting.id)) throw new AppError(403, 'not_allowed', 'Your role does not allow that');
  return work(tx);
});

export const addStaff = (db: Db, acting: Acting, { name, role, reason, requestId }: AddStaffBody) => asOwner(db, acting, async (tx) => {
  await refuseRepeat(tx, requestId);
  const setup = await invite(tx, name, role);
  await writeLine(tx, { admin: acting, action: 'staff.add', summary: `Invited ${name} as ${ROLES[role].name}`, reason, requestId });
  return setup;
});

async function lockOther(tx: Tx, acting: Acting, id: string): Promise<AdminRow> {
  const [admin] = await tx.select().from(admins).where(eq(admins.id, id)).for('update');
  if (!admin) throw notFound('There is no such administrator');
  // Leaves always one owner, the one who is asking
  if (admin.id === acting.id) throw rejected('own_account', 'Another owner has to change your account');
  return admin;
}

export const editStaff = (db: Db, acting: Acting, id: string, { role, active, reason, requestId }: EditStaffBody) => asOwner(db, acting, async (tx) => {
  await refuseRepeat(tx, requestId);
  const admin = await lockOther(tx, acting, id);
  const words = (on: boolean) => (on ? 'active' : 'dismissed');
  const changes = requireChange(changed([['Role', ROLES[admin.role].name, ROLES[role].name], ['Status', words(admin.active), words(active)]]));
  await tx.update(admins).set({ role, active, ...(active ? {} : { setupHash: null, setupExpiresAt: null }) }).where(eq(admins.id, id));
  await tx.delete(adminSessions).where(eq(adminSessions.adminId, id));
  return writeLine(tx, { admin: acting, action: 'staff.edit', summary: `Changed the administrator ${admin.name}`, changes, reason, requestId });
});

export const renewStaff = (db: Db, acting: Acting, id: string, { reason, requestId }: Deed) => asOwner(db, acting, async (tx) => {
  await refuseRepeat(tx, requestId);
  const admin = await lockOther(tx, acting, id);
  if (!admin.active) throw rejected('dismissed', `${admin.name} is dismissed`);
  const setup = await renew(tx, admin.name);
  await writeLine(tx, { admin: acting, action: 'staff.code', summary: `Issued a new setup code for ${admin.name}`, reason, requestId });
  return setup;
});
