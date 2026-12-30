import { randomUUID } from 'node:crypto';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import request from 'supertest';
import type { AdminRole } from '@hollowtide/contracts/admin';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Tx } from '../../src/db/client.js';
import { admins, adminSessions, auditLog, players } from '../../src/db/schema.js';
import { startGame, type Game } from './harness.js';
import { officeRoutesOf } from './routes-of.js';
import { beforeTheyGetIn } from './waiting.js';
import { deed, joinOffice, OFFICE_PASSWORD, officeCall, officeCookie, type Officer } from './office-kit.js';

let game: Game;
let staff: Record<AdminRole, Officer>;
let player: Awaited<ReturnType<Game['join']>>;
beforeAll(async () => {
  game = await startGame();
  staff = { owner: await joinOffice(game), manager: await joinOffice(game, 'manager'), support: await joinOffice(game, 'support') };
  player = await game.join();
});
afterAll(() => game.close());

type Route = [method: 'get' | 'post' | 'put', path: string, who: AdminRole[]];
const [ALL, MANAGERS, OWNERS]: AdminRole[][] = [['owner', 'manager', 'support'], ['owner', 'manager'], ['owner']];
const routes = (): Route[] => {
  const one = `/players/${player.id}`;
  const none = randomUUID();
  return [
    ['get', '/catalogue', ALL!], ['get', '/overview', ALL!], ['get', '/players', ALL!], ['get', one, ALL!], ['get', `${one}/familiars`, ALL!], ['get', `${one}/ledger`, ALL!], ['get', `${one}/backups`, ALL!],
    ['get', '/audit', ALL!], ['post', `${one}/recovery`, ALL!],
    ['post', `${one}/resources`, MANAGERS!], ['post', `${one}/experience`, MANAGERS!], ['post', `${one}/familiars`, MANAGERS!], ['put', `${one}/familiars/${none}`, MANAGERS!],
    ['post', `${one}/familiars/${none}/remove`, MANAGERS!], ['post', `${one}/familiars/${none}/return`, MANAGERS!], ['post', `${one}/unlocks`, MANAGERS!],
    ['post', `${one}/status`, MANAGERS!], ['post', `${one}/sign-out`, MANAGERS!],
    ['post', `${one}/reset`, OWNERS!], ['post', `${one}/backups/${none}/restore`, OWNERS!],
    ['get', '/staff', OWNERS!], ['post', '/staff', OWNERS!], ['put', `/staff/${none}`, OWNERS!], ['post', `/staff/${none}/setup`, OWNERS!],
  ];
};

describe('the door of the office', () => {
  it('has every route of the office on the list below', () => {
    const shape = (path: string) => path.replace(/[0-9a-f-]{36}/, ':id').replace(/[0-9a-f-]{36}/, ':other');
    const listed = routes().map(([method, path]) => `${method.toUpperCase()} ${shape(path)}`);
    const own = ['POST /session', 'POST /setup', 'GET /session', 'DELETE /session', 'POST /password'];
    expect([...listed, ...own].sort()).toEqual(officeRoutesOf(game.app).map(([method, path]) => `${method} ${path}`).sort());
  });
  it('is closed to strangers and to players on every route', async () => {
    for (const [method, path] of routes()) {
      const stranger = await officeCall(game.app)(method, path, {});
      const asPlayer = await request(game.app)[method](`/api/admin${path}`).set({ 'x-requested-with': 'office', authorization: `Bearer ${player.token}`, cookie: player.cookie }).send({});
      const forged = await officeCall(game.app, `office=${player.token}`)(method, path, {});
      expect([path, stranger.status, asPlayer.status, forged.status]).toEqual([path, 401, 401, 401]);
    }
  });
  it('lets each role do only what is its own', async () => {
    for (const [method, path, who] of routes()) {
      for (const role of ALL!) {
        // An empty body gets past the door, never further
        const { status, body } = await staff[role].call(method, path, {});
        if (who.includes(role)) expect([path, role, status === 403]).toEqual([path, role, false]);
        else expect([path, role, status, body.error.code]).toEqual([path, role, 403, 'not_allowed']);
      }
    }
  });
  it('is closed to requests from other sites', async () => {
    const plain = await request(game.app).get('/api/admin/players').set('cookie', staff.owner.cookie);
    const disguised = await request(game.app).post('/api/admin/session').set('x-requested-with', 'game').send({ name: staff.owner.name, password: OFFICE_PASSWORD });
    expect([plain.status, disguised.status]).toEqual([403, 403]);
  });
  it('does not open a player\'s door', async () => {
    expect((await request(game.app).get('/api/player').set('cookie', staff.owner.cookie).set('x-requested-with', 'office')).status).toBe(401);
    expect((await request(game.app).post('/api/auth/login').set('x-requested-with', 'game').send({ username: staff.owner.name, password: OFFICE_PASSWORD })).status).toBe(400);
  });
  it('cannot be opened by a player who says to be an administrator', async () => {
    const signup = await request(game.app).post('/api/auth/register').set('x-requested-with', 'game').send({ username: 'sneaky', password: 'quiet harbour 9', role: 'owner' });
    expect(signup.status).toBe(400);
    const before = await game.db.select().from(admins);
    await request(game.app).patch('/api/player').set('authorization', `Bearer ${player.token}`).send({ role: 'owner', admin: true });
    expect(await game.db.select().from(admins)).toHaveLength(before.length);
  });
});

describe('signing in', () => {
  it('sets a cookie no script can read and that never leaves the office', async () => {
    const response = await officeCall(game.app)('post', '/session', { name: staff.owner.name.toUpperCase(), password: OFFICE_PASSWORD });
    expect(response.status).toBe(201);
    expect(response.get('set-cookie')![0]).toMatch(/^office=.+Path=\/api\/admin;.*HttpOnly; SameSite=Strict/);
    expect(JSON.stringify(response.body)).not.toMatch(/hash|password|token/i);
    const [session] = await game.db.select().from(adminSessions).where(eq(adminSessions.adminId, staff.owner.id)).limit(1);
    expect(officeCookie(response)).not.toContain(session!.tokenHash);
  });
  it('gives the same answer to a wrong name and a wrong password, and writes both down', async () => {
    const count = async () => (await game.db.select().from(auditLog).where(eq(auditLog.action, 'admin.refused'))).length;
    const before = await count();
    const wrong = await officeCall(game.app)('post', '/session', { name: staff.owner.name, password: 'something else entirely' });
    const missing = await officeCall(game.app)('post', '/session', { name: 'my secret password', password: 'something else entirely' });
    expect([wrong.status, missing.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(missing.body);
    expect(await count()).toBe(before + 2);
    expect(JSON.stringify((await staff.owner.call('get', '/overview')).body.recent)).not.toContain('refused');
    expect(JSON.stringify(await game.db.select().from(auditLog))).not.toContain('my secret password');
  });
  it('is limited', async () => {
    const strict = game.restart({ limits: { auth: 100, failedLogins: 100, game: 100, admin: { signIn: 2, use: 100 } } });
    const tries = [];
    for (let i = 0; i < 4; i++) tries.push((await officeCall(strict)('post', '/session', { name: staff.owner.name, password: 'wrong but long enough' })).status);
    expect(tries).toEqual([401, 401, 429, 429]);
  });
  it('ends by signing out, by waiting too long, and after half a day', async () => {
    const open = async () => {
      const response = await officeCall(game.app)('post', '/session', { name: staff.support.name, password: OFFICE_PASSWORD });
      return officeCall(game.app, officeCookie(response));
    };
    const [left, idle, old] = [await open(), await open(), await open()];
    expect((await left('delete', '/session')).status).toBe(204);
    expect((await left('get', '/session')).status).toBe(401);
    expect((await idle('get', '/session')).status).toBe(200);
    await game.db.update(adminSessions).set({ usedAt: new Date(Date.now() - 61 * 60_000) }).where(eq(adminSessions.adminId, staff.support.id));
    expect((await idle('get', '/session')).status).toBe(401);
    await game.db.update(adminSessions).set({ usedAt: new Date(), expiresAt: new Date(Date.now() - 1000) }).where(eq(adminSessions.adminId, staff.support.id));
    expect((await old('get', '/session')).status).toBe(401);
    staff.support = { ...staff.support, call: await open() };
  });
});

describe('the staff', () => {
  const add = (call: Officer['call'], body: object) => call('post', '/staff', deed(body));
  it('is invited with a code that works once', async () => {
    const invited = await add(staff.owner.call, { name: 'Perrin', role: 'manager' });
    expect(invited.status).toBe(201);
    const { code } = invited.body;
    expect(code).toMatch(/^([A-Z2-9]{4}-){4}[A-Z2-9]{4}$/);
    expect(JSON.stringify(await game.db.select().from(admins))).not.toContain(code);
    expect((await officeCall(game.app)('post', '/session', { name: 'Perrin', password: OFFICE_PASSWORD })).status).toBe(401);
    expect((await officeCall(game.app)('post', '/setup', { code, password: 'too short' })).status).toBe(400);
    expect((await officeCall(game.app)('post', '/setup', { code, password: 'perrin has a boat' })).status).toBe(400);
    const ready = await officeCall(game.app)('post', '/setup', { code: code.toLowerCase(), password: OFFICE_PASSWORD });
    expect([ready.status, ready.body.role]).toEqual([201, 'manager']);
    expect((await officeCall(game.app)('post', '/setup', { code, password: OFFICE_PASSWORD })).status).toBe(401);
    expect((await add(staff.owner.call, { name: 'perrin', role: 'support' })).status).toBe(409);
  });
  it('is invited once when a click is sent twice', async () => {
    const body = deed({ name: 'Twice', role: 'support' });
    const both = [await staff.owner.call('post', '/staff', body), await staff.owner.call('post', '/staff', { ...body, name: 'Thrice' })];
    expect(both.map(({ status }) => status)).toEqual([201, 409]);
  });
  it('cannot use a code that is too old', async () => {
    const { code } = (await add(staff.owner.call, { name: 'Latecomer', role: 'support' })).body;
    await game.db.update(admins).set({ setupExpiresAt: new Date(Date.now() - 1000) }).where(eq(admins.name, 'Latecomer'));
    expect((await officeCall(game.app)('post', '/setup', { code, password: OFFICE_PASSWORD })).status).toBe(401);
  });
  it('is out at once when dismissed', async () => {
    const officer = await joinOffice(game, 'manager');
    expect((await officer.call('get', '/players')).status).toBe(200);
    expect((await staff.owner.call('put', `/staff/${officer.id}`, deed({ role: 'manager', active: false }))).status).toBe(200);
    expect((await officer.call('get', '/players')).status).toBe(401);
    expect((await officeCall(game.app)('post', '/session', { name: officer.name, password: OFFICE_PASSWORD })).status).toBe(401);
    expect((await staff.owner.call('post', `/staff/${officer.id}/setup`, deed())).status).toBe(422);
  });
  it('is left with one owner when two dismiss each other at once', async () => {
    const pair = [await joinOffice(game), await joinOffice(game)] as const;
    const ids = pair.map(({ id }) => id);
    const lock = (tx: Tx) => tx.select().from(admins).where(eq(admins.role, 'owner')).orderBy(asc(admins.id)).for('update');
    const dismiss = (by: Officer, whom: Officer) => () => by.call('put', `/staff/${whom.id}`, deed({ role: 'owner', active: false }));
    const answers = await beforeTheyGetIn(game, lock, [dismiss(pair[0], pair[1]), dismiss(pair[1], pair[0])]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 403]);
    expect(await game.db.select().from(admins).where(and(inArray(admins.id, ids), eq(admins.active, true)))).toHaveLength(1);
  });
  it('gets a new code from the owner, which shuts out whoever knew the old password', async () => {
    const officer = await joinOffice(game, 'support');
    const { body } = await staff.owner.call('post', `/staff/${officer.id}/setup`, deed());
    expect((await officer.call('get', '/session')).status).toBe(401);
    expect((await officeCall(game.app)('post', '/session', { name: officer.name, password: OFFICE_PASSWORD })).status).toBe(401);
    expect((await officeCall(game.app)('post', '/setup', { code: body.code, password: 'a second lantern lit' })).status).toBe(201);
  });
  it('never changes its own role, so an owner always remains', async () => {
    for (const change of [{ role: 'support', active: true }, { role: 'owner', active: false }]) {
      expect((await staff.owner.call('put', `/staff/${staff.owner.id}`, deed(change))).body.error.code).toBe('own_account');
    }
  });
  it('changes its own password with the old one, which ends every other session', async () => {
    const officer = await joinOffice(game, 'support');
    expect((await officer.call('post', '/password', { current: 'not the right one', password: 'a second lantern lit' })).status).toBe(422);
    const changed = await officer.call('post', '/password', { current: OFFICE_PASSWORD, password: 'a second lantern lit' });
    expect(changed.status).toBe(200);
    expect((await officer.call('get', '/session')).status).toBe(401);
    expect((await officeCall(game.app, officeCookie(changed))('get', '/session')).status).toBe(200);
  });
});

describe('the audit log', () => {
  it('cannot be changed or emptied, not even by the server itself', async () => {
    for (const statement of [sql`update audit_log set reason = 'nothing'`, sql`delete from audit_log`, sql`truncate audit_log`]) {
      await expect(game.db.execute(statement)).rejects.toMatchObject({ cause: { message: 'audit lines are never changed' } });
    }
  });
  it('outlives the player it is about', async () => {
    const leaving = await game.join();
    await staff.owner.call('post', `/players/${leaving.id}/experience`, deed({ level: 5, exp: 0 }));
    await game.db.delete(players).where(eq(players.id, leaving.id));
    const { body } = await staff.owner.call('get', `/audit?player=${leaving.id}`);
    expect(body.rows[0]).toMatchObject({ action: 'experience', player: { id: leaving.id, name: leaving.username }, admin: staff.owner.name });
  });
  it('is searched by player, administrator, action and day', async () => {
    const target = await game.join();
    await staff.manager.call('post', `/players/${target.id}/experience`, deed({ level: 7, exp: 1 }));
    await staff.owner.call('post', `/players/${target.id}/sign-out`, deed());
    const actions = async (query: string) => (await staff.support.call('get', `/audit?${query}`)).body.rows.map(({ action }: { action: string }) => action);
    const today = new Date().toISOString().slice(0, 10);
    expect(await actions(`player=${target.username.slice(0, 6)}`)).toEqual(['signout', 'experience']);
    expect(await actions(`player=${target.id}&admin=manager`)).toEqual(['experience']);
    expect(await actions(`player=${target.id}&action=signout&from=${today}&to=${today}`)).toEqual(['signout']);
    expect(await actions(`player=${target.id}&to=2020-01-01`)).toEqual([]);
    expect(await actions('player=%25')).toEqual([]);
  });
});
