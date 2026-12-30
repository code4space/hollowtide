import request from 'supertest';
import { loadConfig } from '../../src/config.js';
import { WELCOME } from '../../src/content/economy.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startGame, type Game } from './harness.js';

let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(() => game.close());
const post = (path: string, body?: object, cookie?: string) => {
  const call = request(game.app).post(`/api/auth/${path}`).set('x-requested-with', 'game');
  return (cookie ? call.set('cookie', cookie) : call).send(body);
};
const cookieOf = (response: request.Response) => response.get('set-cookie')![0]!.split(';')[0]!;

describe('accounts', () => {
  it('registers with starting supplies and never returns the password hash', async () => {
    const response = await post('register', { username: 'Marlow', password: 'long-enough-1' });
    expect(response.status).toBe(201);
    expect(response.body.player).toMatchObject({ username: 'Marlow', needsStarter: true, balances: WELCOME });
    expect(JSON.stringify(response.body)).not.toMatch(/hash|password/i);
    expect(response.get('set-cookie')![0]).toMatch(/HttpOnly/);
  });
  it('treats names as case-insensitive', async () => {
    expect((await post('register', { username: 'marlow', password: 'long-enough-1' })).status).toBe(409);
    expect((await post('login', { username: 'MARLOW', password: 'long-enough-1' })).status).toBe(200);
  });
  it('returns correct status codes with one shared login error', async () => {
    const wrong = await post('login', { username: 'Marlow', password: 'nope-nope-1' });
    const missing = await post('login', { username: 'ghosted', password: 'nope-nope-1' });
    expect([wrong.status, missing.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(missing.body);
    expect((await request(game.app).get('/api/player')).status).toBe(401);
    expect((await request(game.app).get('/api/player').set('authorization', 'Bearer junk')).status).toBe(401);
  });
  it.each([[{ username: { $ne: null }, password: 'x' }], [{ username: 'a', password: 'short' }], [{}], [{ username: 'good_name', password: 'long-enough-1', trainerLevel: 99 }]])('rejects bad signup %j', async (body) => {
    expect((await post('register', body)).status).toBe(400);
  });
  it('rejects a login query object and cross-site posts', async () => {
    expect((await post('login', { username: { $ne: null }, password: 'x' })).status).toBe(400);
    expect((await request(game.app).post('/api/auth/login').send({ username: 'Marlow', password: 'long-enough-1' })).status).toBe(403);
  });
  it('creates one account when the same name races', async () => {
    const all = await Promise.all(Array.from({ length: 6 }, () => post('register', { username: 'racer', password: 'long-enough-1' })));
    expect(all.filter((r) => r.status === 201)).toHaveLength(1);
  });
});
describe('sessions', () => {
  it('rotates the refresh token, allows a second tab, and ends on logout', async () => {
    const first = cookieOf(await post('login', { username: 'Marlow', password: 'long-enough-1' }));
    const next = await post('refresh', undefined, first);
    expect(next.status).toBe(200);
    expect(cookieOf(next)).not.toBe(first);
    expect((await post('refresh', undefined, first)).status).toBe(200);
    await post('logout', undefined, cookieOf(next));
    expect((await post('refresh', undefined, cookieOf(next))).status).toBe(401);
  });
  it('revokes the whole family when an old token is reused', async () => {
    const { sessions } = await import('../../src/db/schema.js');
    const first = cookieOf(await post('login', { username: 'Marlow', password: 'long-enough-1' }));
    const next = cookieOf(await post('refresh', undefined, first));
    await game.db.update(sessions).set({ usedAt: new Date(Date.now() - 60_000) }).where((await import('drizzle-orm')).isNotNull(sessions.usedAt));
    expect((await post('refresh', undefined, first)).status).toBe(401);
    expect((await post('refresh', undefined, next)).status).toBe(401);
  });
  it('limits repeated login attempts', async () => {
    const strict = game.restart({ limits: { auth: 3, failedLogins: 100, game: 100 } });
    const tries = [];
    for (let i = 0; i < 5; i++) tries.push((await request(strict).post('/api/auth/login').set('x-requested-with', 'game').send({ username: 'nobody', password: 'y' })).status);
    expect(tries).toEqual([401, 401, 401, 429, 429]);
  });
  it('limits wrong passwords per name without blocking other players', async () => {
    const strict = game.restart({ config: { ...loadConfig({ NODE_ENV: 'test' }), proxyHops: 1 }, limits: { auth: 100, failedLogins: 2, game: 100 } });
    const login = async (username: string, password: string, from = '203.0.113.7') =>
      (await request(strict).post('/api/auth/login').set('x-requested-with', 'game').set('x-forwarded-for', from).send({ username, password })).status;
    expect(await login('Marlow', 'long-enough-1')).toBe(200);
    expect([await login('Marlow', 'wrong-1'), await login(' MARLOW ', 'wrong-2'), await login('marlow', 'wrong-3')]).toEqual([401, 401, 429]);
    expect(await login('racer', 'long-enough-1')).toBe(200);
    // The owner still gets in from home
    expect(await login('Marlow', 'long-enough-1', '198.51.100.4')).toBe(200);
  });
  it('lets one address open only so many accounts, and does not count the names it could not have', async () => {
    const strict = game.restart({ limits: { newcomers: 2 } });
    const join = async (username: string) => (await request(strict).post('/api/auth/register').set('x-requested-with', 'game').send({ username, password: 'long-enough-1' })).status;
    expect([await join('Marlow'), await join('crowd_1'), await join('Marlow'), await join('crowd_2'), await join('crowd_3')]).toEqual([409, 201, 409, 201, 429]);
  });
  it('stops guessing at one name from many addresses', async () => {
    const strict = game.restart({ config: { ...loadConfig({ NODE_ENV: 'test' }), proxyHops: 1 }, limits: { auth: 100, failedLogins: 1, game: 100 } });
    const guess = async (host: number) =>
      (await request(strict).post('/api/auth/login').set('x-requested-with', 'game').set('x-forwarded-for', `203.0.113.${host}`).send({ username: 'Marlow', password: 'wrong' })).status;
    const tries = [];
    for (let host = 1; host <= 6; host++) tries.push(await guess(host));
    expect(tries).toEqual([...Array(5).fill(401), 429]);
  });
  it('leaves no live session when refresh and logout race', async () => {
    for (let i = 0; i < 15; i++) {
      const cookie = cookieOf(await post('login', { username: 'Marlow', password: 'long-enough-1' }));
      const [refreshed] = await Promise.all([post('refresh', undefined, cookie), post('logout', undefined, cookie)]);
      if (refreshed.status === 200) expect((await post('refresh', undefined, cookieOf(refreshed))).status).toBe(401);
    }
  });
  it('answers malformed input with a client error', async () => {
    expect((await post('refresh', undefined, 'refresh=j%3A%7B%7D')).status).toBe(401);
    expect((await post('login', { username: 'a\u0000b', password: 'x' })).status).toBe(400);
    const charset = await request(game.app).post('/api/auth/login').set('x-requested-with', 'game').set('content-type', 'application/json; charset=x-unknown').send('{}');
    expect(charset.status).toBe(415);
  });
});
