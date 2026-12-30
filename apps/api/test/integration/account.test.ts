import bcrypt from 'bcryptjs';
import { and, eq, isNull } from 'drizzle-orm';
import request from 'supertest';
import type { NewAccountResponse } from '@hollowtide/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Tx } from '../../src/db/client.js';
import { players, recoveryCodes, sessions } from '../../src/db/schema.js';
import { endAllSessions } from '../../src/modules/auth/access.js';
import { startGame, type Game } from './harness.js';
import { beforeTheyGetIn } from './waiting.js';

const PASSWORD = 'quiet harbour 9';
const NEXT = 'louder harbour 9';
let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());

const send = (path: string, body?: object, cookie?: string) => {
  const call = request(game.app).post(`/api/auth/${path}`).set('x-requested-with', 'game');
  return (cookie ? call.set('cookie', cookie) : call).send(body);
};
const cookieOf = (response: request.Response) => response.get('set-cookie')![0]!.split(';')[0]!;
const withToken = (token: string, method: 'get' | 'post', path: string, body?: object) => request(game.app)[method](`/api${path}`).set('authorization', `Bearer ${token}`).send(body);
const signsIn = async (username: string, password: string) => (await send('login', { username, password })).status;

let made = 0;
async function register() {
  const username = `drifter${++made}`;
  const response = await send('register', { username, password: PASSWORD });
  const { player, accessToken, recoveryCodes: codes } = response.body as NewAccountResponse;
  return { username, id: player.id, token: accessToken, codes, cookie: cookieOf(response) };
}
const rowOf = async (id: string) => (await game.db.select().from(players).where(eq(players.id, id)))[0]!;

describe('a password', () => {
  it('is kept as Argon2id', async () => {
    const { id } = await register();
    expect((await rowOf(id)).passwordHash).toMatch(/^\$argon2id\$v=19\$/);
  });
  it('from an old account still works, and is hashed anew', async () => {
    const { id, username } = await register();
    await game.db.update(players).set({ passwordHash: await bcrypt.hash(PASSWORD, 4) }).where(eq(players.id, id));
    expect(await signsIn(username, 'wrong password 9')).toBe(401);
    expect((await rowOf(id)).passwordHash).toMatch(/^\$2/);
    expect(await signsIn(username, PASSWORD)).toBe(200);
    expect((await rowOf(id)).passwordHash).toMatch(/^\$argon2id/);
    expect(await signsIn(username, PASSWORD)).toBe(200);
  });
  it.each([['password123', /guessed first/], ['aaaaaaaaaaaa', /guessed first/], ['my-marina-harbour', /name out/]])('like %s is refused', async (password, message) => {
    const response = await send('register', { username: 'marina', password });
    expect(response.status).toBe(400);
    expect(response.body.error.fields.password).toMatch(message);
  });
  it('is changed with the old one, and every other device has to sign in again', async () => {
    const { username, token, cookie } = await register();
    const wrong = await withToken(token, 'post', '/account/password', { current: 'not this one 9', password: NEXT });
    expect([wrong.status, wrong.body.error.code]).toEqual([422, 'wrong_password']);

    const elsewhere = await send('login', { username, password: PASSWORD });
    const changed = await withToken(token, 'post', '/account/password', { current: PASSWORD, password: NEXT });
    expect(changed.status).toBe(200);
    expect((await withToken(changed.body.accessToken, 'get', '/player')).status).toBe(200);
    expect((await send('refresh', undefined, cookieOf(changed))).status).toBe(200);
    for (const old of [token, elsewhere.body.accessToken]) expect((await withToken(old, 'get', '/player')).status).toBe(401);
    for (const old of [cookie, cookieOf(elsewhere)]) expect((await send('refresh', undefined, old)).status).toBe(401);
    expect([await signsIn(username, PASSWORD), await signsIn(username, NEXT)]).toEqual([401, 200]);
  });
});

describe('recovery codes', () => {
  it('are shown once and kept only as hashes', async () => {
    const { id, codes, token } = await register();
    expect(codes).toHaveLength(6);
    expect(new Set(codes).size).toBe(6);
    const rows = await game.db.select().from(recoveryCodes).where(eq(recoveryCodes.playerId, id));
    expect(rows.every(({ codeHash }) => codeHash.startsWith('$argon2id$'))).toBe(true);
    const seen = [await withToken(token, 'get', '/account'), await withToken(token, 'get', '/player'), await withToken(token, 'post', '/account/codes/saved')];
    for (const code of codes) expect(JSON.stringify([rows, ...seen.map(({ body }) => body)])).not.toContain(code);
    expect(seen[0]!.body.recovery).toEqual({ left: 6, of: 6, saved: false });
    expect(seen[2]!.body.recovery).toEqual({ left: 6, of: 6, saved: true });
  });
  it('open the account once each, however they are typed, and end every session', async () => {
    const { username, token, codes, cookie } = await register();
    const typed = codes[2]!.toLowerCase().replaceAll('-', ' ');
    const back = await send('recover', { username: username.toUpperCase(), code: typed, password: NEXT });
    expect(back.status).toBe(200);
    expect((await withToken(token, 'get', '/player')).status).toBe(401);
    expect((await send('refresh', undefined, cookie)).status).toBe(401);
    expect([await signsIn(username, PASSWORD), await signsIn(username, NEXT)]).toEqual([401, 200]);
    expect((await withToken(back.body.accessToken, 'get', '/account')).body.recovery.left).toBe(5);
    expect((await send('recover', { username, code: codes[2], password: PASSWORD })).status).toBe(401);
    expect((await send('recover', { username, code: codes[0], password: PASSWORD })).status).toBe(200);
  });
  it('are spent once when two requests race', async () => {
    const { username, codes } = await register();
    const all = await Promise.all(Array.from({ length: 5 }, () => send('recover', { username, code: codes[0], password: NEXT })));
    expect(all.map(({ status }) => status).sort()).toEqual([200, 401, 401, 401, 401]);
  });
  it('say nothing about who exists', async () => {
    const [one, other] = [await register(), await register()];
    const answers = [
      await send('recover', { username: one.username, code: 'AAAA-BBBB-CCCC', password: NEXT }), await send('recover', { username: 'nobody_here', code: 'AAAA-BBBB-CCCC', password: NEXT }),
      await send('recover', { username: one.username, code: other.codes[0], password: NEXT }),
    ];
    expect(answers.map(({ status }) => status)).toEqual([401, 401, 401]);
    expect(answers[1]!.body).toEqual(answers[0]!.body);
    expect(answers[2]!.body).toEqual(answers[0]!.body);
  });
  it('are not lost to a password that is too weak', async () => {
    const { username, codes } = await register();
    expect((await send('recover', { username, code: codes[0], password: 'password123' })).status).toBe(400);
    expect((await send('recover', { username, code: codes[0], password: NEXT })).status).toBe(200);
  });
  it('are replaced only with the password, and the old ones end', async () => {
    const { id, username, token, codes } = await register();
    expect((await withToken(token, 'post', '/account/codes', { password: 'not this one 9' })).status).toBe(422);
    const fresh = await withToken(token, 'post', '/account/codes', { password: PASSWORD });
    expect(fresh.status).toBe(200);
    expect(fresh.body.recovery).toEqual({ left: 6, of: 6, saved: false });
    expect(await game.db.select().from(recoveryCodes).where(and(eq(recoveryCodes.playerId, id), isNull(recoveryCodes.usedAt)))).toHaveLength(6);
    expect((await send('recover', { username, code: codes[0], password: NEXT })).status).toBe(401);
    expect((await send('recover', { username, code: fresh.body.codes[0], password: NEXT })).status).toBe(200);
  });
  it('and passwords are changed only a few times an hour, even with the right password', async () => {
    const { token } = await register();
    const strict = game.restart({ limits: { changes: 2 } });
    const renew = async () => (await request(strict).post('/api/account/codes').set('authorization', `Bearer ${token}`).send({ password: PASSWORD })).status;
    expect([await renew(), await renew(), await renew()]).toEqual([200, 200, 429]);
  });
  it('cannot be guessed at speed', async () => {
    const { username } = await register();
    const strict = game.restart({ limits: { auth: 100, failedLogins: 2, game: 100 } });
    const guess = async (path: string, body: object) => (await request(strict).post(`/api/auth/${path}`).set('x-requested-with', 'game').send(body)).status;
    const recover = () => guess('recover', { username, code: 'AAAA-BBBB-CCCC', password: NEXT });
    expect([await recover(), await recover(), await recover()]).toEqual([401, 401, 429]);
    // Whoever fills up one door leaves the other open
    expect(await guess('login', { username, password: PASSWORD })).toBe(200);
  });
});

describe('sessions', () => {
  it('let nobody in who was still waiting when they ended', async () => {
    const { id, username, token, codes } = await register();
    const lock = (tx: Tx) => tx.select().from(players).where(eq(players.id, id)).for('update');
    const answers = await beforeTheyGetIn(game, lock, [
      () => withToken(token, 'post', '/account/elsewhere'), () => withToken(token, 'post', '/account/password', { current: PASSWORD, password: NEXT }),
      () => withToken(token, 'post', '/account/codes', { password: PASSWORD }), () => send('login', { username, password: PASSWORD }),
    ], (tx) => endAllSessions(tx, id));
    expect(answers.map(({ status }) => status)).toEqual([401, 401, 401, 401]);
    expect(await game.db.select().from(sessions).where(eq(sessions.playerId, id))).toHaveLength(0);
    expect(await signsIn(username, PASSWORD)).toBe(200);
    expect((await send('recover', { username, code: codes[0], password: NEXT })).status).toBe(200);
  });
  it('elsewhere end when the player asks, and this one goes on', async () => {
    const { id, username, token } = await register();
    const elsewhere = await send('login', { username, password: PASSWORD });
    let ended = false;
    const close = game.live.hub.connect(id, { send: () => undefined, end: () => { ended = true; close(); } });
    const here = await withToken(token, 'post', '/account/elsewhere');
    expect(here.status).toBe(200);
    expect(ended).toBe(true);
    expect((await withToken(elsewhere.body.accessToken, 'get', '/player')).status).toBe(401);
    expect((await withToken(here.body.accessToken, 'get', '/player')).status).toBe(200);
    expect(await game.db.select().from(sessions).where(eq(sessions.playerId, id))).toHaveLength(1);
  });
  it('remember when the player was last here', async () => {
    const { id, username } = await register();
    const long = new Date('2026-01-01T00:00:00Z');
    await game.db.update(players).set({ lastLoginAt: long, lastSeenAt: long }).where(eq(players.id, id));
    await send('login', { username, password: PASSWORD });
    const { lastLoginAt, lastSeenAt } = await rowOf(id);
    expect(lastLoginAt!.getTime()).toBeGreaterThan(long.getTime());
    expect(lastSeenAt!.getTime()).toBeGreaterThan(long.getTime());
  });
});

describe('a blocked account', () => {
  const block = (id: string, values: Partial<typeof players.$inferInsert>) => game.db.update(players).set(values).where(eq(players.id, id));
  it('is shut out everywhere at once, and told why only after the right password', async () => {
    const { id, username, token, cookie, codes } = await register();
    await block(id, { status: 'banned', statusNote: 'Sold Familiars for money.' });
    const answers = [
      await withToken(token, 'get', '/player'), await withToken(token, 'post', '/account/codes/saved'), await send('refresh', undefined, cookie), await send('login', { username, password: PASSWORD }),
      await send('recover', { username, code: codes[0], password: NEXT }),
    ];
    for (const { status, body } of answers) expect([status, body.error]).toEqual([403, { code: 'account_blocked', message: 'This account is closed. Sold Familiars for money.' }]);
    expect((await send('login', { username, password: 'wrong password 9' })).body.error.message).toBe('Wrong name or password');
  });
  it('comes back by itself when a suspension is over', async () => {
    const { id, username, token } = await register();
    await block(id, { status: 'suspended', statusUntil: new Date(Date.now() + 60_000) });
    expect((await send('login', { username, password: PASSWORD })).body.error.message).toMatch(/^This account is suspended until .+ UTC\.$/);
    await block(id, { statusUntil: new Date(Date.now() - 1000) });
    expect((await withToken(token, 'get', '/player')).status).toBe(200);
    expect(await signsIn(username, PASSWORD)).toBe(200);
  });
});
